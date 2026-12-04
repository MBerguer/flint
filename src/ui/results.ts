import type { RaceResultEntry } from '../sim/race';
import { createPixelCanvas, drawTrophy } from './portraits';
import { createDriverPortraitEl } from './artAssets';
import { ensureArcadeStyles } from './transitions';

/**
 * Post-race Podium & Trophy Ceremony (RESEARCH.md 1.4 & 7.4):
 * Displays the top three finishers with portraits, trophy icons, points, prize money, and Larry's callout.
 */
export interface ResultsMeta {
  playerDriverId: string;
  playerName: string;
  bossName: string;
  planetLabel: string;
  killBonus?: number;
}

export interface ResultsOverlay {
  setVisible(visible: boolean): void;
  draw(results: RaceResultEntry[], meta?: ResultsMeta): void;
  revealPlace(place: number, calloutText?: string): void;
  hide(): void;
}

const TROPHIES = ['Gemini Gold Trophy', 'Silver Atlas Trophy', 'Blue Ribbon'];
const LARRY_CALLOUTS = [
  'SCORES A FIRST PLACE KNOCK-OUT!',
  'FINISHES SECOND!',
  'TAKES A WEAK THIRD!',
  'YOU NEED MORE PRACTICE!',
];
const TOP_PLACES = 3;

export function createResultsOverlay(
  parent: HTMLElement,
  onContinue?: () => void,
  onReplay?: () => void,
): ResultsOverlay {
  ensureArcadeStyles();

  const container = document.createElement('div');
  container.id = 'results-overlay';
  container.style.cssText = `
    display: none;
    position: fixed;
    inset: 0;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 12px;
    background: rgba(3, 7, 18, 0.86);
    backdrop-filter: blur(4px);
    z-index: 600;
    pointer-events: auto;
    font-family: 'Press Start 2P', monospace;
    color: #fff;
    padding: 16px;
    box-sizing: border-box;
  `;

  const panel = document.createElement('div');
  panel.className = 'rnr-screen-enter';
  panel.style.cssText = `
    background: rgba(8, 15, 30, 0.94);
    border: 4px outset #facc15;
    border-radius: 6px;
    box-shadow: 0 0 40px rgba(0, 0, 0, 0.95), inset 0 0 20px rgba(250, 204, 21, 0.15);
    padding: 20px;
    width: 600px;
    max-width: 95vw;
    max-height: 90dvh;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    touch-action: pan-y;
    display: flex;
    flex-direction: column;
    gap: 12px;
    text-align: center;
    box-sizing: border-box;
  `;

  const header = document.createElement('div');
  header.style.cssText = 'font-size: 14px; color: #facc15; text-shadow: 0 0 10px rgba(250,204,21,0.7);';
  header.textContent = 'RACE RESULTS — PODIUM';

  const callout = document.createElement('div');
  callout.style.cssText = 'font-size: 9px; color: #38bdf8; min-height: 14px;';

  const layer = document.createElement('div');
  layer.className = 'results-rows';
  layer.style.cssText = 'display: flex; flex-direction: column; gap: 8px; width: 100%;';

  const bonusLine = document.createElement('div');
  bonusLine.style.cssText = 'font-size: 8px; color: #4ade80; min-height: 12px;';

  const button = document.createElement('button');
  button.id = 'results-continue';
  button.type = 'button';
  button.textContent = 'Continue';
  button.className = 'rnr-btn-pulse';
  button.style.cssText = `
    background: #16a34a;
    border: 3px outset #86efac;
    border-radius: 4px;
    color: #fff;
    font-family: inherit;
    font-size: 11px;
    padding: 12px 18px;
    cursor: pointer;
    text-transform: uppercase;
    letter-spacing: 1px;
    margin-top: 4px;
  `;

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;';
  if (onReplay) {
    const replayBtn = document.createElement('button');
    replayBtn.id = 'results-replay';
    replayBtn.type = 'button';
    replayBtn.textContent = 'WATCH REPLAY';
    replayBtn.style.cssText = 'background:#1e293b;border:3px outset #38bdf8;border-radius:4px;color:#38bdf8;font-family:inherit;font-size:10px;padding:10px 14px;cursor:pointer;';
    replayBtn.onclick = () => onReplay();
    btnRow.appendChild(replayBtn);
  }
  btnRow.appendChild(button);
  panel.append(header, callout, layer, bonusLine, btnRow);
  container.appendChild(panel);
  parent.appendChild(container);

  const rowByPlace = new Map<number, HTMLDivElement>();
  const stagedReveal = typeof navigator === 'undefined' || !navigator.webdriver;

  const overlay: ResultsOverlay = {
    setVisible(visible: boolean): void {
      container.style.display = visible ? 'flex' : 'none';
    },
    revealPlace(place: number, calloutText?: string): void {
      const row = rowByPlace.get(place);
      if (row) {
        row.style.opacity = '1';
        row.style.transform = 'translateY(0) scale(1)';
        row.style.boxShadow =
          place === 1 ? '0 0 22px rgba(250,204,21,0.65)' : place === 2 ? '0 0 16px rgba(203,213,225,0.45)' : '0 0 14px rgba(56,189,248,0.45)';
      }
      if (calloutText) callout.textContent = `LARRY: "${calloutText.toUpperCase()}"`;
    },
    draw(results: RaceResultEntry[], meta?: ResultsMeta): void {
      layer.replaceChildren();
      rowByPlace.clear();
      const playerEntry = results.find((r) => r.carIndex === 0);
      const playerPlace = playerEntry?.place ?? 4;
      const pName = (meta?.playerName ?? 'PLAYER').toUpperCase();
      header.textContent = meta ? `${meta.planetLabel} — PODIUM` : 'RACE RESULTS — PODIUM';
      callout.textContent = stagedReveal
        ? 'LARRY: "AND HERE ARE YOUR FINISHERS..."'
        : `LARRY: "${pName} ${LARRY_CALLOUTS[Math.min(3, playerPlace - 1)]}"`;
      bonusLine.textContent = meta?.killBonus ? `COMBAT KILL BONUS: +$${meta.killBonus.toLocaleString('en-US')}` : '';

      const names = [meta?.playerName ?? 'Player 1', 'Rip', 'Shred', meta?.bossName ?? 'Local Boss'];
      const portraits = [meta?.playerDriverId ?? 'snake', 'rip', 'rip', 'olaf'];

      for (const result of results.slice(0, TOP_PLACES)) {
        const row = document.createElement('div');
        row.className = 'results-row rnr-trophy-row';
        row.dataset.place = String(result.place);
        row.style.cssText = `
          display: grid;
          grid-template-columns: 44px 36px 1fr auto auto;
          align-items: center;
          gap: 10px;
          background: ${result.carIndex === 0 ? 'rgba(30, 58, 138, 0.65)' : '#0f172a'};
          border: 2px solid ${result.place === 1 ? '#facc15' : result.place === 2 ? '#cbd5e1' : '#38bdf8'};
          border-radius: 4px;
          padding: 8px 10px;
          font-size: 9px;
          text-align: left;
          opacity: ${stagedReveal ? '0' : '1'};
          transform: ${stagedReveal ? 'translateY(14px) scale(0.95)' : 'none'};
          transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.15), box-shadow 0.35s ease;
        `;
        rowByPlace.set(result.place, row);

        const portrait = createDriverPortraitEl(portraits[result.carIndex] ?? 'rip', 40);
        const { canvas, ctx } = createPixelCanvas(48, 48);
        canvas.style.width = '32px';
        canvas.style.height = '32px';
        drawTrophy(ctx, (result.place as 1 | 2 | 3) || 1);

        const midCol = document.createElement('div');
        midCol.style.cssText = 'display: flex; flex-direction: column; gap: 3px;';
        const driverLabel = document.createElement('div');
        driverLabel.style.cssText = `font-size: 9px; color: ${result.carIndex === 0 ? '#facc15' : '#f8fafc'};`;
        driverLabel.textContent = `${result.place}. ${(names[result.carIndex] ?? `CAR ${result.carIndex + 1}`).toUpperCase()}`;
        const trophy = document.createElement('div');
        trophy.className = 'results-trophy';
        trophy.style.cssText = 'font-size: 7px; color: #94a3b8;';
        trophy.textContent = TROPHIES[result.place - 1] ?? '';
        midCol.append(driverLabel, trophy);

        const points = document.createElement('div');
        points.className = 'results-points';
        points.style.cssText = 'color: #38bdf8; font-size: 9px;';
        points.textContent = String(result.points);

        const prize = document.createElement('div');
        prize.className = 'results-prize';
        prize.style.cssText = 'color: #4ade80; font-size: 9px;';
        prize.textContent = `$${result.prize.toLocaleString('en-US')}`;

        row.append(portrait, canvas, midCol, points, prize);
        layer.appendChild(row);
      }
    },
    hide(): void {
      container.style.display = 'none';
    },
  };

  button.addEventListener('click', () => {
    overlay.hide();
    onContinue?.();
  });

  return overlay;
}
