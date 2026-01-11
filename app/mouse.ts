import {canvas, canvasScale} from 'app/gameConstants'
import {isPointInRect} from 'app/utils/geometry';

let isMouseDownOnCanvas = false, lastMouseDownPosition: Point|undefined, lastMouseUpPosition: Point|undefined;
let lastMousePosition: Point = {x: 300, y: 300}, isMouseOverCanvas = false;

export function registerMouseEventHandlers() {
    // This event is fired as soon as the mouse button is pressed over the canvas.
    canvas.addEventListener('mousedown', (event: MouseEvent) => {
        isMouseDownOnCanvas = true;
        lastMousePosition = getMousePosition(event, canvas, canvasScale);
        lastMouseDownPosition = lastMousePosition;
    });

    document.addEventListener('mouseup', (event: MouseEvent) => {
        isMouseDownOnCanvas = false;
        lastMousePosition = getMousePosition(event, canvas, canvasScale);
        lastMouseUpPosition = lastMousePosition;
    });

    canvas.addEventListener('mousemove', (event: MouseEvent) => {
        lastMousePosition = getMousePosition(event, canvas, canvasScale);
        isMouseOverCanvas = true;
    });
    canvas.addEventListener('mouseout', (event: MouseEvent) => {
        isMouseOverCanvas = false;
    });
}

// Recursively find an interactive element from the list of elements or their descendants.
function getMouseElementAtPoint(state: GameState, point: Point, elements: UIElement[]): MouseTarget|null {
    // const locationTarget = convertToWorldTarget(state, screenPoint);
    for (const element of [...elements].reverse()) {
        if (element.getChildren) {
            const childPoint = {x: point.x - element.x, y: point.y - element.y};
            const target = getMouseElementAtPoint(state, childPoint, element.getChildren(state));
            if (target){
                return target;
            }
        }
        if (isPointInRect(element, point)) {
            return element;
        }
    }
    return null;
}


// Returns the highest priority mouse target under the given screen point.
function getTargetAtScreenPoint(state: GameState, screenPoint: Point): MouseTarget {
    // First, check for HUD elements.
    const hudTarget = getMouseElementAtPoint(state, screenPoint, state.hudUIElements);
    if (hudTarget) {
        return hudTarget;
    }

    return null;
}

export function isMouseOverTarget(state: GameState, target: MouseTarget): boolean {
    const hoverTarget = state.mouse.mouseHoverTarget;
    if (!hoverTarget) {
        return false;
    }
    if (hoverTarget === target) {
        return true;
    }
    if (target.objectType === 'uiButton' || target.objectType === 'uiContainer') {
        if (hoverTarget.objectType !== target.objectType) {
            return false;
        }
        return !!target.uniqueId && hoverTarget.uniqueId === target.uniqueId;
    }
    return false;
}

export function updateMouseActions(state: GameState) {
    state.mouse.currentPosition = lastMousePosition;
    state.mouse.isOverCanvas = isMouseOverCanvas;
    // Trigger a click any time lastMouseUpPosition has been set since the last time we updated.
    if (lastMouseUpPosition && !state.mouse.pressHandled) {
        // If state.mouse.mouseDownPosition was set assume the click started at this position.
        // We definitely want to use this value if the user has released the mouse and pressed
        // again since the last update, in which the new press should have no bearing on the
        // click action, and this also works well enough for all other cases with additional
        // presses+releases as we only process a maximum of one click action per frame.
        const downPoint = state.mouse.mouseDownPosition
            || lastMouseDownPosition
            || lastMousePosition;
        handleMouseClick(state, downPoint, lastMouseUpPosition);
    }
    // Make sure that state.mouse.mouseDownPosition and state.mouse.mouseDownTarget
    // are set consistently with the current state of the mouse and the mose recent position
    // that we recorded a mouse down event on the canvas.
    if (isMouseDownOnCanvas) {
        const previousMouseDownPosition = state.mouse.mouseDownPosition;
        state.mouse.mouseDownPosition = lastMouseDownPosition
            || state.mouse.mouseDownPosition
            || lastMousePosition;
        // Update state.mouse.mouseDownTarget any time state.mouse.mouseDownPosition is changed.
        if (previousMouseDownPosition !== state.mouse.mouseDownPosition) {
            const target = getTargetAtScreenPoint(state, state.mouse.mouseDownPosition);
            state.mouse.mouseDownTarget = target;
            checkToHandleMousePress(state);
        }
    } else {
        delete state.mouse.mouseDownPosition;
        delete state.mouse.mouseDownTarget;
        delete state.mouse.pressHandled;
    }
    // Delete these values to track that they have been processed.
    lastMouseUpPosition = undefined;
    lastMouseDownPosition = undefined;

    // If the user clicks anywhere on the world that has no mouse target and holds,
    // they will set the movement target to the current mouse position every frame.
    delete state.mouse.mouseHoverTarget;
    if (!state.mouse.mouseDownPosition) {
        const target = getTargetAtScreenPoint(state, state.mouse.currentPosition);
        state.mouse.mouseHoverTarget = target;
        if (target?.objectType === 'uiButton' || target?.objectType === 'uiContainer') {
            target.onHover?.(state);
        }
    }
}

function checkToHandleMousePress(state: GameState) {
    const target = state.mouse.mouseDownTarget;
    if (state.mouse.pressHandled || !target) {
        return;
    }
    // Trigger the effect of a button.
    if (target?.objectType === 'uiButton' || target?.objectType === 'uiContainer') {
        state.mouse.pressHandled = target.onPress?.(state);
    }
}

function handleMouseClick(state: GameState, down: Point, up: Point) {
    const downTarget = getTargetAtScreenPoint(state, down);
    const upTarget = getTargetAtScreenPoint(state, up);
    if (!downTarget || downTarget.objectType === 'point' || upTarget.objectType === 'point'){
        return;
    }
    // Trigger the effect of a button.
    if (downTarget?.objectType === 'uiButton' || downTarget?.objectType === 'uiContainer') {
        if (upTarget.objectType === downTarget.objectType) {
            if (downTarget !== upTarget && (!downTarget.uniqueId || downTarget.uniqueId !== upTarget.uniqueId)) {
                return;
            }
            downTarget.onClick?.(state);
        }
        return;
    }
}

function getMousePosition(event: MouseEvent, container?: HTMLElement, scale = 1): Point {
    if (container) {
        const containerRect:DOMRect = container.getBoundingClientRect();
        return {
            x: (event.pageX - containerRect.x) / scale,
            y: (event.pageY - containerRect.y) / scale,
        };
    }
    return {x: event.pageX / scale, y: event.pageY / scale};
}
