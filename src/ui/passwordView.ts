// src/ui/passwordView.ts - Authentic 12-character SNES virtual keypad password entry view

import { decodePassword } from '../sim/password';
import type { ChampionshipState } from '../sim/championship';

export function renderPasswordView(
  body: HTMLElement,
  champ: ChampionshipState,
  createBtn: (label: string, onClick: () => void, color?: string) => HTMLButtonElement,
  onRestored: () => void,
  onBack: () => void,
): void {
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'XXXX-XXXX-XXXX';
  input.maxLength = 14;
  input.style.cssText = 'background: #090e1a; border: 2px solid #3b82f6; color: #facc15; font-family: inherit; font-size: 12px; padding: 10px; text-align: center; text-transform: uppercase;';

  // Authentic 12-character SNES virtual keypad
  const grid = document.createElement('div');
  grid.style.cssText = 'display: grid; grid-template-columns: repeat(9, 1fr); gap: 4px;';
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') {
    const key = document.createElement('button');
    key.innerText = ch;
    key.style.cssText = 'background:#1e293b; border:1px solid #475569; color:#e2e8f0; font-family:inherit; font-size:8px; padding:6px 0; cursor:pointer;';
    key.onclick = () => {
      const clean = input.value.replace(/-/g, '');
      if (clean.length < 12) {
        const next = clean + ch;
        input.value = next.match(/.{1,4}/g)?.join('-') ?? next;
      }
    };
    grid.appendChild(key);
  }

  const utilRow = document.createElement('div');
  utilRow.style.cssText = 'display: flex; gap: 6px;';
  const clrBtn = createBtn('CLR', () => { input.value = ''; }, '#475569');
  clrBtn.style.flex = '1';
  const delBtn = createBtn('DEL', () => {
    const clean = input.value.replace(/-/g, '').slice(0, -1);
    input.value = clean.match(/.{1,4}/g)?.join('-') ?? clean;
  }, '#475569');
  delBtn.style.flex = '1';
  utilRow.append(clrBtn, delBtn);

  const feedback = document.createElement('div');
  feedback.style.cssText = 'color: #ef4444; font-size: 8px; min-height: 12px;';

  body.append(
    input,
    grid,
    utilRow,
    feedback,
    createBtn('RESTORE GAME', () => {
      const restored = decodePassword(input.value);
      if (restored) {
        Object.assign(champ, restored);
        onRestored();
      } else {
        feedback.innerText = 'INVALID PASSWORD CHECKSUM';
      }
    }, '#16a34a'),
    createBtn('BACK TO TITLE', onBack, '#475569'),
  );
}
