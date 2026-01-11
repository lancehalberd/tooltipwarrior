import {saveGame} from 'app/utils/saveGame';

export function getNewGameState(): GameState {

    const state: GameState = {
        nexus: {
            levelsGained: 0,
            essence: 10,
            essenceGoal: 10,
            nextEssenceGoal: 10,
            gainedEssence: 0,
            lostEssence: 0,
            previewEssenceChange: 0,
        },
        maxHeroSkillPoints: 7,
        heroSlots: [undefined],
        inventory: {},
        craftedWeapons: [],
        craftedArmors: [],
        craftedCharms: [],
        craftingBench: {
            equipmentType: 'weapon',
            maxDecorationSlots: 0,
            baseMaterialSlots: [],
            decorationSlots: [],
        },
        discoveredItems: new Set(),
        availableHeroes: [],
        lastTimeRendered: 0,
        time : 0,
        nextWaveIndex: 0,
        hudUIElements: [],
        openPanels: [],
        mouse: {
            currentPosition: {x: 300, y: 300},
        },
        keyboard: {
            gameKeyValues: [],
            gameKeysDown: new Set(),
            gameKeysPressed: new Set(),
            gameKeysReleased: new Set(),
            mostRecentKeysPressed: new Set(),
        },
        autosaveEnabled: true,
    };

    return state;
}

let state: GameState = getNewGameState();
window.state = state;
export function getState(): GameState {
    return state;
}
window.getState = getState
export function setState(newState: GameState) {
    state = newState;
    window.state = state;
}
window.setState = setState;
export function resetGame(): GameState {
    setState(getNewGameState());
    return state;
}
window.resetGame = resetGame;

export function restartGame(state: GameState) {
    const autosaveEnabled = state.autosaveEnabled;
    const newGameState = getNewGameState();
    setState(newGameState);
    newGameState.autosaveEnabled = autosaveEnabled;
    if (autosaveEnabled) {
        saveGame(newGameState);
    }
}
window.restartGame = restartGame;


