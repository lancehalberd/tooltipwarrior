
type EnemyType = 'kobold' | 'koboldArcher' | 'koboldCleric'
    | 'snake'| 'cobra'
    | 'flameElemental' | 'frostElemental' | 'stormElemental'
    | 'beetleEgg' | 'flyingBeetle'
    | 'phoenix'
    | 'mummy'
    | 'medusa';

type LootPoolGenerator = (state: GameState, enemy: Enemy) => WeightedDrop[]



interface EnemyLevelDerivedStats {
    // Max life of the enemy
    maxHealth: number
    // How much damage the enemy deals on attack
    damage: number
    // How fast the enemy attacks in Hertz
    attacksPerSecond: number
    // How far away the enemy can hit targets from in pixels.
    attackRange: number
    // How much experience the enemy grants when defeated.
    experienceWorth: number
    // How much essence the enemy grants when defeated.
    essenceWorth: number
    // This is in pixels per second.
    movementSpeed: number
}
interface EnemyDefinition<EnemyProps=any> {
    // Indicates the type of enemy
    name: string
    r: number
    color?: CanvasFill
    getStatsForLevel: (level: number) => EnemyLevelDerivedStats
    aggroRadius?: number
    isBoss?: boolean
    render?: (context: CanvasRenderingContext2D, state: GameState, enemy: Enemy<EnemyProps>) => void
    beforeUpdate?: (state: GameState, enemy: Enemy<EnemyProps>) => boolean
    afterUpdate?: (state: GameState, enemy: Enemy<EnemyProps>) => void
    onDeath?: (state: GameState, enemy: Enemy<EnemyProps>) => boolean
    abilities?: EnemyAbilityDefinition[]
    // Defaults to 0.1= 10%
    lootChance?: number
    getLootPool: LootPoolGenerator
    initialProps?: EnemyProps
}

interface WeightedDrop {
    keys: InventoryKey[]
    weight: number
}

interface Enemy<EnemyProps=any> extends Circle, ZoneLocation {
    objectType: 'enemy'
    theta: number
    enemyType: EnemyType
    level: number
    // Current life of the enemy
    health: number
    stats: ModifiableEnemyStats
    getMaxHealth: (state: GameState) => number
    render: (context: CanvasRenderingContext2D, state: GameState) => void
    // If this returns false, the regular update logic will be skipped.
    beforeUpdate?: (state: GameState, enemy: Enemy<EnemyProps>) => boolean
    update: (state: GameState) => void
    afterUpdate?: (state: GameState, enemy: Enemy<EnemyProps>) => void
    getChildren?: (state: GameState) => UIElement[]
    // If this returns false, the enemy won't actually die.
    onDeath?: (state: GameState, enemy: Enemy<EnemyProps>) => boolean
    addStatModifiers: (modifiers?: StatModifier[]) => void
    removeStatModifiers: (modifiers?: StatModifier[]) => void
    isBoss?: boolean
    abilities: EnemyAbility[]
    // Max life of the enemy
    maxHealth: number
    // How much experience the enemy grants when defeated.
    experienceWorth: number
    // How much essence the enemy grants when defeated.
    essenceWorth: number
    props: EnemyProps
    animationTime: number
}

interface PassiveEnemyAbilityDefinition {
    abilityType: 'passiveEnemyAbility'
    name: string
    update?: (state: GameState, enemy: Enemy, ability: PassiveEnemyAbility) => void
    // Called when the ability user hits any target.
    onHitTarget?: (state: GameState, enemy: Enemy, ability: PassiveEnemyAbility, target: AttackTarget) => void
    modifyDamage?: (state: GameState, enemy: Enemy, ability: PassiveEnemyAbility, target: AbilityTarget|undefined, damage: number) => number
    cleanup?: (state: GameState, enemy: Enemy, ability: PassiveEnemyAbility) => void
}

type EnemyAbilityDefinition =  PassiveEnemyAbilityDefinition;

interface PassiveEnemyAbility {
    abilityType: 'passiveEnemyAbility'
    definition: PassiveEnemyAbilityDefinition
}

type EnemyAbility = PassiveEnemyAbility;
