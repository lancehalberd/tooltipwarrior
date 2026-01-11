

export function advanceDebugGameState(state: GameState) {
    // If wood is available, but not collected, simulate collecting 200 wood.
    if (state.nextWaveIndex > 4 && !state.discoveredItems.has('wood')) {
        state.inventory.wood = 200;
        state.discoveredItems.add('wood');
        return;
    }
    // If stone is available, but not collected, simulate collecting 200 stone.
    if (state.nextWaveIndex > 10 && !state.discoveredItems.has('stone')) {
        state.inventory.stone = 200;
        state.discoveredItems.add('stone');
        return;
    }
    // If the city has people, but no tools, acquire a starter set of tools.
    if (!state.inventory.woodHammer) {
        state.inventory.woodHammer = (state.inventory.woodHammer ?? 0) + 1;
        state.inventory.woodHatchet = (state.inventory.woodHatchet ?? 0) + 1;
        state.inventory.shortBow = (state.inventory.shortBow ?? 0) + 1;
        state.inventory.woodStaff = (state.inventory.woodStaff ?? 0) + 1;
        return;
    }
}
