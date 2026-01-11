import {uiPadding} from 'app/gameConstants';

export class VerticleList implements UIContainer {
    objectType = <const>'uiContainer';
    x = 0;
    y = 0;
    w = this.children.reduce((max: number, child: UIElement) => Math.max(child.w + 2 * uiPadding, max), 200);
    h = this.children.reduce((sum: number, child: UIElement) => sum + child.h + uiPadding / 2, uiPadding * 1.5);
    constructor(public children: UIElement[]) {}
    update(state: GameState) {
        let y = uiPadding;
        for (let i = 0; i < this.children.length; i++) {
            this.children[i].w = this.w - 2 * uiPadding;
            this.children[i].x = uiPadding;
            this.children[i].y = y;
            y += this.children[i].h + uiPadding / 2;
        }
    }
    render(context: CanvasRenderingContext2D, state: GameState) {
        context.save();
            context.translate(this.x, this.y);
            const children = this.getChildren?.(state) ?? [];
            for (const child of children) {
                child.render(context, state);
            }
        context.restore();
    }
    getChildren(state: GameState) {
        return this.children;
    }
}
