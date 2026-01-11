import {statModifierStrings} from 'app/utils/modifiableStat';

export function isActiveSkill(skill: ClassicSkillInstance<any>): skill is ActiveSkillInstance {
    return skill.definition.skillType === 'active';
}


function getDefaultUsesPerSecond(state: ClassicState, skill: ActiveSkillInstance) {
    if (skill.definition.getManaCost) {
        const manaCost = skill.definition.getManaCost(state, skill);
        if (manaCost > state.hero.getMaxMana(state)) {
            return 0;
        }
    }
    if (skill.definition.getHealthCost) {
        const healthCost = skill.definition.getHealthCost(state, skill);
        if (healthCost > state.hero.getMaxHealth(state)) {
            return 0;
        }
    }
    const cooldown = (skill.definition.getCooldown?.(state, skill) ?? 0) * state.hero.getCooldownReduction(state);
    const prepTime = (skill.definition.getPrepTime?.(state, skill) ?? 0);
    const useTime = (skill.definition.getUseTime?.(state, skill) ?? 0);
    const castTime = (skill.definition.getCastTime?.(state, skill) ?? 0) / state.hero.getCastSpeed(state);
    // All these time components are assumed to not overlap. Typically skills do not have both cooldowns and prep times.
    return 1 / (prepTime + cooldown + useTime + castTime);
}

function getDefaultResourceCosts(state: ClassicState, skill: ActiveSkillInstance): ClassicResourceCost[] {
    const costs: ClassicResourceCost[] = [];
    let secondsUsed = 0;
    if (skill.definition.getCastTime) {
        secondsUsed += skill.definition.getCastTime(state, skill) / state.hero.getCastSpeed(state);
    }
    if (skill.definition.getUseTime) {
        secondsUsed += skill.definition.getUseTime(state, skill);
    }
    if (secondsUsed > 0) {
        costs.push({ resource: 'seconds', amount: secondsUsed});
    }
    if (skill.definition.getManaCost) {
        costs.push({ resource: 'mana', amount: skill.definition.getManaCost(state, skill) });
    }
    if (skill.definition.getHealthCost) {
        costs.push({ resource: 'health', amount: skill.definition.getHealthCost(state, skill) });
    }
    return costs;
}

function getModifierTooltipLines(modifiers: StatModifier[], pad: string = ''): TooltipLine[] {
    const lines: string[] = statModifierStrings(modifiers);
    if (pad) {
        return lines.map(line => pad + line);
    }
    return lines;
}

function getDefaultActiveSkillTooltipLines(state: ClassicState, skill: ActiveSkillInstance) {
    const lines: TooltipLine[] = [
        `Lvl ${skill.level} ${skill.definition.name}`,
        ...(skill.definition.getDescription?.(state, skill) || []),
    ];
    const manaCost = skill.definition.getManaCost?.(state, skill) || 0;
    if (manaCost) {
        lines.push(`Mana: ${manaCost}`);
    }
    const healthCost = skill.definition.getHealthCost?.(state, skill) || 0;
    if (healthCost) {
        lines.push(`Health: ${healthCost}`);
    }
    const cooldown = skill.definition.getCooldown?.(state, skill) || 0;
    if (cooldown) {
        lines.push(`Cooldown: ${cooldown}s`);
    }
    const castTime = skill.definition.getCastTime?.(state, skill) || 0;
    if (castTime) {
        lines.push(`Cast time: ${castTime.toFixed(2)}s`);
    }
    return lines;
}

const defaultActiveSkillFunctions = {
    getTooltipLines: getDefaultActiveSkillTooltipLines,
    getUsesPerSecond: getDefaultUsesPerSecond,
    getResourceCosts: getDefaultResourceCosts,
}

function getDefaultPassiveSkillTooltipLines(state: ClassicState, skill: PassiveSkillInstance) {
    const lines: TooltipLine[] = [
        `Lvl ${skill.level} ${skill.definition.name}`,
        ...(skill.definition.getDescription?.(state, skill) || []),
    ];
    return lines;
}

const defaultPassiveSkillFunctions = {
    getTooltipLines: getDefaultPassiveSkillTooltipLines,
}

function flurryHits(state: ClassicState, skill: ActiveSkillInstance): number {
    // If this is too weak, we can try this instead:
    // return Math.ceil(state.hero.getAttacksPerSecond(state) * (1 + 2 * skill.level));
    return Math.ceil(state.hero.getAttacksPerSecond(state)) + 2 * skill.level;
}
export const flurry: ClassicActiveSkill = {
    skillType: 'active',
    name: 'Flurry',
    ...defaultActiveSkillFunctions,
    getDescription(state: ClassicState, skill: ActiveSkillInstance) {
        const hits = flurryHits(state, skill);
        return [
            `After every 5 basic attacks, attack ${hits} times over 1 second.`,
        ];
    },
    getUseTime(state: ClassicState, skill: ActiveSkillInstance) {
        // Skill takes 1 second to use.
        return 1;
    },
    getPrepTime(state: ClassicState, skill: ActiveSkillInstance) {
        // Skill becomes available after making 5 normal attacks.
        return 5 / state.hero.getAttacksPerSecond(state);
    },
    getHitsPerUse(state: ClassicState, skill: ActiveSkillInstance) {
        return [{
            hits: flurryHits(state, skill),
            damage: state.hero.getAttackDamage(state),
        }];
    },
};

function chargedAttackMultiplier(state: ClassicState, skill: ActiveSkillInstance): number {
    return (2 / state.hero.getAttacksPerSecond(state)) * (1 + skill.level);
}
export const chargedAttack: ClassicActiveSkill = {
    skillType: 'active',
    name: 'Charged Attack',
    ...defaultActiveSkillFunctions,
    getDescription(state: ClassicState, skill: ActiveSkillInstance) {
        return [
            `Charge an attack that deals more damage the slower your attack speed is.`,
            `Deals ${chargedAttackMultiplier(state, skill).toFixed(1)}x damage.`,
        ];
    },
    getCooldown(state: ClassicState, skill: ActiveSkillInstance) {
        // Cooldown time increases by 1 second per level.
        return 4 + skill.level;
    },
    getUseTime(state: ClassicState, skill: ActiveSkillInstance) {
        // Duration is the same as a normal attack
        return 1 / state.hero.getAttacksPerSecond(state);
    },
    getHitsPerUse(state: ClassicState, skill: ActiveSkillInstance) {
        return [{ hits: 1, damage: chargedAttackMultiplier(state, skill) * state.hero.getAttackDamage(state) }];
    },
};

function takeAimCriticalStrikeCount(state: ClassicState, skill: ActiveSkillInstance) {
    return 1 + Math.floor(skill.level / 2);
}
export const takeAim: ClassicActiveSkill = {
    skillType: <const>'active',
    name: 'Take Aim',
    ...defaultActiveSkillFunctions,
    getDescription(state: ClassicState, skill: ActiveSkillInstance) {
        const strikeCount = takeAimCriticalStrikeCount(state, skill);
        const strikes = (strikeCount === 1)
            ? 'critical strike'
            : strikeCount + ' critical strikes'
        return [
            `Until your next ${strikes}, gain a buff that grants:`,
            ...getModifierTooltipLines(skill.definition.getBuffModifiers!(state, skill, 1), '  '),
        ];
    },
    getCooldown(state: ClassicState, skill: ActiveSkillInstance) {
        return 5;
    },
    getManaCost(state: ClassicState, skill: ActiveSkillInstance) {
        return 5 + (skill.level - 1);
    },
    getBuffDuration(state: ClassicState, skill: ActiveSkillInstance) {
        // The duration of this buff depends on critical chance, but the buff itself modifies critical chance,
        // so we temporarily apply the buff while calculating the duration.
        const modifiers = skill.definition.getBuffModifiers!(state, skill, 1);
        // Adding/removing modifiers clears the state cache, so do this on a cloned state for temporary calculations.
        const testState = state.clone();
        testState.hero.addStatModifiers(testState, modifiers);
        const duration =  takeAimCriticalStrikeCount(state, skill) / testState.hero.getAttacksPerSecond(testState) / testState.hero.getCriticalChance(testState);

        return duration;
    },
    getBuffModifiers(state: ClassicState, skill: ActiveSkillInstance, upTime: number) {
        // Since crit chance + crit multiplier are typically used in a product,
        // changing both will result in the square of the effect, so we balance this out
        // by using the square root of the upTime percentage instead.
        const effectiveness = Math.sqrt(upTime);
        return [{
            stat: 'criticalChance',
            flatBonus: (0.2 + (skill.level - 1) / 50) * effectiveness,
        }, {
            stat: 'criticalMultiplier',
            flatBonus: (0.5 + (skill.level - 1) / 4) * effectiveness,
        }];
    },
};

function fireballDamageMultiplier(state: ClassicState, skill: ActiveSkillInstance) {
    return (2 + 2 * (skill.level - 1) / 5);
}
export const fireball: ClassicActiveSkill = {
    skillType: 'active',
    name: 'Fireball',
    ...defaultActiveSkillFunctions,
    getDescription(state: ClassicState, skill: ActiveSkillInstance) {
        const magicDamage = state.hero.getMagicDamage(state);
        const multiplier = fireballDamageMultiplier(state, skill);
        return [
            `Hurl a magic fireball at the enemy.`,
            `Deals ${magicDamage.toFixed(0)}x${multiplier.toFixed(1)}=${(magicDamage * multiplier).toFixed(1)} damage.`,
        ];
    },
    getCooldown(state: ClassicState, skill: ActiveSkillInstance) {
        return 2;
    },
    getManaCost(state: ClassicState, skill: ActiveSkillInstance) {
        return 5 + (skill.level - 1);
    },
    getCastTime(state: ClassicState, skill: ActiveSkillInstance) {
        return 0.2;
    },
    getHitsPerUse(state: ClassicState, skill: ActiveSkillInstance) {
        // TODO: this should be magic projectile fire damage.
        return [{ hits: 1, damage: state.hero.getMagicDamage(state) * fireballDamageMultiplier(state, skill) }];
    },
};

function frostBombDamageMultiplier(state: ClassicState, skill: ActiveSkillInstance) {
    return 10 + 2 * (skill.level - 1);
}
export const frostBomb: ClassicActiveSkill = {
    skillType: 'active',
    name: 'Frost Bomb',
    ...defaultActiveSkillFunctions,
    getDescription(state: ClassicState, skill: ActiveSkillInstance) {
        const magicDamage = state.hero.getMagicDamage(state);
        const multiplier = frostBombDamageMultiplier(state, skill);
        return [
            `Create an explosion of ice around you.`,
            `Deals ${magicDamage.toFixed(0)}x${multiplier.toFixed(1)}=${(magicDamage * multiplier).toFixed(1)} damage.`,
        ];
    },
    getCooldown(state: ClassicState, skill: ActiveSkillInstance) {
        return 10;
    },
    getManaCost(state: ClassicState, skill: ActiveSkillInstance) {
        return 20 + 5 * (skill.level - 1);
    },
    getCastTime(state: ClassicState, skill: ActiveSkillInstance) {
        return 0.5;
    },
    getHitsPerUse(state: ClassicState, skill: ActiveSkillInstance) {
        // TODO: this should be magic area cold damage.
        return [{ hits: 1, damage: state.hero.getMagicDamage(state) * frostBombDamageMultiplier(state, skill) }];
    },
};

function sparkDamageMultiplier(state: ClassicState, skill: ActiveSkillInstance) {
    return (0.5 + (skill.level - 1) / 10);
}
export const spark: ClassicActiveSkill = {
    skillType: 'active',
    name: 'Spark',
    ...defaultActiveSkillFunctions,
    getDescription(state: ClassicState, skill: ActiveSkillInstance) {
        const magicDamage = state.hero.getMagicDamage(state);
        const multiplier = sparkDamageMultiplier(state, skill);
        return [
            `Rapidly shoot sparks of electricity at enemies.`,
            `Deals ${magicDamage.toFixed(0)}x${multiplier.toFixed(1)}=${(magicDamage * multiplier).toFixed(1)} damage.`,
        ];
    },
    getManaCost(state: ClassicState, skill: ActiveSkillInstance) {
        return 1 + (skill.level - 1) / 2;
    },
    getCastTime(state: ClassicState, skill: ActiveSkillInstance) {
        return 0.2;
    },
    getHitsPerUse(state: ClassicState, skill: ActiveSkillInstance) {
        // TODO: this should be magic projectile lightning damage.
        return [{ hits: 1, damage: state.hero.getMagicDamage(state) * sparkDamageMultiplier(state, skill) }];
    },
};

export const manaSiphon: ClassicPassiveSkill = {
    skillType: 'passive',
    name: 'Mana Siphon',
    ...defaultPassiveSkillFunctions,
    getDescription(state: ClassicState, skill: PassiveSkillInstance) {
        return [
            `Gain ${skill.level} mana on hit.`,
        ];
    },
    getModifiers(state: ClassicState, skill: PassiveSkillInstance) {
        return [{ stat: 'manaOnHit', flatBonus: skill.level }];
        // This buff is recursive in nature because manaSiphon gives flat mana regeneration per attack hit,
        // But mana regeneration can change attack hits per second.
        // This is the mana regen this ability would grant ignoring its downstream effect on attacks per second.
        /*const baseManaRegen = skill.level * state.hero.getAttackHitsPerSecond(state);

        const maxManaModifier: StatModifier = { stat: 'manaRegen', flatBonus: 100 * baseManaRegen };

        // Adding/removing modifiers clears the state cache, so do this on a cloned state for temporary calculations.
        const testState = state.clone();
        testState.hero.addStatModifiers(testState, [maxManaModifier]);
        // This is the mana regent his ability could theoretically grant if downstream effects made it 100x as powerful.
        const maxManaRegen = skill.level * testState.hero.getAttackHitsPerSecond(testState);
        testState.hero.removeStatModifiers(testState, [maxManaModifier]);

        // We expect the actual effect on mana to be between the base+max so we average the two as inputs to calculating
        // the actual buff we will grant for this skill.
        const estimateManaModifier: StatModifier = { stat: 'manaRegen', flatBonus: (baseManaRegen + maxManaRegen) / 2 };
        testState.hero.addStatModifiers(testState, [estimateManaModifier]);
        const effectiveManaRegen = skill.level * testState.hero.getAttackHitsPerSecond(testState);
        testState.hero.removeStatModifiers(testState, [estimateManaModifier]);

        return [{ stat: 'manaRegen', flatBonus: effectiveManaRegen }];*/
    },
};

// TODO: Berserk => attack speed on hit
// TODO: Venom 10*level% extra damage as poison damage
// TODO: Careful Casting +10N% cooldown speed -10N% casting speed
