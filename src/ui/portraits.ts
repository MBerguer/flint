/**
 * Procedural 16-bit retro pixel art portraits and icons for characters, NPCs, and trophies.
 * Original procedural pixel graphics generated dynamically on canvas (100% original art).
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

export function drawDriverPortrait(ctx: CanvasRenderingContext2D, driverId: string): void {
  // Background gradient frame
  ctx.fillStyle = '#080d1a';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#14203d';
  ctx.fillRect(4, 4, 56, 56);

  // Bust base
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(32, 68, 24, Math.PI, 0);
  ctx.fill();

  switch (driverId) {
    case 'snake':
      // Snake Sanders: aviator shades, red headband, brown hair
      ctx.fillStyle = '#6b4322'; // hair
      ctx.fillRect(20, 16, 24, 18);
      ctx.fillRect(16, 22, 32, 20);
      ctx.fillStyle = '#e0a97a'; // skin
      ctx.fillRect(22, 24, 20, 22);
      ctx.fillStyle = '#dc2626'; // red headband
      ctx.fillRect(18, 22, 28, 4);
      ctx.fillStyle = '#111827'; // aviator sunglasses
      ctx.fillRect(22, 28, 9, 6);
      ctx.fillRect(33, 28, 9, 6);
      ctx.fillStyle = '#38bdf8'; // glasses reflection
      ctx.fillRect(23, 29, 3, 2);
      ctx.fillRect(34, 29, 3, 2);
      ctx.fillStyle = '#b45309'; // grin
      ctx.fillRect(28, 40, 8, 2);
      break;

    case 'tarquinn':
      // Tarquinn: blue skin, pointed ears, silver visor
      ctx.fillStyle = '#38bdf8'; // blue skin
      ctx.fillRect(22, 20, 20, 26);
      ctx.fillRect(16, 26, 6, 8); // elf ears
      ctx.fillRect(42, 26, 6, 8);
      ctx.fillStyle = '#1e293b'; // dark alien hair
      ctx.fillRect(20, 14, 24, 8);
      ctx.fillStyle = '#e2e8f0'; // silver visor
      ctx.fillRect(20, 28, 24, 5);
      ctx.fillStyle = '#06b6d4'; // visor glow
      ctx.fillRect(24, 29, 16, 3);
      break;

    case 'jake':
      // Jake Badlands: green cyber-armor, spiked mohawk, cybernetic eye
      ctx.fillStyle = '#d97706'; // orange mohawk
      ctx.fillRect(28, 10, 8, 16);
      ctx.fillStyle = '#d4a373'; // skin
      ctx.fillRect(22, 22, 20, 24);
      ctx.fillStyle = '#ef4444'; // glowing cyber eye
      ctx.fillRect(34, 28, 5, 5);
      ctx.fillStyle = '#1e293b'; // normal eye patch / dark
      ctx.fillRect(25, 29, 4, 3);
      ctx.fillStyle = '#10b981'; // green combat collar
      ctx.fillRect(18, 46, 28, 8);
      break;

    case 'katarina':
      // Katarina Lyons: feline features, gold hair, cat ears
      ctx.fillStyle = '#f59e0b'; // golden hair
      ctx.fillRect(18, 16, 28, 24);
      ctx.fillStyle = '#d97706'; // cat ears
      ctx.beginPath();
      ctx.moveTo(18, 18); ctx.lineTo(24, 8); ctx.lineTo(28, 18); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(36, 18); ctx.lineTo(40, 8); ctx.lineTo(46, 18); ctx.fill();
      ctx.fillStyle = '#fed7aa'; // feline face
      ctx.fillRect(24, 24, 16, 22);
      ctx.fillStyle = '#10b981'; // emerald cat eyes
      ctx.fillRect(26, 29, 4, 3);
      ctx.fillRect(34, 29, 4, 3);
      break;

    case 'ivanzypher':
      // Ivanzypher: insectoid chitin, 4 golden compound eyes
      ctx.fillStyle = '#475569'; // slate chitin
      ctx.fillRect(20, 16, 24, 30);
      ctx.fillStyle = '#facc15'; // 4 compound eyes
      ctx.fillRect(24, 24, 4, 4);
      ctx.fillRect(36, 24, 4, 4);
      ctx.fillRect(24, 30, 4, 4);
      ctx.fillRect(36, 30, 4, 4);
      ctx.fillStyle = '#94a3b8'; // antenna
      ctx.fillRect(22, 10, 2, 8);
      ctx.fillRect(40, 10, 2, 8);
      break;

    case 'cyberhawk':
      // Cyberhawk: chrome android skull, visor
      ctx.fillStyle = '#94a3b8'; // chrome skull
      ctx.fillRect(20, 18, 24, 26);
      ctx.fillStyle = '#0ea5e9'; // horizontal scanner eye
      ctx.fillRect(22, 28, 20, 4);
      ctx.fillStyle = '#64748b'; // metal jaw plate
      ctx.fillRect(24, 36, 16, 10);
      break;

    case 'olaf':
    default:
      // Olaf the Stout: horned viking helmet, blond beard
      ctx.fillStyle = '#e2e8f0'; // horned helmet
      ctx.fillRect(20, 16, 24, 12);
      ctx.fillStyle = '#f8fafc'; // horns
      ctx.fillRect(14, 12, 6, 8);
      ctx.fillRect(44, 12, 6, 8);
      ctx.fillStyle = '#fed7aa'; // face
      ctx.fillRect(24, 26, 16, 10);
      ctx.fillStyle = '#f59e0b'; // massive braided blond beard
      ctx.fillRect(20, 34, 24, 20);
      ctx.fillStyle = '#1e293b'; // eyes
      ctx.fillRect(26, 28, 3, 3);
      ctx.fillRect(35, 28, 3, 3);
      break;
  }

  // Border frame accent
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, 58, 58);
}

export function drawNpcPortrait(ctx: CanvasRenderingContext2D, npcId: 'braddock' | 'gordo' | 'eddie'): void {
  ctx.fillStyle = '#080d1a';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#14203d';
  ctx.fillRect(4, 4, 56, 56);

  if (npcId === 'braddock') {
    // Captain Braddock: military flat top, cyber eye patch, gruff jaw, cigar
    ctx.fillStyle = '#64748b'; // crew cut
    ctx.fillRect(22, 14, 20, 8);
    ctx.fillStyle = '#d4a373'; // weathered skin
    ctx.fillRect(22, 22, 20, 24);
    ctx.fillStyle = '#111827'; // eye patch
    ctx.fillRect(24, 26, 6, 6);
    ctx.fillStyle = '#38bdf8'; // cyber optic eye
    ctx.fillRect(34, 27, 4, 4);
    ctx.fillStyle = '#78350f'; // lit cigar
    ctx.fillRect(36, 40, 8, 3);
    ctx.fillStyle = '#f97316'; // glowing ember
    ctx.fillRect(44, 40, 2, 3);
    ctx.fillStyle = '#1e3a8a'; // military uniform
    ctx.fillRect(16, 46, 32, 14);
  } else if (npcId === 'gordo') {
    // Gordo the Saurion: reptilian green scale snout, yellow slit eyes
    ctx.fillStyle = '#059669'; // reptilian scales
    ctx.fillRect(20, 18, 24, 28);
    ctx.fillStyle = '#047857'; // ridges
    ctx.fillRect(28, 12, 8, 8);
    ctx.fillStyle = '#facc15'; // yellow slitted eyes
    ctx.fillRect(24, 26, 5, 5);
    ctx.fillRect(35, 26, 5, 5);
    ctx.fillStyle = '#000000'; // vertical slits
    ctx.fillRect(26, 26, 1, 5);
    ctx.fillRect(37, 26, 1, 5);
    ctx.fillStyle = '#d97706'; // mechanic grease bandana
    ctx.fillRect(18, 18, 28, 4);
  } else {
    // Fast Eddie: slick pompadour, flashy grin, checkered suit
    ctx.fillStyle = '#18181b'; // pompadour
    ctx.fillRect(20, 12, 24, 12);
    ctx.fillRect(18, 16, 28, 6);
    ctx.fillStyle = '#fed7aa'; // skin
    ctx.fillRect(22, 22, 20, 24);
    ctx.fillStyle = '#111827'; // cool eyes
    ctx.fillRect(26, 28, 4, 3);
    ctx.fillRect(34, 28, 4, 3);
    ctx.fillStyle = '#facc15'; // gold tooth smirk
    ctx.fillRect(28, 38, 8, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(31, 38, 2, 3);
    ctx.fillStyle = '#dc2626'; // loud red suit
    ctx.fillRect(16, 46, 32, 14);
  }

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, 58, 58);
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
  ctx.fillStyle = '#1e293b';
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

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 34, 34);
}
