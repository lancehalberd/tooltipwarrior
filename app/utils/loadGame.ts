import {requireItem} from 'app/modes/minmaxer/definitions/itemDefinitions';
import {savedGameKey} from 'app/gameConstants';
import {getNewGameState, setState} from 'app/state';
import {createCraftedItem} from 'app/ui/craftingBenchPanel';
import {isWeapon, isArmor, isCharm, typedKeys} from 'app/utils/types';


function importSavedHero(state: GameState, savedHeroData: undefined|Partial<SavedHeroData>): Hero|undefined {
    if (!savedHeroData) {
        return undefined;
    }
    for (let i = 0; i < state.availableHeroes.length; i++) {
        const hero = state.availableHeroes[i];
        if (hero.definition.heroType !== savedHeroData.heroType) {
            continue;
        }
        state.availableHeroes.splice(i--, 1);
        hero.level = savedHeroData.level ?? 1;
        hero.experience = savedHeroData.experience ?? 0 ;
        for (let i = 0; i < hero.abilities.length; i++) {
            hero.abilities[i].level = savedHeroData.abilityLevels?.[i] ?? 0;
            hero.spentSkillPoints += hero.abilities[i].level;
        }
        if (savedHeroData.weapon) {
            let item: GenericItem;
            if (typeof savedHeroData.weapon === 'string') {
                item = requireItem(savedHeroData.weapon);
            } else {
                item = importSavedCraftedItem(state, savedHeroData.weapon);
            }
            if (isWeapon(item)) {
                hero.equipment.weapon = item;
            }
        }
        if (savedHeroData.armor) {
            let item: GenericItem;
            if (typeof savedHeroData.armor === 'string') {
                item = requireItem(savedHeroData.armor);
            } else {
                item = importSavedCraftedItem(state, savedHeroData.armor);
            }
            if (isArmor(item)) {
                hero.equipment.armor = item;
            }
        }
        for (let i = 0; i < (savedHeroData.charms?.length ?? 0); i++) {
            const savedCharm = savedHeroData.charms?.[i];
            if (!savedCharm) {
                hero.equipment.charms[i] = undefined;
                continue;
            }
            let item: GenericItem;
            if (typeof savedCharm === 'string') {
                item = requireItem(savedCharm);
            } else {
                item = importSavedCraftedItem(state, savedCharm);
            }
            if (isCharm(item)) {
                hero.equipment.charms[i] = item;
            }
        }
        for (const key of typedKeys(savedHeroData.skills ?? {})){
            const skill = savedHeroData.skills?.[key];
            if (skill) {
                hero.skills[key] = {...skill};
                hero.totalSkillLevels += skill.level;
            }
        }
        hero.health = hero.getMaxHealth(state);
        hero.totalSkillPoints = Math.min(state.maxHeroSkillPoints, hero.level);
        return hero;
    }
}


function importSavedCraftedItem(state: GameState, savedItem: SavedCraftedItem): CraftedItem {
    return createCraftedItem(state, savedItem.equipmentType,
        savedItem.materials.map(key => requireItem(key)),
        savedItem.decorations.map(key => requireItem(key)),
    );
}

function importSavedGameFromJson(jsonString: string): void {
    const savedGameState = JSON.parse(jsonString) as SavedGameState;
    setState(importStateFromSavedGameState(savedGameState));
}
window.importSavedGameFromJson = importSavedGameFromJson;

export function loadGame(): GameState {
    try {
        const jsonString = window.localStorage.getItem(savedGameKey);
        if (jsonString) {
            const savedGameState = JSON.parse(jsonString) as SavedGameState;
            console.log('Loaded game');
            console.log(savedGameState)
            return importStateFromSavedGameState(savedGameState);
        }
        return getNewGameState();
    } catch (e) {
        console.error(e);
        debugger;
    }
    // Create a blank state with autosave disabled when we encounter an error during loading.
    // This will protect the old saved data from being overwritten when there are loading bugs.
    const defaultState = getNewGameState();
    defaultState.autosaveEnabled = false;
    return defaultState;
}
window.loadGame = loadGame;

function importStateFromSavedGameState(loadedGameState: SavedGameState): GameState {
    let state = getNewGameState();
    state.lastSavedState = loadedGameState;
    // When loading the game, mark the value as partial just to help catch additional errors from the definition
    // of the saved game state changing over time.
    const savedGameState: Partial<SavedGameState> = loadedGameState;
    if (savedGameState.heroSlots) {
        state.heroSlots = savedGameState.heroSlots.map(savedHeroData => importSavedHero(state, savedHeroData));
    }
    for (const craftedItem of (savedGameState.craftedItems?.map(item => importSavedCraftedItem(state, item)) ?? [])) {
        if (craftedItem.equipmentType === 'weapon') {
            state.craftedWeapons.push(craftedItem);
        } else if (craftedItem.equipmentType === 'armor') {
            state.craftedArmors.push(craftedItem);
        }else if (craftedItem.equipmentType === 'charm') {
            state.craftedCharms.push(craftedItem);
        }
    }
    state.inventory = {...savedGameState.inventory};
    for (const key of typedKeys(state.inventory)) {
        state.discoveredItems.add(key);
    }
    return state;
}
