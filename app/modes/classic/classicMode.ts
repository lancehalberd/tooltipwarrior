import {
    isActiveSkill,
    flurry, chargedAttack, takeAim,
    fireball, frostBomb, spark,
    manaSiphon,
} from 'app/modes/classic/classicSkills';

import {/*canvas,*/ tinyButtonSize, uiPadding} from 'app/gameConstants';
import {MinusIconButton, PlusIconButton} from 'app/ui/iconButton';
import {TitlePanel, PanelPadding} from 'app/ui/panel';
import {TextButton} from 'app/ui/textButton';
import {VerticleList} from 'app/ui/verticleList';
//import {computeValue} from 'app/utils/computed';
import {showSimpleTooltip} from 'app/ui/tooltip';
import {removeItemFromArray} from 'app/utils/array';
import {fillRect, fillText} from 'app/utils/draw';
import {pad} from 'app/utils/geometry';
import {
    applyStatModifier,
    createModifiableStat,
    getModifiableStatValue,
    removeStatModifier,
} from 'app/utils/modifiableStat';
import {typedKeys} from 'app/utils/types';

// TODO: Make sure passive buffs are being applied and update correctly when added/removed level/deleveled.
// TODO: Add more stats to the hero panel


function getLevelGoal(level: number) {
    // 5+ (5, 10, 17 .... 1,003,802)
    return Math.floor((10 + 5 * (level - 1)) * 1.0808 ** (level - 1));
}

function getClassicState(state: GameState) {
    return (state.mode as ClassicMode).state;
}
function withClassicState<T>(innerCall: (state: ClassicState) => T): (state: GameState) => T {
    return (state: GameState) => innerCall((state.mode as ClassicMode).state);
}
function getPreviousClassicState(state: GameState) {
    return (state.mode as ClassicMode).previousState;
}

function renderChildren(context: CanvasRenderingContext2D, state: GameState, container: UIContainer) {
    const children = container.getChildren?.(state) ?? [];
    for (const child of children) {
        child.render(context, state);
    }
}

export class SkillButton implements UIContainer {
    objectType = <const>'uiContainer';
    x = 0;
    y = 0;
    w = 60;
    h = 60;
    onSelect?: (state: GameState, skill: ClassicSkillInstance<any>) => void
    skillSlot?: number;
    levelDownButton = new MinusIconButton({
        x: -4,
        y: this.h - tinyButtonSize + 4,
        onPress: withClassicState((state: ClassicState) => {
            if (this.skill && this.skill.level > 0) {
                this.skill.level--;
                this.hero.skillPoints++;
                if (this.skillSlot !== undefined && this.skill.level < 1) {
                    delete this.hero.skillSlots[this.skillSlot];
                }
                clearCache(state);
            }
            return true;
        }),
        onHover: (state: GameState) => {
            if (!this.skill) {
                return false;
            }
            if (this.skill.level <= 1) {
                showSimpleTooltip(state,
                    [{
                        text: `Refund ${this.skill.definition.name}`,
                        textAlign: 'center'
                    }]
                );
                return true;
            }
            const skill = {...this.skill, level: this.skill.level - 1};
            // Show level up description on hover.
            showSimpleTooltip(state,
                skill.definition.getTooltipLines?.(getClassicState(state), skill)
            );
            return true;
        }
    });
    levelUpButton = new PlusIconButton({
        x: this.w - tinyButtonSize + 4,
        y: this.h - tinyButtonSize + 4,
        onPress: withClassicState((state: ClassicState) => {
            if (this.skill && this.hero.skillPoints > 0) {
                this.skill.level++;
                this.hero.skillPoints--;
                clearCache(state);
            }
            return true;
        }),
        onHover: (state: GameState) => {
            if (!this.skill) {
                return false;
            }
            const skill = {...this.skill, level: this.skill.level + 1};
            // Show level up description on hover.
            showSimpleTooltip(state,
                skill.definition.getTooltipLines?.(getClassicState(state), skill)
            );
            return true;
        }
    });
    constructor(public hero: ClassicHero, public skill?: ClassicSkillInstance<any>) {}
    render(context: CanvasRenderingContext2D, state: GameState) {
        context.save();
            fillRect(context, this, (this.skill && this.hero.selectedSkill === this.skill) ? '#AFA' : '#FFF');
            fillRect(context, pad(this, -2), '#AAA');
            context.translate(this.x, this.y);
            const label = this.skill ? this.skill.definition.name.substring(0, 4) : "" + this.skillSlot;
            fillText(context, {text: label, x: this.w / 2, y: this.h / 2, color: '#222', size: 16, textAlign: 'center', textBaseline: 'middle'} )
            renderChildren(context, state, this);
        context.restore();
    }
    getChildren(state: GameState) {
        const children: UIElement[] = [];
        if (!this.onSelect && this.skill && this.hero.skillPoints > 0) {
            children.push(this.levelUpButton);
        }
        // You are free to de-level a skill back to its previous level.
        const previousState = getPreviousClassicState(state);
        const previousSkill = previousState.hero.skills.find(skill => skill.definition === this.skill?.definition);
        if (!this.onSelect && this.skill && this.skill.level > 0 && (!previousSkill || previousSkill.level < this.skill.level)) {
            children.push(this.levelDownButton);
        }
        return children;
    }
    onHover(state: GameState) {
        if (!this.skill) {
            showSimpleTooltip(state, [{text: 'Choose Skill', textAlign: 'center'}]);
            return true;
        }
        const skill = {...this.skill, level: Math.max(1, this.skill.level)};
        // Show level up description on hover.
        showSimpleTooltip(state,
            skill.definition.getTooltipLines?.(getClassicState(state), skill)
        );
        return true;
    }
    onPress(state: GameState) {
        if (this.skill && this.onSelect) {
            this.onSelect(state, this.skill);
        } /*else if (this.skill && this.hero.selectedSkill !== this.skill) {
            this.hero.selectedSkill = this.skill;
        }*/ else if (this.skillSlot !== undefined) {
            openChooseSkillPanel(state, this.hero, this.skillSlot);
        }
        return true;
    }
}

function openChooseSkillPanel(state: GameState, hero: ClassicHero, skillSlot: number) {
    const chooseSkillPanel = new TitlePanel({
        title: 'Select Skill',
        onClose(state: GameState) {
            hideUIElement(state, chooseSkillPanel);
        },
        content: new SkillRow((state: GameState, skill: ClassicSkillInstance<any>) => {
            // Must spend a skill point to level a skill from 0 => 1 in order to equip it.
            if (skill.level < 1) {
                if (hero.skillPoints < 1) {
                    return;
                }
                skill.level++;
                hero.skillPoints--;
            }

            hero.skillSlots[skillSlot] = skill;
            const classicState = getClassicState(state);
            //hero.selectedSkill = skill;
            hideUIElement(state, chooseSkillPanel);
            clearCache(classicState);
        }, uiPadding + hero.skills.length * (60 + uiPadding)),
    });
    getClassicState(state).uiStack.push(chooseSkillPanel);
}

function hideUIElement(state: GameState, element: UIElement) {
    removeItemFromArray(getClassicState(state).uiStack, element);
}

export class SkillRow implements UIContainer {
    objectType = <const>'uiContainer';
    x = 0;
    y = 0;
    h = 80;
    skillButtons: SkillButton[] = []
    constructor(public onSelect?: (state: GameState, skill: ClassicSkillInstance<any>) => void, public w = 300) {}
    render(context: CanvasRenderingContext2D, state: GameState) {
        context.save();
            //fillRect(context, this, 'rgba(255, 0, 0, 0.5)');
            context.translate(this.x, this.y);
            renderChildren(context, state, this);
        context.restore();
    }
    getChildren(state: GameState) {
        const hero = getClassicState(state).hero;
        const children: UIElement[] = [];
        const skills = this.onSelect ? hero.skills : hero.skillSlots;
        for (let i = 0; i < skills.length; i++) {
            const skill = skills[i];
            if (!this.skillButtons[i]) {
                this.skillButtons[i] = new SkillButton(hero, skill);
            }
            this.skillButtons[i].onSelect = this.onSelect;
            this.skillButtons[i].skillSlot = this.onSelect ? undefined : i;
            this.skillButtons[i].hero = hero;
            this.skillButtons[i].skill = skill;
            this.skillButtons[i].x = uiPadding + (60 + uiPadding) * i;
            this.skillButtons[i].y = 10;
            children.push(this.skillButtons[i]);
        }
        return children;
    }
}



function getCostsPerSecond(state: ClassicState, skillUsage: ClassicSkillUsage[]): {[key in ClassicResource]?: number} {
    const costsPerSecond: {[key in ClassicResource]?: number} = {};
    for (const usage of skillUsage) {
        const usesPerSecond = usage.usesPerSecond;
        if (usesPerSecond <= 0 || !usage.resourceCostsPerUse) {
            continue;
        }
        for (const resourceType of usage.resourceCostsPerUse.keys()) {
            costsPerSecond[resourceType] =
                (costsPerSecond[resourceType] ?? 0)
                + (usage.resourceCostsPerUse.get(resourceType) ?? 0) * usage.usesPerSecond;
        }
    }
    return costsPerSecond;
}

function getMaxCostsPerSecond(state: ClassicState, skillUsage: ClassicSkillUsage[]): {[key in ClassicResource]?: number} {
    const costsPerSecond: {[key in ClassicResource]?: number} = {};
    for (const usage of skillUsage) {
        const usesPerSecond = usage.maxUsesPerSecond;
        if (usesPerSecond <= 0 || !usage.resourceCostsPerUse) {
            continue;
        }
        for (const resourceType of usage.resourceCostsPerUse.keys()) {
            costsPerSecond[resourceType] =
                (costsPerSecond[resourceType] ?? 0)
                + (usage.resourceCostsPerUse.get(resourceType) ?? 0) * usesPerSecond;
        }
    }
    return costsPerSecond;
}

function normalizeByResourceCost(state: ClassicState, skillUsage: ClassicSkillUsage[]) {
    const costsPerSecond = getMaxCostsPerSecond(state, skillUsage);
    const manaOnHit: number = state.hero.getManaOnHit(state);
    let manaRegen: number = state.hero.getManaRegen(state);
    let lastHitsPerSecond = 0, currentHitsPerSecond = 0, loops = 0;
    // This may loop up to 10 times to account for positive feedback from skills that
    // generate resources allowing skills to be used more frequently.
    do {
        lastHitsPerSecond = currentHitsPerSecond;
        const totalManaRegen = manaRegen + lastHitsPerSecond * manaOnHit;
        const normalizationMap: {[key in ClassicResource]?: number} = {};
        if (costsPerSecond.mana && totalManaRegen / costsPerSecond.mana < 1) {
            normalizationMap['mana'] = totalManaRegen / costsPerSecond.mana;
        }
        if (costsPerSecond.seconds && 1 / costsPerSecond.seconds < 1) {
            normalizationMap['seconds'] = 1 / costsPerSecond.seconds;
        }
        // console.log(normalizationMap);
        for (const usage of skillUsage) {
            let normalizationFactor = 1;
            for (const key of typedKeys(normalizationMap)) {
                if (usage.resourceCostsPerUse?.get(key) ?? 0 > 0) {
                    normalizationFactor = Math.min(normalizationFactor, normalizationMap[key] ?? 1);
                }
            }
            usage.usesPerSecond = usage.maxUsesPerSecond * normalizationFactor;
        }
        currentHitsPerSecond = getHitsPerSecond(state, skillUsage);
    } while (manaOnHit > 0 && currentHitsPerSecond > lastHitsPerSecond && loops++ < 10);
}
function computeNormalizedSkillUsage(state: ClassicState): ClassicSkillUsage[] {
    callWithCache(state, (state: ClassicState) => state.hero.updateSimpleModifiers(state));
    const skillUsage: ClassicSkillUsage[] = [];
    for (const skill of state.hero.skillSlots) {
        if (!skill || skill.level <= 0 || !isActiveSkill(skill)) {
            continue;
        }
        //console.log('Skill: ' + skill.definition.name);
        const usesPerSecond = skill.definition.getUsesPerSecond?.(state, skill) ?? 0;
        const usage: ClassicSkillUsage = {
            skill,
            maxUsesPerSecond: usesPerSecond,
            usesPerSecond,
        }
        //console.log('usesPerSecond:', usage.usesPerSecond);
        if (usage.usesPerSecond > 0) {
            usage.resourceCostsPerUse = new Map();
            const resourceCosts = skill.definition.getResourceCosts?.(state, skill);
            for (const resourceCost of (resourceCosts ?? [])) {
                usage.resourceCostsPerUse.set(resourceCost.resource, resourceCost.amount);
                // console.log('costsPerSecond:', resourceCost.resource, resourceCost.amount * usage.usesPerSecond);
            }
            usage.hitsPerUse = (skill.definition.getHitsPerUse?.(state, skill) ?? []);
        }
        skillUsage.push(usage);
    }
    normalizeByResourceCost(state, skillUsage);
    callWithCache(state, (state: ClassicState) => state.hero.updateBuffModifers(state, skillUsage));
    return skillUsage;
}

function computeDPS(state: ClassicState): number {
    const skillUsage = callWithCache(state, computeNormalizedSkillUsage);

    let damagePerSecond = 0;
    for (const usage of skillUsage) {
        const usesPerSecond = usage.usesPerSecond;
        if (usesPerSecond <= 0 || !usage.hitsPerUse) {
            continue;
        }
        console.log('Skill: ' + usage.skill.definition.name);
        for (const hit of usage.hitsPerUse) {
            console.log('hit +(' + hit.hits + ' x ' + usage.usesPerSecond + ' x ' + hit.damage + ') = ' + hit.hits * usage.usesPerSecond * hit.damage);
            damagePerSecond += hit.hits * usage.usesPerSecond * hit.damage;
        }
    }
    const costsPerSecond = getCostsPerSecond(state, skillUsage);
    //console.log('seconds used:' + costsPerSecond.seconds);
    //console.log('mana used:' + costsPerSecond.mana);
    if (!costsPerSecond.seconds || costsPerSecond.seconds < 1) {
        const extraTimePerSecond = 1 - (costsPerSecond.seconds ?? 0);
        const basicAttacksPerSecond = extraTimePerSecond * state.hero.getAttacksPerSecond(state);
        damagePerSecond += basicAttacksPerSecond * state.hero.getAttackDamage(state);
        console.log('auto +' + basicAttacksPerSecond * state.hero.getAttackDamage(state));
    }
    const criticalChance = Math.min(1, state.hero.getCriticalChance(state));
    const criticalMultiplier = state.hero.getCriticalMultiplier(state);
    if (criticalChance > 0 && criticalMultiplier > 0) {
        damagePerSecond *= (1 + criticalMultiplier * criticalChance);
    }
    return damagePerSecond;
}

function getHitsPerSecond(state: ClassicState, skillUsage: ClassicSkillUsage[]) {
    let hitsPerSecond = 0;
    for (const usage of skillUsage) {
        const usesPerSecond = usage.usesPerSecond;
        if (usesPerSecond <= 0 || !usage.hitsPerUse) {
            continue;
        }
        for (const hit of usage.hitsPerUse) {
            hitsPerSecond += hit.hits * usage.usesPerSecond;
        }
    }
    const costsPerSecond = getCostsPerSecond(state, skillUsage);
    //console.log('seconds used:' + costsPerSecond.seconds);
    //console.log('mana used:' + costsPerSecond.mana);
    if (!costsPerSecond.seconds || costsPerSecond.seconds < 1) {
        const extraTimePerSecond = 1 - (costsPerSecond.seconds ?? 0);
        const basicAttacksPerSecond = extraTimePerSecond * state.hero.getAttacksPerSecond(state);
        hitsPerSecond += basicAttacksPerSecond;
    }
    return hitsPerSecond;
}

function computeHitsPerSecond(state: ClassicState): number {
    const skillUsage = callWithCache(state, computeNormalizedSkillUsage);
    return getHitsPerSecond(state, skillUsage);
}

function computeMaxManaUsage(state: ClassicState): number {
    const skillUsage = callWithCache(state, computeNormalizedSkillUsage);
    const costsPerSecond = getMaxCostsPerSecond(state, skillUsage);
    return costsPerSecond['mana'] ?? 0;
}


const skillPanel = new TitlePanel({
    title: 'Skills',
    content: new PanelPadding(new VerticleList([
        new SkillRow(),
        // new SkillStats
    ]), {h: uiPadding}),
});


// This compiles for me, but my IDE displays a lot of errors when using this version.
//const createClassicModifiableStat = createModifiableStat<ClassicState, ClassicHero>;
function createClassicModifiableState(baseValue: Computed<ClassicState, number, ClassicHero>, props: {minValue?: number, maxValue?: number} = {}) {
    return createModifiableStat(baseValue, props);
}

const basicSkillDefinitions = [
    flurry, chargedAttack, takeAim,
    fireball, frostBomb, spark,
    manaSiphon
];
const useCoreStats = false, coreState = 'dex';
class ClassicHeroInstance implements ClassicHero {
    skills: ClassicSkillInstance<any>[] = basicSkillDefinitions.map(definition => ({
        definition,
        level: 0,
    }));
    skillSlots: (ClassicSkillInstance<any>|undefined)[] = [undefined, undefined]
    level = 1;
    skillPoints: number = 100;
    getAttackDamage(state: ClassicState): number {
        const baseAttackDamage = 3;
        const flatDamage = baseAttackDamage + getModifiableStatValue(state, this, this.stats.bonusDamage);
        return Math.floor(flatDamage * getModifiableStatValue(state, this, this.stats.damageMultiplier));
    }
    getAttacksPerSecond(state: ClassicState): number {
        return 2;
    }
    getAttackHitsPerSecond(state: ClassicState): number {
        return callWithCache(state, computeHitsPerSecond);
    }
    getMagicDamage(state: ClassicState): number {
        const baseMagicDamage = 5;
        const flatDamage = baseMagicDamage + getModifiableStatValue(state, this, this.stats.bonusDamage);
        return Math.floor(flatDamage * getModifiableStatValue(state, this, this.stats.damageMultiplier));
    }
    getCooldownReduction(state: ClassicState): number {
        return 1;
    }
    getHealthRegen(state: ClassicState): number {
        return 0;
    }

    stats: ClassicModifiableHeroStats<ClassicState> = {
        dex: createClassicModifiableState((state: ClassicState) => {
            return useCoreStats ? this.level : 0;
        }),
        int: createClassicModifiableState((state: ClassicState) => {
            return useCoreStats ? this.level : 0;
        }),
        str: createClassicModifiableState((state: ClassicState) => {
            return useCoreStats ? this.level : 0;
        }),
        maxHealth: createClassicModifiableState((state: ClassicState) => 15 + this.level * 5 + 2 * this.getStr(state)),
        regenPerSecond: createClassicModifiableState((state: ClassicState) => 0),
        movementSpeed: createClassicModifiableState((state: ClassicState) => this.level * 2.5 + 97.5),
        attacksPerSecond: createClassicModifiableState(2),
        attackRange: createClassicModifiableState(50),
        extraHitChance: createClassicModifiableState((state: ClassicState) => this.getDex(state) / 100),
        criticalChance: createClassicModifiableState((state: ClassicState) => this.getInt(state) / 100),
        criticalMultiplier: createClassicModifiableState((state: ClassicState) => 0.5),
        cooldownSpeed: createClassicModifiableState((state: ClassicState) => 1 + this.getInt(state) / 100),
        armor: createClassicModifiableState((state: ClassicState) => 0),
        maxDamageReduction: createClassicModifiableState((state: ClassicState) => {
            const n = (4 * this.getArmor(state) + this.getDex(state)) / 100;
            return 0.6 + 0.4 * (1 - 1 / (1 + n));
        }),
        bonusDamage: createClassicModifiableState(0),
        damageMultiplier: createClassicModifiableState(1),
        incomingDamageMultiplier: createClassicModifiableState(1),
        speed: createClassicModifiableState(1, {minValue: 0}),
        maxMana: createClassicModifiableState(20, {minValue: 0}),
        manaRegen: createClassicModifiableState(2, {minValue: 0}),
        manaOnHit: createClassicModifiableState(0),
        castSpeed: createClassicModifiableState(1, {minValue: 0}),
    }
    modifiers: StatModifier[] = [];
    // Clears all modifiers and adds
    updateSimpleModifiers(state: ClassicState) {
        //console.log('updateSimpleModifiers')
        this.removeStatModifiers(state, this.modifiers);
        // We don't want the effect of modifiers to depend on the order they are applied, so
        // we create all modifiers before applying any of them.
        const allModifiers: StatModifier[] = [];
        for (const skill of this.skillSlots) {
            for (const modifier of (skill?.definition?.getModifiers?.(state, skill) ?? [])) {
                allModifiers.push(modifier);
            }
        }
        //console.log(allModifiers)
        this.addStatModifiers(state, allModifiers);
    }
    updateBuffModifers(state: ClassicState, skillUsage: ClassicSkillUsage[]) {
        //console.log('updateBuffModifers')
        // We don't want the effect of modifiers to depend on the order they are applied, so
        // we create all modifiers before applying any of them.
        const allModifiers: StatModifier[] = [];
        for (const skillUse of skillUsage) {
            if (!(skillUse.usesPerSecond > 0) ) {
                continue;
            }
            const skill = skillUse.skill;
            const buffDuration = skillUse.skill?.definition?.getBuffDuration?.(state, skill) ?? 0;
            if (buffDuration > 0) {
                const upTime = Math.min(1, buffDuration * skillUse.usesPerSecond);
                console.log(skillUse.skill?.definition?.name, buffDuration, 1 / skillUse.usesPerSecond);
                for (const modifier of (skill?.definition?.getBuffModifiers?.(state, skill, upTime) ?? [])) {
                    allModifiers.push(modifier);
                }
            }
        }
        //console.log(allModifiers)
        this.addStatModifiers(state, allModifiers);
    }
    addStatModifiers(state: ClassicState, modifiers?: StatModifier[]) {
        if (!modifiers) {
            return;
        }
        for (const modifier of modifiers) {
            applyStatModifier(this.stats[modifier.stat], modifier);
            this.modifiers.push(modifier);
        }
        clearCache(state);
    }
    removeStatModifiers(state: ClassicState, modifiers?: StatModifier[]) {
        if (!modifiers) {
            return;
        }
        for (const modifier of [...modifiers]) {
            const index = this.modifiers.indexOf(modifier);
            if (index < 0) {
                console.log(modifier, " not found in ", [...this.modifiers]);
                continue;
            }
            removeStatModifier(this.stats[modifier.stat], modifier);
            this.modifiers.splice(index, 1);
        }
        clearCache(state);
    }

    markStatsDirty() {
        for (const stat of Object.values(this.stats)) {
            stat.isDirty = true;
        }
    }
    getMaxHealth(state: ClassicState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.maxHealth));
    }
    getMovementSpeed(state: ClassicState): number {
        return Math.max(0, getModifiableStatValue(state, this, this.stats.movementSpeed) * getModifiableStatValue(state, this, this.stats.speed));
    }
    getDex(state: ClassicState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.dex));
    }
    getStr(state: ClassicState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.str));
    }
    getInt(state: ClassicState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.int));
    }
    getPrimaryStat(state: ClassicState) {
        if (coreState === 'dex') {
            return this.getDex(state);
        } else if (coreState === 'str') {
            return this.getStr(state);
        } else {
            return this.getInt(state);
        }
    }
    getArmor(state: ClassicState): number {
        return Math.floor(getModifiableStatValue(state, this, this.stats.armor));
    }
    getArmorClass(state: ClassicState): number {
        const dex = this.getDex(state);
        const armor = this.getArmor(state);
        if (armor > dex) {
            return armor + (dex / 2) | 0;
        }
        return dex + (armor / 2) | 0;
    }
    getExtraHitChance(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.extraHitChance);
    }
    getCriticalChance(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.criticalChance);
    }
    getCooldownSpeed(state: ClassicState): number {
        return Math.max(0, getModifiableStatValue(state, this, this.stats.cooldownSpeed) * getModifiableStatValue(state, this, this.stats.speed));
    }
    getMaxAbilityCharges(state: ClassicState): number {
        // Generating charge N takes N*baseCooldown seconds.
        // Max charges is set so that the highest charge takes at most 2 * baseCooldown seconds
        // after the hero's cooldown speed is applied.
        return Math.floor(2 * getModifiableStatValue(state, this, this.stats.cooldownSpeed));
    }
    getCriticalMultiplier(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.criticalMultiplier);
    }
    getMaxDamageReduction(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.maxDamageReduction);
    }
    getIncomingDamageMultiplier(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.incomingDamageMultiplier);
    }
    getRegenPerSecond(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.regenPerSecond);
    }
    getMaxMana(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.maxMana);
    }
    getManaRegen(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.manaRegen);
    }
    getManaOnHit(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.manaOnHit);
    }

    getCastSpeed(state: ClassicState): number {
        return getModifiableStatValue(state, this, this.stats.castSpeed);
    }
}

function cloneState(state: ClassicState): ClassicState {
    const newState: ClassicState = getNewState();
    // We don't need to copy the function cache, it will just get repopulated as necessary.
    newState.hero.level = state.hero.level;
    newState.hero.skillPoints = state.hero.skillPoints;
    for (let i = 0; i < state.hero.skills.length; i++) {
        newState.hero.skills[i] = {
            definition: state.hero.skills[i].definition,
            level: state.hero.skills[i].level,
        }
    }
    for (let i = 0; i < state.hero.skillSlots.length; i++) {
        const assignedSkill = state.hero.skillSlots[i];
        if (assignedSkill) {
            newState.hero.skillSlots[i] = newState.hero.skills.find(skill => skill.definition === assignedSkill.definition);
        }
    }
    return newState;
}

function getNewState(): ClassicState {
    return {
        hero: new ClassicHeroInstance(),
        functionCacheIndex: 0,
        functionCache: new Map(),
        uiStack: [],
        clone() {
            return cloneState(this);
        }
    };
}

const RecursiveCacheResult = Symbol('cached method was called recursively');
function callWithCache<T>(state: ClassicState, fn: (state: ClassicState) => T): T {
    const cache = state.functionCache.get(fn);
    if (cache && cache.cacheIndex >= state.functionCacheIndex) {
        if (cache.result === RecursiveCacheResult) {
            throw new Error('Cached method was called rescursively');
        }
        return cache.result;
    }
    // Temporarily set the cache with a value that will throw an error if
    // the function is called again before it returns a value, indicating
    // infinite recursion.
    state.functionCache.set(fn, {
        result: RecursiveCacheResult,
        cacheIndex: state.functionCacheIndex,
    });
    const result = fn(state);
    state.functionCache.set(fn, {
        result,
        cacheIndex: state.functionCacheIndex,
    });
    return result;
}
function clearCache(state: ClassicState) {
    state.functionCacheIndex++;
}


const heroPanel = new TitlePanel({
    title: 'Hero',
    content: new PanelPadding(new VerticleList([
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Skill Points: ' + state.hero.skillPoints),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Max Mana: ' + state.hero.getMaxMana(state)),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Mana regen: ' + state.hero.getManaRegen(state)),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Attacks per second: ' + state.hero.getAttacksPerSecond(state).toFixed(1)),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Attack damage: ' + state.hero.getAttackDamage(state).toFixed(0)),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Magic damage: ' + state.hero.getMagicDamage(state).toFixed(0)),
            textProps: {size: 20,color: '#FFF'},
        }),
        // TODO: apply buff modifiers to damage calc and values
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Critical chance: ' + (100 * state.hero.getCriticalChance(state)).toFixed(1) + '%'),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Critical mult: ' + (1 + state.hero.getCriticalMultiplier(state)).toFixed(1) + 'x'),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Hits per second: ' + computeHitsPerSecond(state).toFixed(1)),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Mana on hit: ' + state.hero.getManaOnHit(state)),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Total mana recovery: '
                + (state.hero.getManaRegen(state) + state.hero.getManaOnHit(state) * computeHitsPerSecond(state)).toFixed(1)
            ),
            textProps: {size: 20,color: '#FFF'},
        }),
        new TextButton({
            text: withClassicState((state: ClassicState) => 'Max mana usage: ' + computeMaxManaUsage(state).toFixed(1)
            ),
            textProps: {size: 20,color: '#FFF'},
        }),
    ]), {h: uiPadding}),
    x: 0,
    y: 60,
    w: 300,
});

export class ClassicMode implements Mode<ClassicSavedData> {
    state: ClassicState = this.getNewState();
    previousState: ClassicState = this.getNewState();
    savedData: ClassicSavedData = this.saveData();
    getNewState(): ClassicState {
        return getNewState();
    }

    getElements(): UIElement[] {
        let elements: UIElement[] = [heroPanel, skillPanel, ...this.state.uiStack];
        return elements;
    }
    // Returns an array of all core stats associated with this build.
    // A core stat is any stat that can be used to increase the level of the build.
    getCoreStats() {
        const goals = [getLevelGoal(this.state.hero.level)];
        const value = callWithCache(this.state, computeDPS);
        for (let i = 0; i < 100; i++) {
            if (goals[goals.length - 1] <= value) {
                goals.push(getLevelGoal(this.state.hero.level + goals.length));
            }
        }
        return [{
            label: 'DPS',
            value,
            goals,
        }];
    }
    // Increases the level of the build by one, called whenever a core state reaches the threshold for the next level.
    levelUp() {
        this.state.hero.level++;
        this.state.hero.skillPoints += 3;
    }
    canApplyChanges() {
        return callWithCache(this.state, computeDPS) >= getLevelGoal(this.state.hero.level);
    }
    applyChanges(): void {
        for (let i = 0; i < 100; i++) {
            if (callWithCache(this.state, computeDPS) < getLevelGoal(this.state.hero.level)) {
                break;
            }
            this.levelUp();
        }
        this.previousState = this.state;
        this.state = cloneState(this.previousState);
    }
    canRevertChanges(): boolean {
        for (let i = 0; i < this.state.hero.skillSlots.length; i++) {
            if (this.state.hero.skillSlots[i] != this.previousState.hero.skillSlots[i]) {
                return true;
            }
        }
        return false;
    }
    revertChanges(): void {
        this.state = cloneState(this.previousState);
    }
    loadData(savedData: ClassicSavedData): void {
        // TBD
    }
    saveData(): ClassicSavedData {
        const savedData: ClassicSavedData = { };
        return savedData;
    }
}
