
type Computed<S, T, U> = T | ((state: S, object: U) => T);

interface Mode<ModeSavedData> {
    getElements(): UIElement[]
    // Returns an array of all core stats associated with this build.
    // A core stat is any stat that can be used to increase the level of the build.
    getCoreStats(): {label: string, value: number, goals: number[]}[]
    // Increases the level of the build by one, called whenever a core state reaches the threshold for the next level.
    canApplyChanges(): boolean
    applyChanges(): void
    canRevertChanges(): boolean
    revertChanges(): void
    loadData(savedData: ModeSavedData): void
    saveData(): ModeSavedData
}
