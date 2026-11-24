// src/ui/transitions.ts - 16-bit arcade screen wipe transitions & shared CSS animations

let stylesInjected = false;

/** Injects 16-bit arcade CSS keyframes once into document.head. */
export function ensureArcadeStyles(): void {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'flint-arcade-styles';
  style.textContent = `
    @keyframes rnr-shutter-in {
      0% { opacity: 0.15; transform: scale(0.97); filter: brightness(1.6) saturate(1.4); }
      100% { opacity: 1; transform: scale(1); filter: brightness(1) saturate(1); }
    }
    @keyframes rnr-pulse-gold {
      0%, 100% { box-shadow: 0 0 8px rgba(250, 204, 21, 0.45), inset 0 0 8px rgba(250, 204, 21, 0.2); }
      50% { box-shadow: 0 0 22px rgba(250, 204, 21, 0.95), inset 0 0 14px rgba(250, 204, 21, 0.45); }
    }
    @keyframes rnr-logo-flame {
      0%, 100% { text-shadow: 0 3px 0 #7f1d1d, 0 0 14px #f97316, 0 0 28px #dc2626; }
      50% { text-shadow: 0 3px 0 #7f1d1d, 0 0 22px #facc15, 0 0 40px #f97316; }
    }
    @keyframes rnr-flash-buy {
      0% { background: rgba(74, 222, 128, 0.45); }
      100% { background: #090e1a; }
    }
    @keyframes rnr-trophy-pop {
      0% { transform: scale(0.94) translateY(6px); opacity: 0.85; }
      70% { transform: scale(1.03) translateY(-1px); opacity: 1; }
      100% { transform: scale(1) translateY(0); opacity: 1; }
    }
    @keyframes rnr-credits-scroll {
      0% { transform: translateY(12%); }
      100% { transform: translateY(-95%); }
    }
    .rnr-screen-enter {
      animation: rnr-shutter-in 190ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .rnr-btn-pulse {
      animation: rnr-pulse-gold 1.6s ease-in-out infinite;
    }
    .rnr-logo-title {
      animation: rnr-logo-flame 2.2s ease-in-out infinite;
    }
    .rnr-trophy-row {
      animation: rnr-trophy-pop 360ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .rnr-credits-track {
      animation: rnr-credits-scroll 22s linear infinite;
    }
  `;
  document.head.appendChild(style);
}

/** Plays a crisp 16-bit arcade shutter flash on the active menu card without blocking input. */
export function applyScreenTransition(cardEl: HTMLElement): void {
  ensureArcadeStyles();
  cardEl.classList.remove('rnr-screen-enter');
  // Force reflow so rapid screen switches replay the wipe
  void cardEl.offsetWidth;
  cardEl.classList.add('rnr-screen-enter');
}
