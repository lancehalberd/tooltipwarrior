import {savedGameKey} from 'app/gameConstants';
import {clearCraftingBench} from 'app/ui/craftingBenchPanel';
import {isCraftedWeapon, isCraftedArmor, isCraftedCharm, typedKeys} from 'app/utils/types';


function exportSavedHeroData(hero: Hero|undefined): SavedHeroData|undefined {
    if (!hero) {
        return undefined;
    }
    const skills: {[key in HeroSkillType]?: HeroSkill} = {};
    for (const key of typedKeys(hero.skills)){
        const skill = hero.skills[key];
        if (skill) {
            skills[key] = {...skill};
        }
    }
    return {
        heroType: hero.definition.heroType,
        level: hero.level,
        experience: hero.experience,
        abilityLevels: hero.abilities.map(ability => ability.level),
        weapon: exportEquipment(hero.equipment.weapon),
        armor: exportEquipment(hero.equipment.armor),
        charms: hero.equipment.charms.map(charm => exportEquipment(charm)),
        skills,
    };
}

function exportEquipment(item: GenericItem|undefined): SavedEquipment  {
    if (!item) {
        return undefined;
    }
    if (isCraftedWeapon(item) || isCraftedArmor(item) || isCraftedCharm(item)) {
        return exportSavedCraftedItem(item);
    }
    return item.key;
}


function exportSavedCraftedItem(item: CraftedItem): SavedCraftedItem {
    return {
        equipmentType: item.equipmentType,
        materials: [...item.materials],
        decorations: [...item.decorations],
    };
}

function exportSavedGameState(state: GameState): SavedGameState {
    // Rather than save the crafting bench state, we just return items to the inventory before saving.
    clearCraftingBench(state);
    return {
        heroSlots: state.heroSlots.map(hero => exportSavedHeroData(hero)),
        craftedItems: [
            ...state.craftedWeapons.map(item => exportSavedCraftedItem(item)),
            ...state.craftedArmors.map(item => exportSavedCraftedItem(item)),
            ...state.craftedCharms.map(item => exportSavedCraftedItem(item)),
        ],
        inventory: {...state.inventory},
        nextWaveIndex: state.nextWaveIndex,
    };
}



function saveGameToLocalStorage(data: SavedGameState): void {
    try {
        console.log('Saving game', data);
        window.localStorage.setItem(savedGameKey, JSON.stringify(data));
    } catch (e) {
        console.error(e);
        debugger;
    }
}

export function saveGame(state: GameState): void {
    state.lastSavedState = exportSavedGameState(state);
    saveGameToLocalStorage(state.lastSavedState);
}
window.saveGame = saveGame;
function exportGameToClipboard(state: GameState): void {
    const savedGameState = exportSavedGameState(state);
    const jsonString = JSON.stringify(savedGameState);
    console.log('Writing saved game to clipboard');
    console.log(jsonString);
    navigator.clipboard.writeText(jsonString);
}
window.exportGameToClipboard = exportGameToClipboard;

export function checkToAutosave(state: GameState) {
    if (!state.autosaveEnabled) {
        return;
    }
    // Only autosave once per wave.
    if ((state.lastSavedState?.nextWaveIndex ?? 0) >= state.nextWaveIndex) {
        return;
    }
    saveGame(state);
}
