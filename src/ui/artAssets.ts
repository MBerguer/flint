import type { ScreenName } from './screenTypes';
import { createPixelCanvas, drawDriverPortrait, drawNpcPortrait } from './portraits';

const SCREEN_BACKDROPS: Partial<Record<ScreenName, string>> = {
  title: '/assets/art/bg-title.jpg',
  players: '/assets/art/bg-title.jpg',
  difficulty: '/assets/art/bg-title.jpg',
  password: '/assets/art/bg-title.jpg',
  driverSelect: '/assets/art/bg-hub.jpg',
  hub: '/assets/art/bg-hub.jpg',
  dealer: '/assets/art/bg-dealer.jpg',
  shop: '/assets/art/bg-shop.jpg',
  bay2: '/assets/art/bg-bay2.jpg',
  travel: '/assets/art/bg-travel.jpg',
  promotion: '/assets/art/bg-bay2.jpg',
  seasonEnd: '/assets/art/bg-bay2.jpg',
  ending: '/assets/art/bg-travel.jpg',
};

const DRIVER_PORTRAIT_ART: Record<string, string> = {
  snake: '/assets/art/portrait-snake.jpg',
  tarquinn: '/assets/art/portrait-tarquinn.jpg',
  jake: '/assets/art/portrait-jake.jpg',
  katarina: '/assets/art/portrait-katarina.jpg',
  ivanzypher: '/assets/art/portrait-ivanzypher.jpg',
  cyberhawk: '/assets/art/portrait-cyberhawk.jpg',
  olaf: '/assets/art/portrait-olaf.jpg',
  rip: '/assets/art/portrait-rip.jpg',
};

const NPC_PORTRAIT_ART: Record<'eddie' | 'gordo' | 'braddock', string> = {
  eddie: '/assets/art/portrait-eddie.jpg',
  gordo: '/assets/art/portrait-gordo.jpg',
  braddock: '/assets/art/portrait-braddock.jpg',
};

/**
 * Applies the full-screen illustrated 16-bit scene backdrop with subtle CRT scanline vignette
 * to the `#flow-container` overlay for the active menu screen.
 */
export function applyScreenBackdrop(overlay: HTMLElement, screen: ScreenName): void {
  const url = SCREEN_BACKDROPS[screen];
  if (!url) {
    overlay.style.background = '#050811';
    return;
  }
  overlay.style.backgroundImage = `
    repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px),
    radial-gradient(ellipse at center, rgba(6,12,24,0.28) 0%, rgba(4,8,18,0.78) 100%),
    url('${url}')
  `;
  overlay.style.backgroundSize = 'auto, cover, cover';
  overlay.style.backgroundPosition = 'center, center, center';
  overlay.style.backgroundRepeat = 'repeat, no-repeat, no-repeat';
}

/**
 * Creates a framed portrait element using high-detail generated 16-bit art when available,
 * falling back cleanly to the procedural 64x64 pixel-art canvas.
 */
export function createDriverPortraitEl(driverId: string, sizePx: number): HTMLElement {
  const artUrl = DRIVER_PORTRAIT_ART[driverId];
  if (artUrl) {
    const img = document.createElement('img');
    img.src = artUrl;
    img.alt = driverId;
    img.style.cssText = `
      width: ${sizePx}px;
      height: ${sizePx}px;
      object-fit: cover;
      border: 3px solid #38bdf8;
      border-radius: 3px;
      box-shadow: 0 0 12px rgba(56, 189, 248, 0.45);
      image-rendering: auto;
      display: block;
    `;
    return img;
  }
  const { canvas, ctx } = createPixelCanvas(64, 64);
  canvas.style.width = `${sizePx}px`;
  canvas.style.height = `${sizePx}px`;
  canvas.style.border = '3px solid #38bdf8';
  canvas.style.borderRadius = '3px';
  drawDriverPortrait(ctx, driverId);
  return canvas;
}

/** Creates a framed NPC portrait element using generated 16-bit art with canvas fallback. */
export function createNpcPortraitEl(npc: 'eddie' | 'gordo' | 'braddock', sizePx: number): HTMLElement {
  const artUrl = NPC_PORTRAIT_ART[npc];
  if (artUrl) {
    const img = document.createElement('img');
    img.src = artUrl;
    img.alt = npc;
    img.style.cssText = `
      width: ${sizePx}px;
      height: ${sizePx}px;
      object-fit: cover;
      border: 3px solid #facc15;
      border-radius: 3px;
      box-shadow: 0 0 12px rgba(250, 204, 21, 0.45);
      display: block;
      flex-shrink: 0;
    `;
    return img;
  }
  const { canvas, ctx } = createPixelCanvas(64, 64);
  canvas.style.width = `${sizePx}px`;
  canvas.style.height = `${sizePx}px`;
  canvas.style.border = '3px solid #facc15';
  canvas.style.borderRadius = '3px';
  canvas.style.boxShadow = '0 0 10px rgba(250, 204, 21, 0.35)';
  drawNpcPortrait(ctx, npc);
  return canvas;
}
