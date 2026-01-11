import {fillCircle, fillRect, fillText} from 'app/utils/draw';
import {pad} from 'app/utils/geometry';

const waveBarWidth = 40;

export function renderHUD(context: CanvasRenderingContext2D, state: GameState) {
    renderEssenceBar(context, state, {x: waveBarWidth + 10, y: 10, w: 500, h: 40});
    for (const element of state.hudUIElements) {
        element.render(context, state);
    }

    if (state.hoverTooltip) {
        state.hoverTooltip.render(context, state);
    }
}

export function renderEssenceBar(context: CanvasRenderingContext2D, state: GameState, bar: Rect) {
    const essence = state.nexus.essence;
    const gainedEssence = state.nexus.gainedEssence;
    const lostEssence = state.nexus.lostEssence;
    const previewEssenceChange = state.nexus.previewEssenceChange;
    let displayedEssence = essence - gainedEssence;
    //const essence = (99 + 99 * Math.sin(state.world.time / 1000)) | 0;
    const goal = state.nexus.essenceGoal || essence;//Math.max(essence, state.nexus.essenceGoal || essence);
    const p = Math.max(0, Math.min(1, displayedEssence / goal));
    let gradient: CanvasFill;

    // Bar background
    drawPill(context, bar, '#FFF');
    drawPill(context, pad(bar, -1), '#888');
    drawPill(context, pad(bar, -2), '#000');
    // Don't draw any of the fill effects if essence is not greater than 0.
    if (essence > 0) {
        // Draw gained/lost indicators underneath the main fill indicator.
        context.save();
            context.globalAlpha *= 0.6
            if (gainedEssence && gainedEssence >= lostEssence) {
                drawPillFill(context, pad(bar, -3), Math.min(1, (gainedEssence + displayedEssence) / goal), '#0F0');
                if (lostEssence) {
                    drawPillFill(context, pad(bar, -3), Math.min(1, (lostEssence + displayedEssence) / goal), '#F00');
                }
            } else if (lostEssence) {
                drawPillFill(context, pad(bar, -3), Math.min(1, (lostEssence + displayedEssence) / goal), '#F00');
                if (gainedEssence) {
                    drawPillFill(context, pad(bar, -3), Math.min(1, (gainedEssence + displayedEssence) / goal), '#0F0');
                }
            }
        context.restore();
        // Bar fill
        const gradientWidth = bar.w * Math.min(1, (displayedEssence + lostEssence) / goal);
        gradient = context.createLinearGradient(bar.x + gradientWidth, bar.y + bar.h, bar.x + gradientWidth + 8, bar.y);
        gradient.addColorStop(0, 'rgba(196, 0, 128, 1)');
        gradient.addColorStop(0.8 + p * 0.2 * Math.sin(state.time / 200), 'rgba(255, 196, 0, 1)');
        if (previewEssenceChange < 0) {
            const canAffordEssenceCost = displayedEssence + previewEssenceChange > 0;
            drawPillFill(context, pad(bar, -3), Math.min(1, (displayedEssence) / goal), canAffordEssenceCost ? '#F80' : '#F00');
            if (canAffordEssenceCost) {
                drawPillFill(context, pad(bar, -3), (displayedEssence + previewEssenceChange) / goal, gradient);
            }
        } else  if (previewEssenceChange > 0) {
            drawPillFill(context, pad(bar, -3), Math.min(1, (displayedEssence + previewEssenceChange) / goal), '#0F0');
            drawPillFill(context, pad(bar, -3), p, gradient);
        } else {
            drawPillFill(context, pad(bar, -3), p, gradient);
        }
    }
    // Bar overlay
    gradient = context.createLinearGradient(bar.x, bar.y + 3, bar.x, bar.y + bar.h - 3);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    gradient.addColorStop(0.1, 'rgba(255, 255, 255, 0.5)');
    gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
    drawPill(context, pad(bar, -2), gradient);
    const left = bar.x + bar.h / 2 + 4, right = bar.x + bar.w - bar.h / 2 - 4;
    gradient = context.createLinearGradient(left, bar.y, right, bar.y);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
    gradient.addColorStop(0.3, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.7, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    fillRect(context, {x: left, y: bar.y + 3, h: 1, w: right - left}, gradient);

    const circle: Circle = {x: bar.x + bar.h / 3, y: bar.y + bar.h / 3, r: bar.h / 5};
    gradient = context.createRadialGradient(circle.x, circle.y, 0, circle.x, circle.y, circle.r);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    circle.color = gradient;
    fillCircle(context, circle);

    let x = bar.x + bar.h / 2, y = bar.y + bar.h / 2 + 1;
    const textMetrics = fillText(context, {
        size: 20, color:'#FFF', textAlign: 'left',
        x, y, text: goal ? ((essence | 0) + '/' + (goal | 0)) : '' + essence,
        measure: true,
    });
    if (state.nexus.levelsGained && textMetrics) {
        x = bar.x + bar.w - bar.h / 2;
        fillText(context, {
            size: 20, color:'#FFF', textAlign: 'right',
            x, y, text: '+' + state.nexus.levelsGained + '!',
        });
    }
}

export function drawPill(context: CanvasRenderingContext2D, r: Rect, color: CanvasFill) {
    const radius = r.h / 2;
    if (radius <= 0 || !color) {
        return;
    }
    context.fillStyle = color;
    context.beginPath();
    context.arc(r.x + radius, r.y + radius, radius, Math.PI / 2, 3 * Math.PI / 2);
    context.lineTo(r.x + r.w - radius, r.y);
    context.arc(r.x + r.w - radius, r.y + radius, radius, 3 * Math.PI / 2, 5 * Math.PI / 2);
    context.lineTo(r.x + radius, r.y + r.h);
    context.fill();
}

export function drawPillFill(context: CanvasRenderingContext2D, r: Rect, p: number, color: CanvasFill) {
    const w = (r.w * p) | 0;
    if (w <= 0 || !color) {
        return;
    }
    const radius = r.h / 2;
    if (w < 2 * radius) {
        context.fillStyle = color;
        context.beginPath();
        context.arc(r.x + w / 2, r.y + radius, w / 2, 0, 2 * Math.PI);
        context.fill();
    } else {
        drawPill(context, {...r, w}, color);
    }
}
