import type { RaceResultEntry } from '../sim/race';
import { createPixelCanvas, drawTrophy } from './portraits';

/**
 * Task T015: the results overlay after the race: the top three with the trophy name, the points and the prize of
 * RESEARCH.md 1.4, plus the Continue button. The original announces the top three portraits with the trophy icons.
 */
export interface ResultsOverlay {
  /** Shows or hides the overlay; the caller feeds it the finishing results while the phase is 'finished'. */
  setVisible(visible: boolean): void;
  /** Refreshes the top three rows from the finishing results of the race. */
  draw(results: RaceResultEntry[]): void;
  /** Hides the overlay; bound to the Continue button. */
  hide(): void;
}

/** Task T015: trophy name per finishing place, RESEARCH.md 1.4; the array index is the zero-based finishing place minus one. */
const TROPHIES = ['Gemini Gold Trophy', 'Silver Atlas Trophy', 'Blue Ribbon'];

/** Task T015: only the top three finishers are announced on the results overlay. */
const TOP_PLACES = 3;

/** Creates the results overlay of task T015 and appends it to the DOM overlay layer. */
export function createResultsOverlay(parent: HTMLElement, onContinue?: () => void): ResultsOverlay {
  const container = document.createElement('div');
  container.id = 'results-overlay';
  container.style.display = 'none';
  container.style.position = 'fixed';
  container.style.inset = '0';
  container.style.alignItems = 'center';
  container.style.justifyContent = 'center';
  container.style.flexDirection = 'column';
  container.style.gap = '8px';
  container.style.pointerEvents = 'auto';

  const layer = document.createElement('div');
  layer.className = 'results-rows';

  const button = document.createElement('button');
  button.id = 'results-continue';
  button.type = 'button';
  button.textContent = 'Continue';

  const overlay: ResultsOverlay = {
    setVisible(visible: boolean): void {
      container.style.display = visible ? 'flex' : 'none';
    },
    draw(results: RaceResultEntry[]): void {
      layer.replaceChildren();
      for (const result of results.slice(0, TOP_PLACES)) {
        const row = document.createElement('div');
        row.className = 'results-row';
        row.dataset.place = String(result.place);
        const trophy = document.createElement('div');
        trophy.className = 'results-trophy';
        trophy.textContent = TROPHIES[result.place - 1] ?? '';
        const points = document.createElement('div');
        points.className = 'results-points';
        points.textContent = String(result.points);
        const prize = document.createElement('div');
        prize.className = 'results-prize';
        prize.textContent = `$${result.prize.toLocaleString('en-US')}`;
        const { canvas, ctx } = createPixelCanvas(48, 48);
        canvas.style.width = '32px';
        canvas.style.height = '32px';
        drawTrophy(ctx, (result.place as 1 | 2 | 3) || 1);
        row.append(canvas, trophy, points, prize);
        layer.appendChild(row);
      }
    },
    hide(): void {
      container.style.display = 'none';
    },
  };

  container.appendChild(layer);
  container.appendChild(button);
  parent.appendChild(container);

  button.addEventListener('click', () => {
    overlay.hide();
    onContinue?.();
  });

  return overlay;
}
