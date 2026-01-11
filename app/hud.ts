import { canvas, uiPadding } from 'app/gameConstants';
import { getHeroAbilityButtons } from 'app/ui/abilityButton';
import { craftingBenchPanel } from 'app/ui/craftingBenchPanel';
import { chooseArmorPanel, chooseCharmPanel, chooseWeaponPanel } from 'app/ui/equipmentPanels';
import { HeroPanel } from 'app/ui/heroPanel';
import { inventoryPanel } from 'app/ui/inventoryPanel';
import { optionsPanel } from 'app/ui/optionsPanel';
import { TextButton } from 'app/ui/textButton';
import { requireFrame, drawFrame } from 'app/utils/animations';

const leftEdge = 100;
/*
const restartButton = new TextButton({
    x: (canvas.width - 150) / 2,
    y: (canvas.height - 4 * uiSize) / 2,
    h: 4 * uiSize,
    w: 150,
    textProps: {size: 30,},
    text: 'Rewind',
    onHover(state: GameState) {
        return true;
    },
    onClick(state: GameState)  {
        restartGame(state);
        return true;
    },
});*/

const buttonProps = {
    textProps: { size: 25 },
    w: 100,
    h: 40,
}
const resetButton = new TextButton({
    ...buttonProps,
    x: (canvas.width - uiPadding) / 2 - buttonProps.w,
    y: canvas.height - buttonProps.h - uiPadding,
    text: 'Reset',
    onClick: (state: GameState) => {
        state.mode?.revertChanges();
        return true;
    },
});
const applyButton = new TextButton({
    ...buttonProps,
    x: (canvas.width + uiPadding) / 2,
    y: canvas.height - buttonProps.h - uiPadding,
    text: 'Apply',
    onClick: (state: GameState) => {
        state.mode?.applyChanges();
        return true;
    },
});

const heroPanel = new HeroPanel();

// Get buttons that appear as part of the HUD, fixed relative to the screen and on top of the field elements.
export function updateHudUIElements(state: GameState) {
    let leftAlignedPanels: UIElement[] = [];
    let rightAlignedPanels: UIElement[] = [];
    let centeredPanels: UIElement[] = [];
    const panelButtons: UIElement[] = [];
    state.hudUIElements = [];
    state.hudUIElements.push(menuButton);
    if (state.mode?.canRevertChanges()) {
        state.hudUIElements.push(resetButton);
    }
    if (state.mode?.canApplyChanges()) {
        state.hudUIElements.push(applyButton);
    }
    if (state.selectedHero) {
        state.hudUIElements = [...state.hudUIElements, ...getHeroAbilityButtons(state, state.selectedHero)];
    }
    if (state.openCharacterPanel) {
        leftAlignedPanels.push(heroPanel);
    }
    if (state.openChooseWeaponPanel) {
        leftAlignedPanels.push(chooseWeaponPanel);
    }
    if (state.openChooseArmorPanel) {
        leftAlignedPanels.push(chooseArmorPanel);
    }
    if (state.openChooseCharmPanel) {
        leftAlignedPanels.push(chooseCharmPanel);
    }
    if (state.openCraftingBenchPanel) {
        leftAlignedPanels.push(craftingBenchPanel);
    }
    if (state.openInventoryPanel) {
        rightAlignedPanels.push(inventoryPanel);
    }
    if (state.openOptionsPanel) {
        centeredPanels.push(optionsPanel);
    }
    leftAlignedPanels = [...leftAlignedPanels];



    if (state.mode) {
        for (const element of state.mode.getElements()) {
            state.hudUIElements.push(element);
        }
    }

    let x = leftEdge;// waveComponent.x + waveComponent.w;
    for (const openPanel of leftAlignedPanels) {
        openPanel.x = x;
        x += openPanel.w + 5;
        state.hudUIElements.push(openPanel);
    }
    x = canvas.width;
    for (const openPanel of rightAlignedPanels) {
        openPanel.x = x - openPanel.w;
        x -= (openPanel.w + 5);
        state.hudUIElements.push(openPanel);
    }
    for (const openPanel of centeredPanels) {
        openPanel.x = (canvas.width - openPanel.w) / 2;
        openPanel.y = (canvas.height - openPanel.h) / 2;
        state.hudUIElements.push(openPanel);
    }
    for (const openPanel of state.openPanels) {
        state.hudUIElements.push(openPanel);
    }
    x = 40 + uiPadding;
    for (const panelButton of panelButtons) {
        panelButton.x = x;
        x += panelButton.w + 5;
        state.hudUIElements.push(panelButton);
    }


    /*if (state.nexus.essence <= 0) {
        state.hudUIElements.push(restartButton);
    }*/

    for (const element of state.hudUIElements) {
        if (element.update) {
            element.update(state);
        }
    }



}

const menuButtonFrame = requireFrame('gfx/menuButton.png', { x: 0, y: 0, w: 139, h: 138 });

let scale = 1 / 3;
export const menuButton: UIButton = {
    objectType: 'uiButton',
    x: canvas.width - menuButtonFrame.w * scale - uiPadding,
    y: uiPadding,
    w: menuButtonFrame.w * scale,
    h: menuButtonFrame.h * scale,
    render(context: CanvasRenderingContext2D, state: GameState) {
        drawFrame(context, menuButtonFrame, this);
    },
    onPress(state: GameState) {
        state.openOptionsPanel = !state.openOptionsPanel;
        return true;
    }
};
