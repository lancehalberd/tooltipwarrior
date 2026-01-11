

interface ClassicState {
    hero: ClassicHero
    functionCacheIndex: number
    functionCache: Map<Function, { result: any, cacheIndex: number }>
    uiStack: UIElement[]
    clone: () => ClassicState
}
interface ClassicHero {
    level: number
    skillPoints: number
    skills: ClassicSkillInstance<ClassicSkill>[]
    skillSlots: (ClassicSkillInstance<ClassicSkill> | undefined)[]
    selectedSkill?: ClassicSkillInstance<ClassicSkill>;
    getAttackDamage: (state: ClassicState) => number
    getAttacksPerSecond: (state: ClassicState) => number
    getAttackHitsPerSecond: (state: ClassicState) => number
    getMagicDamage: (state: ClassicState) => number
    getCastSpeed: (state: ClassicState) => number
    getCooldownReduction: (state: ClassicState) => number
    getCriticalChance: (state: ClassicState) => number
    getCriticalMultiplier: (state: ClassicState) => number
    getMaxHealth: (state: ClassicState) => number
    getHealthRegen: (state: ClassicState) => number
    getMaxMana: (state: ClassicState) => number
    getManaRegen: (state: ClassicState) => number
    getManaOnHit: (state: ClassicState) => number


    //applySkill: (state: ClassicState, skill: ClassicSkillInstance<any>) => void
    //removeSkill: (state: ClassicState, skill: ClassicSkillInstance<any>) => void
    updateSimpleModifiers: (state: ClassicState) => void
    updateBuffModifers: (state: ClassicState, skillUsage: ClassicSkillUsage[]) => void
    addStatModifiers: (state: ClassicState, modifiers?: StatModifier[]) => void
    removeStatModifiers: (state: ClassicState, modifiers?: StatModifier[]) => void
}
interface ClassicSavedData {
}

type ClassicResource = 'seconds' | 'mana' | 'health'

interface ClassicResourceCost {
    resource: ClassicResource
    amount: number
}

interface ClassicHit {
    // A Classic Hit can represent any number of identical hits.
    hits: number
    damage: number
}
interface ClassicActiveSkill {
    skillType: 'active'
    name: string
    getDescription?: (state: ClassicState, skill: ActiveSkillInstance) => TooltipLine[]
    getTooltipLines: (state: ClassicState, skill: ActiveSkillInstance) => TooltipLine[]
    // Cooldown between skill uses that can be reduced by cooldown reduction.
    getCooldown?: (state: ClassicState, skill: ActiveSkillInstance) => number
    // Time to prepare skill use that is unrelated to cooldown reduction.
    getPrepTime?: (state: ClassicState, skill: ActiveSkillInstance) => number
    // Time spent using a skill that can be reduce with increased cast speed.
    // This value is added to "use time" if both values are defined.
    getCastTime?: (state: ClassicState, skill: ActiveSkillInstance) => number
    // This is the time it takes the user to complete using the skill afte they activate it.
    getUseTime?: (state: ClassicState, skill: ActiveSkillInstance) => number
    getManaCost?: (state: ClassicState, skill: ActiveSkillInstance) => number
    getHealthCost?: (state: ClassicState, skill: ActiveSkillInstance) => number
    // Average number of times a second the user can activate this skill, ignoring any
    // resource constraints.
    getUsesPerSecond?: (state: ClassicState, skill: ActiveSkillInstance) => number
    // Resources required to activate the skill, including time if the skill
    // has a use time.
    getResourceCosts?: (state: ClassicState, skill: ActiveSkillInstance) => ClassicResourceCost[]
    getHitsPerUse?: (state: ClassicState, skill: ActiveSkillInstance) => ClassicHit[]
    getBuffDuration?: (state: ClassicState, skill: ActiveSkillInstance) => number
    getBuffModifiers?: (state: ClassicState, skill: ActiveSkillInstance, upTime: number) => StatModifier[]
    getModifiers?: (state: ClassicState, skill: ActiveSkillInstance) => StatModifier[]
}
interface ClassicPassiveSkill {
    skillType: 'passive'
    name: string
    getDescription?: (state: ClassicState, skill: PassiveSkillInstance) => TooltipLine[]
    getTooltipLines: (state: ClassicState, skill: PassiveSkillInstance) => TooltipLine[]
    getModifiers?: (state: ClassicState, skill: PassiveSkillInstance) => StatModifier[]
}

interface ClassicSkillInstance<S>{
    level: number
    definition: S
}
type ActiveSkillInstance = ClassicSkillInstance<ClassicActiveSkill>
type PassiveSkillInstance = ClassicSkillInstance<ClassicPassiveSkill>

type ClassicSkill = ClassicActiveSkill | ClassicPassiveSkill;

interface ClassicSkillUsage {
    skill: ActiveSkillInstance
    maxUsesPerSecond: number
    usesPerSecond: number
    resourceCostsPerUse?: Map<ClassicResource, number>
    hitsPerUse?: ClassicHit[]
}
