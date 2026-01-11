import {heroDefinitions} from 'app/modes/minmaxer/definitions/heroDefinitions';
import {drawFrameInCircle} from 'app/utils/animations';
import {fillCircle} from 'app/utils/draw';
import {createModifiableStat, getModifiableStatValue} from 'app/utils/modifiableStat';


export class HeroObject implements Hero {
    objectType = <const>'hero';
    definition = heroDefinitions[this.heroType]!;
    level = this.definition.startingLevel;
    skills = {};
    totalSkillLevels = 0;
    x = 0;
    y = 0;
    r = this.definition.radius;
    color = this.definition.color;
    experience = 0;
    health = 0;

    lastAttackTime?: number;
    lastTimeDamageTaken?: number;
    movementTarget?: FieldTarget;
    selectedAttackTarget?: EnemyTarget;
    attackTarget?: EnemyTarget;
    selectedAbility?: ActiveAbility;
    abilityTarget?: AbilityTarget;
    reviveCooldown?: Cooldown;

    equipment: HeroEquipment = {
        charms: [undefined]
    };
    zone: ZoneInstance | World
    movementWasBlocked = false;

    equipArmor(state: GameState, armor: Armor): boolean {
        if (this.equipment.armor) {
            return false;
        }
        this.equipment.armor = armor;
        this.stats.armor.isDirty = true;
        this.addStatModifiers(armor.armorStats.modifiers);
        return true;
    }

    unequipArmor(state: GameState): Armor|undefined {
        if (!this.equipment.armor) {
            return;
        }
        const armor = this.equipment.armor;
        this.stats.armor.isDirty = true;
        this.removeStatModifiers(armor.armorStats.modifiers);
        delete this.equipment.armor;
        return armor;
    }

    equipWeapon(state: GameState, weapon: Weapon): boolean {
        if (this.equipment.weapon) {
            return false;
        }
        this.equipment.weapon = weapon;
        this.addStatModifiers(weapon.weaponStats.modifiers);
        return true;
    }

    unequipWeapon(state: GameState): Weapon|undefined {
        if (!this.equipment.weapon) {
            return;
        }
        const weapon = this.equipment.weapon;
        this.removeStatModifiers(weapon.weaponStats.modifiers);
        delete this.equipment.weapon;
        return weapon;
    }

    equipCharm(state: GameState, charm: Charm, index: number): boolean {
        if (index >= this.equipment.charms.length || this.equipment.charms[index]) {
            return false;
        }
        this.equipment.charms[index] = charm;
        this.addStatModifiers(charm.charmStats.modifiers);
        return true;
    }

    unequipCharm(state: GameState, index: number): Charm|undefined {
        const charm = this.equipment.charms[index];
        if (index >= this.equipment.charms.length || !charm) {
            return;
        }
        this.removeStatModifiers(charm.charmStats.modifiers);
        delete this.equipment.charms[index];
        return charm;
    }

    addStatModifiers(modifiers?: StatModifier[]) {
        if (!modifiers) {
            return;
        }
        // TODO: remove this once we correctly mark derived stats as dirty.
        // for example, updating primary stats should mark damage as dirty.
        // updating dex should mark armor Class and bonus hit chance as dirty, etc.
        this.markStatsDirty();
        for (const modifier of modifiers) {
            const stat = this.stats[modifier.stat];
            if (!stat) {
                continue;
            }
            if (modifier.flatBonus) {
                stat.addedBonus += modifier.flatBonus;
                stat.isDirty = true;
            }
            if (modifier.percentBonus) {
                stat.percentBonus += modifier.percentBonus;
                stat.isDirty = true;
            }
            if (modifier.multiplier !== undefined && modifier.multiplier !== 1) {
                stat.multipliers.push(modifier.multiplier);
                stat.isDirty = true;
            }
        }
    }

    removeStatModifiers(modifiers?: StatModifier[]) {
        if (!modifiers) {
            return;
        }
        this.markStatsDirty();
        for (const modifier of modifiers) {
            const stat = this.stats[modifier.stat];
            if (!stat) {
                continue;
            }
            if (modifier.flatBonus) {
                stat.addedBonus -= modifier.flatBonus;
                stat.isDirty = true;
            }
            if (modifier.percentBonus) {
                stat.percentBonus -= modifier.percentBonus;
                stat.isDirty = true;
            }
            if (modifier.multiplier !== undefined && modifier.multiplier !== 1) {
                const index = stat.multipliers.indexOf(modifier.multiplier);
                if (index >= 0) {
                    stat.multipliers.splice(index, 1);
                    stat.isDirty = true;
                } else {
                    console.error('Failed to remove multiplier', stat, modifier);
                }
            }
        }
    }

    getAttacksPerSecond(state: GameState): number {
        return Math.max(0, getModifiableStatValue(state, this, this.stats.attacksPerSecond) * getModifiableStatValue(state, this, this.stats.speed));
    }
    getAttackRange(state: GameState): number {
        return getModifiableStatValue(state, this, this.stats.attackRange);
    }
    enemyDefeatCount = 0;
    autocastCooldown = 0;
    abilities: Ability[] = this.definition.abilities.map(abilityDefinition => {
        if (abilityDefinition.abilityType === 'activeAbility') {
            return {
                abilityType: <const>'activeAbility',
                definition: abilityDefinition,
                level: 0,
                cooldown: 0,
                charges: 0,
                autocast: true,
            }
        }
        return {
            abilityType: <const>'passiveAbility',
            definition: abilityDefinition,
            level: 0,
            cooldown: 0,
            autocast: true,
        }
    });
    totalSkillPoints = 1;
    spentSkillPoints = 0;
    stats: ModifiableHeroStats<GameState> = {
        dex: createModifiableStat<GameState, Hero>((state: GameState) => {
            return (this.definition.coreState === 'dex') ? (2 * this.level) : this.level;
        }),
        int: createModifiableStat<GameState, Hero>((state: GameState) => {
            return (this.definition.coreState === 'int') ? (2 * this.level) : this.level;
        }),
        str: createModifiableStat<GameState, Hero>((state: GameState) => {
            return (this.definition.coreState === 'str') ? (2 * this.level) : this.level;
        }),
        maxHealth: createModifiableStat<GameState, Hero>((state: GameState) => 15 + this.level * 5 + 2 * this.getStr(state)),
        regenPerSecond: createModifiableStat<GameState, Hero>((state: GameState) => 0),
        movementSpeed: createModifiableStat<GameState, Hero>((state: GameState) => this.level * 2.5 + 97.5),
        bonusDamage: createModifiableStat<GameState, Hero>((state: GameState) => 0),
        attacksPerSecond: createModifiableStat<GameState, Hero>(this.definition.attacksPerSecond),
        attackRange: createModifiableStat<GameState, Hero>(this.definition.attackRange),
        extraHitChance: createModifiableStat<GameState, Hero>((state: GameState) => this.getDex(state) / 100),
        criticalChance: createModifiableStat<GameState, Hero>((state: GameState) => this.getInt(state) / 100),
        criticalMultiplier: createModifiableStat<GameState, Hero>((state: GameState) => 0.5),
        cooldownSpeed: createModifiableStat<GameState, Hero>((state: GameState) => 1 + this.getInt(state) / 100),
        armor: createModifiableStat<GameState, Hero>((state: GameState) => this.equipment.armor?.armorStats.armor ?? 0),
        maxDamageReduction: createModifiableStat<GameState, Hero>((state: GameState) => {
            const n = (4 * this.getArmor(state) + this.getDex(state)) / 100;
            return 0.6 + 0.4 * (1 - 1 / (1 + n));
        }),
        damageMultiplier: createModifiableStat<GameState, Hero>(1),
        incomingDamageMultiplier: createModifiableStat<GameState, Hero>(1),
        speed: createModifiableStat<GameState, Hero>(1, {minValue: 0}),
        maxMana: createModifiableStat<GameState, Hero>(0, {minValue: 0}),
        manaRegen: createModifiableStat<GameState, Hero>(0, {minValue: 0}),
        castSpeed: createModifiableStat<GameState, Hero>(1, {minValue: 0}),
    };
    // derivedStats = this.definition.getStatsForLevel(this.level);
    constructor(public heroType: HeroType, {zone, x, y}: ZoneLocation) {
        this.zone = zone;
        this.x = x;
        this.y = y;
    }
    markStatsDirty() {
        for (const stat of Object.values(this.stats)) {
            stat.isDirty = true;
        }
    }
    getMaxHealth(state: GameState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.maxHealth));
    }
    getMovementSpeed(state: GameState): number {
        return Math.max(0, getModifiableStatValue(state, this, this.stats.movementSpeed) * getModifiableStatValue(state, this, this.stats.speed));
    }
    getDamage(state: GameState): number {
        const weaponDamage = this.equipment.weapon?.weaponStats.damage ?? 0;
        const totalDamage = weaponDamage + this.getPrimaryStat(state);
        return Math.floor(totalDamage * getModifiableStatValue(state, this, this.stats.damageMultiplier));
    }
    getDex(state: GameState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.dex));
    }
    getStr(state: GameState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.str));
    }
    getInt(state: GameState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.int));
    }
    getPrimaryStat(state: GameState) {
        if (this.definition.coreState === 'dex') {
            return this.getDex(state);
        } else if (this.definition.coreState === 'str') {
            return this.getStr(state);
        } else {
            return this.getInt(state);
        }
    }
    getArmor(state: GameState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.armor));
    }
    getArmorClass(state: GameState): number {
        const dex = this.getDex(state);
        const armor = this.getArmor(state);
        if (armor > dex) {
            return armor + (dex / 2) | 0;
        }
        return dex + (armor / 2) | 0;
    }
    getExtraHitChance(state: GameState): number {
        return getModifiableStatValue(state, this, this.stats.extraHitChance);
    }
    getCriticalChance(state: GameState): number {
        return getModifiableStatValue(state, this, this.stats.criticalChance);
    }
    getCooldownSpeed(state: GameState): number {
        return Math.max(0, getModifiableStatValue(state, this, this.stats.cooldownSpeed) * getModifiableStatValue(state, this, this.stats.speed));
    }
    getMaxAbilityCharges(state: GameState): number {
        // Generating charge N takes N*baseCooldown seconds.
        // Max charges is set so that the highest charge takes at most 2 * baseCooldown seconds
        // after the hero's cooldown speed is applied.
        return Math.floor(2 * getModifiableStatValue(state, this, this.stats.cooldownSpeed));
    }
    getCriticalMultipler(state: GameState): number {
        return getModifiableStatValue(state, this, this.stats.criticalMultiplier);
    }
    getMaxDamageReduction(state: GameState): number {
        return getModifiableStatValue(state, this, this.stats.maxDamageReduction);
    }
    getIncomingDamageMultiplier(state: GameState): number {
        return getModifiableStatValue(state, this, this.stats.incomingDamageMultiplier);
    }
    getRegenPerSecond(state: GameState): number {
        return getModifiableStatValue(state, this, this.stats.regenPerSecond);
    }

    update(state: GameState) {
    }

    render(context: CanvasRenderingContext2D, state: GameState): void {
        // Draw a circle for the hero centered at their location, with their radius and color.
        fillCircle(context, this);

        // Render the black circle
        fillCircle(context, {...this, r: this.r - 2, color: 'black'});
        // Draw hero level
        //fillText(context, {size: 10, color: '#FFF', text: this.level, x: this.x, y: this.y});
        // Draw hero icon
        drawFrameInCircle(context, {...this, r: this.r - 2}, this.definition.icon);
    }
}

