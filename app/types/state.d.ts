interface GameState {
    mode?: Mode<any>
    inventory: Inventory
    nexus: {
        levelsGained: number
        essence: number
        essenceGoal: number
        nextEssenceGoal: number
        gainedEssence: number
        gainedEssenceTime?: number
        lostEssence: number
        lostEssenceTime?: number
        previewEssenceChange: number
    }
    craftingBench: CraftingBench
    craftedWeapons: CraftedWeapon[]
    craftedArmors: CraftedArmor[]
    craftedCharms: CraftedCharm[]
    // Which resources have been discovered this round.
    discoveredItems: Set<InventoryKey>
    // List of heroes available to summon.
    availableHeroes: Hero[],
    selectedHero?: Hero
    openOptionsPanel?: boolean
    openCharacterPanel?: boolean
    openChooseArmorPanel?: boolean
    openChooseWeaponPanel?: boolean
    openChooseCharmPanel?: boolean
    itemsToSelectFrom?: InventoryItem[]
    openInventoryPanel?: boolean
    openCraftingBenchPanel?: boolean
    openJobsPanel?: boolean
    // Used for tracking which charm is being updated.
    selectedCharmIndex?: number
    hoveredAbility?: Ability
    hoverTooltip?: UIElement
    maxHeroSkillPoints: number
    heroSlots: (Hero | undefined)[]
    // This is set when the user clicks the button on a Nexus ability slot to assign an ability to it.
    // The Nexus Ability Panel is displayed while this is set.
    selectedNexusAbilitySlot?: number
    hudUIElements: UIElement[]
    openPanels: UIElement[]
    nextWaveIndex: number
    lastTimeRendered: number
    time: number
    mouse: {
        currentPosition: Point
        mouseDownPosition?: Point
        mouseDownTarget?: MouseTarget
        mouseHoverTarget?: MouseTarget
        isOverCanvas?: boolean
        // This can be set to indicate the current mouse press has been handled and should not trigger
        // any further actions, such as drag to move.
        pressHandled?: boolean
    },
    keyboard: {
        gameKeyValues: number[]
        gameKeysDown: Set<number>
        gameKeysPressed: Set<number>
        // The set of most recent keys pressed, which is recalculated any time
        // a new key is pressed to be those keys pressed in that same frame.
        mostRecentKeysPressed: Set<number>
        gameKeysReleased: Set<number>
    },
    autosaveEnabled: boolean
    lastSavedState?: SavedGameState,
}


type SavedEquipment = SavedCraftedItem|InventoryKey|undefined
interface SavedHeroData {
    heroType: HeroType
    level: number
    experience: number
    abilityLevels: number[]
    weapon: SavedEquipment
    armor: SavedEquipment
    charms: (SavedEquipment)[]
    skills: {
        [key in HeroSkillType]?: HeroSkill
    }
}
interface SavedCraftedItem {
    equipmentType: EquipmentType
    materials: InventoryKey[]
    decorations: InventoryKey[]
}
interface SavedGameState {
    heroSlots: (SavedHeroData|undefined)[]
    craftedItems: SavedCraftedItem[]
    inventory: {[key in InventoryKey]?: number}
    nextWaveIndex: number
}
