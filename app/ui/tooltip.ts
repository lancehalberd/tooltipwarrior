import {canvas, context, uiSize} from 'app/gameConstants';
import {drawFrame} from 'app/utils/animations';
import {fillBorderedRect, fillText, measureText} from 'app/utils/draw';
import {statModifierStrings} from 'app/utils/modifiableStat';


interface TooltipProps extends Partial<UIContainer> {
    lines: TooltipLine[]
    textProps?: Partial<FillTextProperties>
    color?: CanvasFill
    backgroundColor?: CanvasFill
}
export class Tooltip implements UIButton {
    objectType = <const>'uiButton';
    lines = this.props.lines;
    textProps = this.props.textProps;
    x = this.props.x ?? 0;
    y = this.props.y ?? 0;
    w = this.props.w ?? 100;
    h = this.props.h ?? 2 * uiSize;
    color = this.props.color ?? '#FFF';// '#000';
    backgroundColor = this.props.backgroundColor ?? '#000';// '#AFA';
    constructor(state: GameState, public props: TooltipProps) {
        this.resize();
        const {x, y} = state.mouse.currentPosition;
        if (x < canvas.width / 2) {
            this.x = Math.min(x + uiSize, canvas.width - this.w - uiSize);
        } else {
            this.x = Math.max(x - this.w - uiSize, uiSize);
        }
        if (y < canvas.height / 2) {
            this.y = Math.min(y + uiSize, canvas.height - this.h - uiSize);
        } else {
            this.y = Math.max(y - this.h - uiSize, uiSize);
        }
    }
    resize() {
        let w = 0, h = 0;

        for (const line of this.lines) {
            if (!line) {
                h += uiSize / 2;
                continue;
            }
            if (typeof line === 'number' || typeof line === 'string') {
                const measurements = measureText(context, {
                    text: line,
                    textAlign: 'left', textBaseline: 'top',
                    ...this.textProps,
                });
                w = Math.max(w, measurements.width);
                h += measurements.fontBoundingBoxAscent + measurements.fontBoundingBoxDescent + 2;
            } else {
                const measurements = measureText(context, {
                    ...this.textProps,
                    ...line,
                    textAlign: 'left', textBaseline: 'top',
                });
                w = Math.max(w, measurements.width + (line.icon ? line.icon.w + 2 : 0));
                h += measurements.fontBoundingBoxAscent + measurements.fontBoundingBoxDescent + 2;
            }
        }
        this.w = (uiSize + w) | 0;
        this.h = (uiSize + h) | 0;
    }
    drawBackground(context: CanvasRenderingContext2D, state: GameState) {
        fillBorderedRect(context, this, {
            borderColor: this.color,
            fillColor: this.backgroundColor,
        });
    }
    render(context: CanvasRenderingContext2D, state: GameState) {
        this.x = (this.x) | 0;
        this.y = (this.y) | 0;
        this.drawBackground(context, state);
        const x = this.x + uiSize / 2;
        let y = this.y + uiSize / 2 + 2;
        for (const line of this.lines) {
            if (!line) {
                y += uiSize / 2;
                continue;
            }
            if (typeof line === 'number' || typeof line === 'string') {
                const measurements = fillText(context, {
                    text: line,
                    x,
                    y,
                    textAlign: 'left',
                    textBaseline: 'top',
                    color: this.color,
                    ...this.textProps,
                    measure: true,
                });
                if (measurements) {
                    y += measurements.fontBoundingBoxAscent + measurements.fontBoundingBoxDescent + 2;
                }
            } else {
                let x = this.x + uiSize / 2;
                if (line.textAlign === 'center') {
                    x = this.x + this.w / 2;
                } else if (line.textAlign === 'right') {
                    x = this.x + this.w - uiSize / 2;
                }
                const measurements = fillText(context, {
                    x, y,
                    textAlign: 'left', textBaseline: 'top',
                    color: this.color,
                    ...this.textProps,
                    ...line,
                    measure: true,
                });
                if (measurements) {
                    const height = measurements.fontBoundingBoxAscent + measurements.fontBoundingBoxDescent;
                    if (line.icon) {
                        drawFrame(context, line.icon, {...line.icon, x: x + measurements.width + 2, y: y + (height - line.icon.h) / 2 - 2});
                    }
                    y += height + 2;
                }
            }
        }
    }
}

export const tooltipText: Partial<FillTextProperties> = {
    size: 20,
}

export function showWeaponTooltip(state: GameState, item?: Weapon) {
    if (!item) {
        return;
    }
    state.hoverTooltip = new Tooltip(state, {textProps: tooltipText, lines: [
        item.name,
        '',
        'Damage: ' + item.weaponStats.damage,
        ...statModifierStrings(item.weaponStats.modifiers),
    ]});
    return true;
}

export function showArmorTooltip(state: GameState, item?: Armor) {
    if (!item) {
        return;
    }
    state.hoverTooltip = new Tooltip(state, {textProps: tooltipText, lines: [
        item.name,
        '',
        'Armor: ' + item.armorStats.armor,
        ...statModifierStrings(item.armorStats.modifiers),
    ]});
    return true;
}

export function showCharmTooltip(state: GameState, item?: Charm) {
    if (!item) {
        return;
    }
    state.hoverTooltip = new Tooltip(state, {textProps: tooltipText, lines: [
        item.name,
        '',
        ...statModifierStrings(item.charmStats.modifiers),
    ]});
    return true;
}

export function showSimpleTooltip(state: GameState, lines: TooltipLine[]) {
    state.hoverTooltip = new Tooltip(state, {textProps: tooltipText, lines});
    return true;
}

/*
export function renderTooltipLine(context: CanvasRenderingContext2D, {x, y}: Point, line: TooltipLine, defaultTextStyle: TextStyle = {}) {
    // If we pass a rectangle instead of a point we could center lines horizontally using the rectangle width.
    if (typeof line === 'number' || typeof line === 'string') {
        fillText(context, {
            text: line,
            x,
            y,
            textAlign: 'left',
            textBaseline: 'top',
            ...defaultTextStyle,
        });
    } else {
        fillText(context, {
            x, y,
            ...defaultTextStyle,
            ...line,
        });
    }
}*/
