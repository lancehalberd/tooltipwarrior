import {canvas, context} from 'app/gameConstants'
import {renderHUD} from 'app/renderHUD';
import {getState} from 'app/state';

function render() {
    const state = getState();
    // Do no render more than once per update.
    if (state.lastTimeRendered < state.time) {
        // Erase the previous frame.
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#000'
        context.fillRect(0, 0, canvas.width, canvas.height);
        renderHUD(context, state);
        state.lastTimeRendered = state.time;
    }

    window.requestAnimationFrame(render);
}

export function startRendering() {
    window.requestAnimationFrame(render);
}
