import {canvas, frameLength} from 'app/gameConstants'
import {getState} from 'app/state';
import {updateHudUIElements} from 'app/hud';
import {gameKeys, wasGameKeyPressed, updateKeyboardState} from 'app/keyboard';
import {MVPMode} from 'app/modes/mvp/mvp';
import {ClassicMode} from 'app/modes/classic/classicMode';
import {updateMouseActions} from 'app/mouse';
import {toggleOptionsPanel} from 'app/ui/optionsPanel';


const demoMVPMpde = false;

function update() {
    const state = getState();
    let goals: number[] = [state.nexus.essence];
    if (!state.mode) {
        if (demoMVPMpde) {
            state.mode = new MVPMode();
        } else {
            state.mode = new ClassicMode();
        }
        const coreStats = state.mode.getCoreStats();
        for (const coreStat of coreStats) {
            state.nexus.essence = coreStat.value;
        }
    } else {
        // Check if any core stats have reached the threshold to level up.
        // Update Core Stat UI
        const coreStats = state.mode.getCoreStats();
        for (const coreStat of coreStats) {
            goals = coreStat.goals;
            if (coreStat.value > state.nexus.essence) {
                state.nexus.gainedEssence = coreStat.value - state.nexus.essence;
                state.nexus.gainedEssenceTime = state.time;
                state.nexus.essence = coreStat.value;
            } else if (coreStat.value < state.nexus.essence) {
                state.nexus.lostEssence = state.nexus.essence - coreStat.value;
                state.nexus.lostEssenceTime = state.time;
                state.nexus.essence = coreStat.value;
            }
        }
    }


    // Reset the essence preview every frame so it doesn't get stale.
    // This needs to run before updateMouseActions since it is often set when hovering over elements.
    state.nexus.previewEssenceChange = 0;
    delete state.hoveredAbility;
    delete state.hoverTooltip;


    if (state.nexus.gainedEssence && state.nexus.gainedEssenceTime) {
        const timeLeft = state.nexus.gainedEssenceTime + 1000 - state.time;
        if (timeLeft > 0) {
            // Reduce essence by one frame if there is time remaining.
            state.nexus.gainedEssence = state.nexus.gainedEssence * (timeLeft - frameLength) / timeLeft;
        } else {
            // If there is no time remaining, just set gained essence to 0.
            state.nexus.gainedEssence = 0;
        }
    }
    // If we are tracking lost essence, remove it linearly for 0.5 seconds after a second has passed.
    if (state.nexus.lostEssence && state.nexus.lostEssenceTime) {
        const timeLeft = state.nexus.lostEssenceTime + 600 - state.time;
        // There is a short delay before depleting the lost essence section.
        if (timeLeft > 0 && timeLeft < 400) {
            // Reduce essence by one frame if there is time remaining.
            state.nexus.lostEssence = state.nexus.lostEssence * (timeLeft - frameLength) / timeLeft;
        } else if (timeLeft <= 0) {
            // If there is no time remaining, just set gained essence to 0.
            state.nexus.lostEssence = 0;
        }
    }
    let displayedEssence = state.nexus.essence - state.nexus.gainedEssence;
    state.nexus.essenceGoal = goals[0];
    for (let i = goals.length - 1; i >= 0; i--) {
        if (displayedEssence < goals[i]) {
            state.nexus.essenceGoal = goals[i];
            state.nexus.levelsGained = i;
        }
    }

    updateMouseActions(state);
    // Show the "pointer" cursor when the mouse is over uiButtons.
    // This is often a hand with a pointing index finger that appears over buttons and links
    // in webpages.
    if (state.mouse.mouseHoverTarget?.objectType === 'uiButton' ||
        (
            state.mouse.mouseHoverTarget?.objectType === 'uiContainer'
            && (state.mouse.mouseHoverTarget.onPress || state.mouse.mouseHoverTarget.onClick)
        )
    ) {
        canvas.style.cursor = 'pointer';
    } else {
        canvas.style.cursor = 'default';
    }
    updateKeyboardState(state);
    if (wasGameKeyPressed(state, gameKeys.optionsPanel)) {
        toggleOptionsPanel(state);
    }

    if (wasGameKeyPressed(state, gameKeys.closeAll)) {
        // If something can be cancled/close, do that first.
        if (state.openOptionsPanel
            || state.openPanels.length
        ) {
            toggleOptionsPanel(state, false);
            state.openPanels = [];
        } else {
            // If there is nothing to be cancled, open the options menu.
            toggleOptionsPanel(state, true);
        }
    }

    // Pressing the debug key[K] allows you to quickly advance your progress for testing purposes.
    //if (wasGameKeyPressed(state, gameKeys.debug)) {
    //    advanceDebugGameState(state);
    //}

    //checkToAutosave(state);
    updateHudUIElements(state);

    // Advance state time, game won't render anything new if this timer isn't updated.
    state.time += frameLength;
}

export function startUpdating() {
    // Run update at 50FPS (once every 20 milliseconds).
    setInterval(update, frameLength);
}
