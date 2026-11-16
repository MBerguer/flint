import { renderDriverPixelArt } from './driverPortraits';
import { renderNpcPixelArt } from './npcPortraits';

/**
 * Procedural 16-bit retro pixel art portraits and icons for characters, NPCs, and trophies.
 * Generates crisp, authentic pixel art onto 64x64 canvases with metallic bevel frames.
 */

export function createPixelCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.imageRendering = 'pixelated';
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function drawBevelFrame(ctx: CanvasRenderingContext2D, borderColor: string): void {
  // Deep cosmic navy background
  ctx.fillStyle = '#050814';
  ctx.fillRect(0, 0, 64, 64);

  // Background subtle grid
  ctx.fillStyle = '#0c1527';
  ctx.fillRect(4, 4, 56, 56);
  ctx.fillStyle = '#101d36';
  for (let y = 6; y < 58; y += 4) {
    ctx.fillRect(4, y, 56, 1);
  }

  // Outer dark bevel
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 62, 62);

  // Inner metallic highlight frame
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, 58, 58);
}

export function drawDriverPortrait(ctx: CanvasRenderingContext2D, driverId: string): void {
  drawBevelFrame(ctx, '#38bdf8');
  renderDriverPixelArt(ctx, driverId);
}

export function drawNpcPortrait(ctx: CanvasRenderingContext2D, npcId: 'braddock' | 'gordo' | 'eddie'): void {
  drawBevelFrame(ctx, '#eab308');
  renderNpcPixelArt(ctx, npcId);
}

export function drawTrophy(ctx: CanvasRenderingContext2D, place: 1 | 2 | 3): void {
  ctx.clearRect(0, 0, 48, 48);
  const color = place === 1 ? '#facc15' : place === 2 ? '#e2e8f0' : '#cd7f32';
  const shadow = place === 1 ? '#ca8a04' : place === 2 ? '#94a3b8' : '#78350f';

  // Cup bowl
  ctx.fillStyle = color;
  ctx.fillRect(14, 10, 20, 16);
  ctx.fillRect(18, 26, 12, 6);

  // Cup handles
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(12, 18, 6, Math.PI / 2, -Math.PI / 2, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(36, 18, 6, -Math.PI / 2, Math.PI / 2, false);
  ctx.stroke();

  // Stem & Base
  ctx.fillStyle = shadow;
  ctx.fillRect(22, 32, 4, 6);
  ctx.fillStyle = color;
  ctx.fillRect(16, 38, 16, 6);

  // Place numeral
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(place), 24, 22);
}

export function drawHubIcon(ctx: CanvasRenderingContext2D, icon: 'race' | 'shop' | 'bay2' | 'dealer' | 'fx'): void {
  ctx.clearRect(0, 0, 36, 36);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(2, 2, 32, 32);

  switch (icon) {
    case 'race':
      // Checkered race flag
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, 8, 10, 10);
      ctx.fillRect(18, 18, 10, 10);
      ctx.fillStyle = '#000000';
      ctx.fillRect(18, 8, 10, 10);
      ctx.fillRect(8, 18, 10, 10);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(6, 6, 2, 24); // pole
      break;
    case 'shop':
      // Gordo's wrench / gear
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(14, 6, 8, 24);
      ctx.fillRect(10, 8, 16, 6);
      ctx.clearRect(16, 6, 4, 4);
      break;
    case 'bay2':
      // Bay 2 spaceship rocket
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(18, 6); ctx.lineTo(24, 20); ctx.lineTo(12, 20); ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(14, 20, 8, 8);
      ctx.fillStyle = '#f59e0b'; // thruster flame
      ctx.fillRect(16, 28, 4, 4);
      break;
    case 'dealer':
      // Car silhouette
      ctx.fillStyle = '#eab308';
      ctx.fillRect(8, 16, 20, 8);
      ctx.fillRect(12, 10, 12, 6);
      ctx.fillStyle = '#000000'; // wheels
      ctx.fillRect(10, 24, 5, 4);
      ctx.fillRect(21, 24, 5, 4);
      break;
    case 'fx':
      // F/X audio speaker
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(8, 14, 6, 8);
      ctx.beginPath();
      ctx.moveTo(14, 14); ctx.lineTo(22, 8); ctx.lineTo(22, 28); ctx.lineTo(14, 22); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(25, 14, 2, 8);
      break;
  }

  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 34, 34);
}
