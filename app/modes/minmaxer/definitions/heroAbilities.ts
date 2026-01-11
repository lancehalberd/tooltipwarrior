


// Warrior skills
export const spinStrike: ActiveAbilityDefinition = {
    abilityType: 'activeAbility',
    name: 'Spin Strike',
    getCooldown(state: GameState, hero: Hero, ability: ActiveAbility) {
        return 5000;
    },
    getDamage(state: GameState, hero: Hero, ability: ActiveAbility) {
        return 0;
    }
};

function getBattleRagerBonusValue(stacks: number, abilityLevel = 1): number {
    // Attack speed increase by 5%/6%/7%/8%/10% per hit up to 30%/35/40/45/50 increased attack speed
    return Math.min([5, 6, 7, 8, 10][abilityLevel - 1] * stacks, [30, 35, 40, 45, 50][abilityLevel - 1]);
}
export const battleRager: PassiveAbilityDefinition = {
    abilityType: 'passiveAbility',
    name: 'Battle Rager',
    getModifiers(state: GameState, hero: Hero, ability: PassiveAbility) {
        return [{
            stat: 'attacksPerSecond',
            percentBonus: getBattleRagerBonusValue(6, ability.level),
        }];
    },
};

// Ranger skills
export const piercingShot: ActiveAbilityDefinition<AbilityTarget> = {
    abilityType: 'activeAbility',
    name: 'Piercing Shot',
    getCooldown(state: GameState, hero: Hero, ability: ActiveAbility) {
        return 8000;
    },
    getDamage(state: GameState, hero: Hero, ability: ActiveAbility) {
        return 0;
    }
};

export const criticalShot: PassiveAbilityDefinition = {
    abilityType: 'passiveAbility',
    name: 'Critical Shot',
    getModifiers(state: GameState, hero: Hero, ability: PassiveAbility) {
        const chance = [20, 21, 22, 23, 25][ability.level - 1];
        const multiplier = [1.5, 1.6, 1.7, 1.8, 2][ability.level - 1];
        return [{
            stat: 'damage',
            multiplier: 1 + (multiplier - 1) * chance / 100,
        }];
    },
};

// Mage skills
export const fireball: ActiveAbilityDefinition<AbilityTarget> = {
    abilityType: 'activeAbility',
    name: 'Fireball',
    getCooldown(state: GameState, hero: Hero, ability: ActiveAbility) {
        return 10000;
    },
    getDamage(state: GameState, hero: Hero, ability: ActiveAbility) {
        return ([1.4, 1.45, 1.5, 1.55, 1.6][ability.level - 1] * hero.getDamage(state)) | 0;
    },
};

export const fortress: PassiveAbilityDefinition = {
    abilityType: 'passiveAbility',
    name: 'Fortress',
    getModifiers(state: GameState, hero: Hero, ability: PassiveAbility) {
        return [{
            stat: 'incomingDamageMultiplier',
            multiplier: [0.5, .45, .4, .35, .3][ability.level - 1]
        }];
    },
};
