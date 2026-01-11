
interface ModifiableStat<S, T> {
    baseValue: Computed<S, number, T>
    addedBonus: number
    percentBonus: number
    multipliers: number[]
    finalValue: number
    isDirty?: boolean
    minValue?: number
    maxValue?: number
}

type CoreStat = 'dex' | 'str' | 'int';

// These stats can be modified on all units.
type CommonModifiableStats = 'speed' | 'movementSpeed'
| 'attacksPerSecond' | 'damageMultiplier' | 'attackRange'
| 'incomingDamageMultiplier' | 'regenPerSecond';

type ModifiableHeroStat = CoreStat | CommonModifiableStats | 'maxHealth'
    | 'extraHitChance' | 'criticalChance' | 'criticalMultiplier'
    | 'cooldownSpeed'
    | 'armor' | 'maxDamageReduction'
    | 'maxMana' | 'manaRegen'
    | 'castSpeed' | 'bonusDamage';
type ModifiableHeroStats<S>
    = {[key in ModifiableHeroStat]: ModifiableStat<S, Hero>}
    & {[key in AnyModifiableStat]?: ModifiableStat<S, Hero>};


type ClassicModifiableHeroStat = CoreStat | CommonModifiableStats | 'maxHealth'
    | 'extraHitChance' | 'criticalChance' | 'criticalMultiplier'
    | 'cooldownSpeed'
    | 'armor' | 'maxDamageReduction'
    | 'maxMana' | 'manaRegen' | 'manaOnHit'
    | 'castSpeed' | 'bonusDamage';
type ClassicModifiableHeroStats<S> 
    = {[key in ClassicModifiableHeroStat]: ModifiableStat<S, ClassicHero>}
    & {[key in AnyModifiableStat]?: ModifiableStat<S, ClassicHero>};


type ModifiableEnemyStat = CommonModifiableStats;
type ModifiableEnemyStats<S> = {[key in ModifiableEnemyStat]: ModifiableStat<S, Enemy>};

type AnyModifiableStat = ModifiableHeroStat | ModifiableEnemyStat | ClassicModifiableHeroStat;

type ModifiableTarget = Hero|Enemy;


interface StatModifier {
    stat: AnyModifiableStat
    flatBonus?: number
    percentBonus?: number
    multiplier?: number
}
