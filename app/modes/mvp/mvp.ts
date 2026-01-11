import {fillText} from 'app/utils/draw';
import {canvas, tinyButtonSize, uiPadding} from 'app/gameConstants';
import {MinusIconButton, PlusIconButton, PlusPlusIconButton} from 'app/ui/iconButton';
import {TitlePanel, PanelPadding} from 'app/ui/panel';
import {TextButton} from 'app/ui/textButton';
import {VerticleList} from 'app/ui/verticleList';
import {computeValue} from 'app/utils/computed';


type MVPHeroClass = 'archer'|'mage'|'warrior';
interface MVPLevelingStat {
    baseValue: number
    pointValue: number
    maxValue?: number
    confirmedPoints: number
    unconfirmedPoints: number
}
interface MVPHeroStats {
    heroClass: MVPHeroClass
    level: number
    skillPoints: number
    attacksPerSecond: MVPLevelingStat
    weaponDamage: MVPLevelingStat
    criticalChance: MVPLevelingStat
    criticalDamage: MVPLevelingStat
    castsPerSecond: MVPLevelingStat
    magicDamage: MVPLevelingStat
    cooldownSpeed: MVPLevelingStat
}
interface MVPState {
    heroClass?: MVPHeroClass
    heroStats?: MVPHeroStats
}
interface SavedMVPData {
    heroClass?: MVPHeroClass
    heroStats?: MVPHeroStats
}

const heroClasses: MVPHeroClass[] = ['archer', 'mage', 'warrior'];

function getLevelGoal(level: number) {
    // 5, 10, 17 .... 1,003,802
    return Math.floor((5 + 5 * (level - 1)) * 1.0808 ** (level - 1));
}

function getMVPState(state: GameState) {
    return (state.mode as MVPMode).state;
}
function stat(baseValue: number, pointValue: number, maxValue?: number): MVPLevelingStat {
    return {
        baseValue,
        pointValue,
        maxValue,
        confirmedPoints: 0,
        unconfirmedPoints: 0,
    };
}
function getStatValue(levelingStat: MVPLevelingStat) {
    return Math.min(
        levelingStat.baseValue + levelingStat.pointValue * (levelingStat.confirmedPoints + levelingStat.unconfirmedPoints),
        levelingStat.maxValue ?? Infinity
    );
}
function canLevelStat(levelingStat: MVPLevelingStat) {
    if (!levelingStat.maxValue) {
        return true;
    }
    return getStatValue(levelingStat) < levelingStat.maxValue;
}

const buttonProps = {
    textProps: {size: 25},
    w: 100,
    h: 40,
}
// TODO: move these into a panel
function getClassButton(index: number, heroClass: MVPHeroClass): UIButton {
    return new TextButton({
        ...buttonProps,
        x: (canvas.width - buttonProps.w) / 2,
        y: canvas.height / 2 - buttonProps.h * heroClasses.length / 2 + (buttonProps.h + uiPadding) * index,
        text: heroClass,
        onClick: (state: GameState) => {
            const modeState = getMVPState(state);
            modeState.heroClass = heroClass;
            // TODO: Change this based on class.
            modeState.heroStats = {
                heroClass,
                level: 1,
                skillPoints: 5,
                attacksPerSecond: stat(1, 0.1, 10),
                weaponDamage: stat(1, 1),
                criticalChance: stat(0.06, 0.02, 1),
                criticalDamage: stat(0.5, 0.2),
                castsPerSecond: stat(0.1, 0.1, 10),
                magicDamage: stat(10, 2),
                cooldownSpeed: stat(1, 0.1),
            };
            if (heroClass === 'warrior') {
                modeState.heroStats.magicDamage = stat(5, 1);
                modeState.heroStats.weaponDamage = stat(3, 2);
            } else if (heroClass === 'mage') {
                modeState.heroStats.cooldownSpeed = stat(1, 0.2);
                modeState.heroStats.attacksPerSecond = stat(0.5, 0.1, 10);
                modeState.heroStats.castsPerSecond = stat(0.2, 0.2, 10);
                modeState.heroStats.magicDamage = stat(10, 3);
            } else if (heroClass === 'archer') {
                modeState.heroStats.weaponDamage = stat(2, 1.5);
                modeState.heroStats.criticalChance = stat(.15, 0.03, 2);
                modeState.heroStats.criticalDamage = stat(1.5, 0.2);
            }
            return true;
        },
    });
}
const chooseHeroClassButtons: UIButton[] = [];
for (let i  = 0; i < heroClasses.length; i++) {
    chooseHeroClassButtons.push(getClassButton(i, heroClasses[i]));
}

export class StatDisplay implements UIContainer {
    objectType = <const>'uiContainer';
    x = 0;
    y = 0;
    w = 220;
    h = 40;
    levelDownButton = new MinusIconButton({
        x: this.w - tinyButtonSize * 3.2,
        y: (this.h - tinyButtonSize) / 2,
        onPress: (state: GameState) => {
            const heroStats = getMVPState(state).heroStats;
            if (!heroStats) {
                return true;
            }
            const levelingStat = computeValue(state, heroStats, this.levelingStat, stat(0, 0));
            if (levelingStat.unconfirmedPoints > 0) {
                levelingStat.unconfirmedPoints--;
                heroStats.skillPoints++;
            }
            return true;
        },
        onHover: (state: GameState) => {
            // Show level up description on hover.
            /*const abilityType = ability.abilityType === 'passiveAbility' ? 'Passive Ability' : 'Active Ability'
            showSimpleTooltip(state, [{
                text: (ability.level === 0 ? 'Learn ' : 'Upgrade ') + abilityType, textAlign: 'center'},
                {text: ability.definition.name, textAlign: 'center'}
            ]);*/
            return true;
        },
    });
    levelUpButton = new PlusIconButton({
        x: this.w - tinyButtonSize * 2.1,
        y: (this.h - tinyButtonSize) / 2,
        onPress: (state: GameState) => {
            const heroStats = getMVPState(state).heroStats;
            if (heroStats) {
                const levelingStat = computeValue(state, heroStats, this.levelingStat, stat(0, 0));
                levelingStat.unconfirmedPoints++;
                heroStats.skillPoints--;
            }
            return true;
        },
        onHover: (state: GameState) => {
            // Show level up description on hover.
            /*const abilityType = ability.abilityType === 'passiveAbility' ? 'Passive Ability' : 'Active Ability'
            showSimpleTooltip(state, [{
                text: (ability.level === 0 ? 'Learn ' : 'Upgrade ') + abilityType, textAlign: 'center'},
                {text: ability.definition.name, textAlign: 'center'}
            ]);*/
            return true;
        },
    });
    levelUp10Button = new PlusPlusIconButton({
        x: this.w - tinyButtonSize,
        y: (this.h - tinyButtonSize) / 2,
        onPress: (state: GameState) => {
            const heroStats = getMVPState(state).heroStats;
            if (heroStats) {
                const levelingStat = computeValue(state, heroStats, this.levelingStat, stat(0, 0));
                // Increase the state up to 10 times.
                for (let i = 0; i < 10; i++) {
                    if (!canLevelStat(levelingStat)) {
                        break;
                    }
                    levelingStat.unconfirmedPoints++;
                    heroStats.skillPoints--;
                }
            }
            return true;
        },
        onHover: (state: GameState) => {
            // Show level up description on hover.
            /*const abilityType = ability.abilityType === 'passiveAbility' ? 'Passive Ability' : 'Active Ability'
            showSimpleTooltip(state, [{
                text: (ability.level === 0 ? 'Learn ' : 'Upgrade ') + abilityType, textAlign: 'center'},
                {text: ability.definition.name, textAlign: 'center'}
            ]);*/
            return true;
        },
    });
    constructor(public label: string, public value: Computed<GameState, string, MVPHeroStats>, public levelingStat?: Computed<GameState, MVPLevelingStat, MVPHeroStats>) {}
    render(context: CanvasRenderingContext2D, state: GameState) {
        const mvpState = getMVPState(state);
        if (!mvpState.heroStats) {
            return;
        }
        context.save();
            context.translate(this.x, this.y);
            fillText(context, {text: this.label, x: 2, y: 2, color: '#AAA', size: 16, textAlign: 'left', textBaseline: 'top'} )
            fillText(context, {text: computeValue(state, mvpState.heroStats, this.value, '-'),
                x: 2, y: this.h - 2, color: '#FFF', size: 16, textAlign: 'left', textBaseline: 'bottom'} )
            const children = this.getChildren?.(state) ?? [];
            for (const child of children) {
                child.render(context, state);
            }
        context.restore();
    }
    getChildren(state: GameState) {
        const children: UIElement[] = [];
        const heroStats = getMVPState(state).heroStats;
        if (heroStats && this.levelingStat) {
            const levelingStat = computeValue(state, heroStats, this.levelingStat, stat(0, 0));
            if (heroStats.skillPoints > 0 && canLevelStat(levelingStat)) {
                children.push(this.levelUpButton);
                if (heroStats.skillPoints >= 10) {
                    children.push(this.levelUp10Button);
                }
            }
            if (levelingStat.unconfirmedPoints > 0) {
                children.push(this.levelDownButton);
            }
        }
        return children;
    }
}

function getLevelingStats(heroStats?: MVPHeroStats): MVPLevelingStat[] {
    if (!heroStats) {
        return [];
    }
    const {
        attacksPerSecond,
        weaponDamage,
        criticalChance,
        criticalDamage,
        castsPerSecond,
        magicDamage,
        cooldownSpeed,
    } = heroStats;
    return [attacksPerSecond, weaponDamage, criticalChance, criticalDamage, castsPerSecond, magicDamage, cooldownSpeed];
}

function computeDPS(heroStats: MVPHeroStats): number {
    const {
        attacksPerSecond,
        weaponDamage,
        criticalChance,
        criticalDamage,
        castsPerSecond,
        magicDamage,
        cooldownSpeed,
    } = heroStats;
    const weaponCritMultiplier = (1 + getStatValue(criticalChance) * getStatValue(criticalDamage));
    const spellCritMultiplier = (1 + 0.1 * getStatValue(criticalDamage));
    return getStatValue(attacksPerSecond) * getStatValue(weaponDamage) * weaponCritMultiplier
        + getStatValue(castsPerSecond) * getStatValue(magicDamage) * getStatValue(cooldownSpeed) * spellCritMultiplier;
}

const statDisplays: StatDisplay[] = [
    new StatDisplay('Class', (state: GameState, heroStats: MVPHeroStats) => `${heroStats.heroClass}`),
    new StatDisplay('Level', (state: GameState, heroStats: MVPHeroStats) => `${heroStats.level}`),
    new StatDisplay('Stat Points', (state: GameState, heroStats: MVPHeroStats) => `${heroStats.skillPoints}`),
    new StatDisplay('DPS', (state: GameState, heroStats: MVPHeroStats) => computeDPS(heroStats).toFixed(2) + ' / ' + getLevelGoal(heroStats.level)),
    new StatDisplay('Weapon Damage', (state: GameState, heroStats: MVPHeroStats) => `${getStatValue(heroStats.weaponDamage)}`,
        (state: GameState, heroStats: MVPHeroStats) => heroStats.weaponDamage),
    new StatDisplay('Attacks per Second', (state: GameState, heroStats: MVPHeroStats) => getStatValue(heroStats.attacksPerSecond).toFixed(2),
        (state: GameState, heroStats: MVPHeroStats) => heroStats.attacksPerSecond),
    new StatDisplay('Critical Chance', (state: GameState, heroStats: MVPHeroStats) => (getStatValue(heroStats.criticalChance) * 100).toFixed(0) + '%',
        (state: GameState, heroStats: MVPHeroStats) => heroStats.criticalChance),
    new StatDisplay('Critical Damage', (state: GameState, heroStats: MVPHeroStats) => 'x' + (1 + getStatValue(heroStats.criticalDamage)).toFixed(2),
        (state: GameState, heroStats: MVPHeroStats) => heroStats.criticalDamage),
    new StatDisplay(
        'Magic Damage',
        (state: GameState, heroStats: MVPHeroStats) => getStatValue(heroStats.magicDamage).toFixed(0),
        (state: GameState, heroStats: MVPHeroStats) => heroStats.magicDamage
    ),
    new StatDisplay(
        'Casts per Second',
        (state: GameState, heroStats: MVPHeroStats) => getStatValue(heroStats.castsPerSecond).toFixed(2),
        (state: GameState, heroStats: MVPHeroStats) => heroStats.castsPerSecond
    ),
    new StatDisplay(
        'Cooldown Speed',
        (state: GameState, heroStats: MVPHeroStats) => (getStatValue(heroStats.cooldownSpeed) * 100).toFixed(0) + '%',
        (state: GameState, heroStats: MVPHeroStats) => heroStats.cooldownSpeed
    ),
]
const statsPanel = new TitlePanel({
    title: 'Character Stats',
    content: new PanelPadding(new VerticleList(statDisplays)),
});
const chooseClassPanel = new TitlePanel({
    title: 'Choose Class',
    content: new PanelPadding(new VerticleList(chooseHeroClassButtons)),
});

export class MVPMode implements Mode<SavedMVPData> {
    state: MVPState = {};
    savedData: SavedMVPData = this.saveData();
    getNewState(): MVPState {
        return {};
    }

    getElements(): UIElement[] {
        let elements: UIElement[] = [];
        if (!this.state.heroClass) {
            elements.push(chooseClassPanel);
        } else {
            elements.push(statsPanel);
        }
        return elements;
    }
    // Returns an array of all core stats associated with this build.
    // A core stat is any stat that can be used to increase the level of the build.
    getCoreStats() {
        if (!this.state.heroStats) {
            return [{
                label: 'DPS',
                value: 0,
                levelsGained: 0,
                goals: [getLevelGoal(1)],
            }];
        }
        const goals = [getLevelGoal(this.state.heroStats.level)];
        const value = computeDPS(this.state.heroStats);
        for (let i = 0; i < 100; i++) {
            if (goals[goals.length - 1] <= value) {
                goals.push(getLevelGoal(this.state.heroStats.level + goals.length));
            }
        }
        return [{
            label: 'DPS',
            value,
            goals,
        }];
    }
    // Increases the level of the build by one, called whenever a core state reaches the threshold for the next level.
    levelUp() {
        if (!this.state.heroStats) {
            throw new Error('Cannot level up without selecting a hero');
        }
        this.state.heroStats.level++;
        this.state.heroStats.skillPoints += 5;
    }
    canApplyChanges() {
        return !!this.state.heroStats && computeDPS(this.state.heroStats) > getLevelGoal(this.state.heroStats.level);
    }
    applyChanges(): void {
        if (!this.state.heroStats) {
            return;
        }
        for (const displayStat of getLevelingStats(this.state.heroStats)) {
            displayStat.confirmedPoints += displayStat.unconfirmedPoints;
            displayStat.unconfirmedPoints = 0;
        }
        for (let i = 0; i < 100; i++) {
            if (computeDPS(this.state.heroStats) < getLevelGoal(this.state.heroStats.level)) {
                break;
            }
            this.levelUp();
        }
    }
    canRevertChanges(): boolean {
        for (const displayStat of getLevelingStats(this.state.heroStats)) {
            if (displayStat.unconfirmedPoints > 0) {
                return true;
            }
        }
        return false;
    }
    revertChanges(): void {
        if (!this.state.heroStats) {
            return;
        }
        for (const displayStat of getLevelingStats(this.state.heroStats)) {
            this.state.heroStats.skillPoints += displayStat.unconfirmedPoints;
            displayStat.unconfirmedPoints = 0;
        }
    }
    loadData(savedData: SavedMVPData): void {
        this.state.heroClass = savedData.heroClass;
        if (savedData.heroStats) {
            this.state.heroStats = {...savedData.heroStats};
        }
    }
    saveData(): SavedMVPData {
        const savedData: SavedMVPData = {
            heroClass: this.state.heroClass,
        };
        if (this.state.heroStats) {
            savedData.heroStats = {...this.state.heroStats};
        }
        return savedData;
    }
}
