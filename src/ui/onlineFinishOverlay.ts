// src/ui/onlineFinishOverlay.ts - Semi-transparent Mario-Kart style finish overlay while waiting for other online players

import type { OnlineWaitStatus } from '../net/arenaRuntime';

export interface OnlineFinishOverlayHandle {
  update(status: OnlineWaitStatus | null): void;
}

export function createOnlineFinishOverlay(parent: HTMLElement): OnlineFinishOverlayHandle {
  const el = document.createElement('div');
  el.id = 'online-finish-wait-overlay';
  el.style.cssText = `
    display: none; position: fixed; inset: 0; pointer-events: none; z-index: 420;
    background: rgba(4, 10, 24, 0.38);
    align-items: center; justify-content: center; font-family: 'Press Start 2P', monospace;
  `;

  const card = document.createElement('div');
  card.style.cssText = `
    background: rgba(8, 15, 30, 0.80); backdrop-filter: blur(4px);
    border: 3px solid #38bdf8; border-radius: 8px;
    box-shadow: 0 0 28px rgba(14, 165, 233, 0.45);
    padding: 16px 20px; width: 460px; max-width: 92vw; text-align: center;
    color: #fff; display: flex; flex-direction: column; gap: 10px;
  `;

  const title = document.createElement('div');
  title.style.cssText = 'font-size: 13px; color: #facc15; text-shadow: 0 0 10px rgba(250,204,21,0.5);';
  const sub = document.createElement('div');
  sub.style.cssText = 'font-size: 8px; color: #38bdf8; line-height: 1.5;';
  const list = document.createElement('div');
  list.style.cssText = 'display: flex; flex-direction: column; gap: 5px; margin-top: 2px;';

  card.append(title, sub, list);
  el.appendChild(card);
  parent.appendChild(el);

  let lastKey = '';

  return {
    update(status: OnlineWaitStatus | null): void {
      if (!status || !status.waiting) {
        if (el.style.display !== 'none') el.style.display = 'none';
        lastKey = '';
        return;
      }
      el.style.display = 'flex';
      const key = `${status.localRank}|${status.finishedCount}|${status.totalHumans}|${status.remainingSec}|${status.standings.map((s) => `${s.carIndex}:${s.rank}:${s.lap}`).join(',')}`;
      if (key === lastKey) return;
      lastKey = key;

      title.textContent = `¡TERMINASTE EN ${status.localRank}° LUGAR!`;
      sub.textContent = `ESPERANDO A LOS DEMÁS JUGADORES (${status.finishedCount}/${status.totalHumans}) • CIERRE EN ${status.remainingSec}s`;
      list.innerHTML = '';
      for (const s of status.standings) {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;background:rgba(15,23,42,0.85);padding:6px 10px;border-radius:4px;font-size:8px;';
        const left = document.createElement('span');
        left.textContent = `P${s.carIndex + 1}  ${s.name}`;
        left.style.color = s.rank ? '#4ade80' : '#e2e8f0';
        const right = document.createElement('span');
        right.textContent = s.rank ? `✓ ${s.rank}° LUGAR` : `CORRIENDO (VUELTA ${s.lap}/4)`;
        right.style.color = s.rank ? '#facc15' : '#94a3b8';
        row.append(left, right);
        list.appendChild(row);
      }
    },
  };
}
