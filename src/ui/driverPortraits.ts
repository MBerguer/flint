/**
 * Pixel-art portrait renderer for the 7 playable drivers.
 * Uses 16-bit console palette shading, highlights, and authentic character silhouettes.
 */

export function renderDriverPixelArt(ctx: CanvasRenderingContext2D, driverId: string): void {
  // Save context state for pixel operations
  ctx.save();

  switch (driverId) {
    case 'snake':
      drawSnakeSanders(ctx);
      break;
    case 'tarquinn':
      drawTarquinn(ctx);
      break;
    case 'jake':
      drawJakeBadlands(ctx);
      break;
    case 'katarina':
      drawKatarinaLyons(ctx);
      break;
    case 'ivanzypher':
      drawIvanzypher(ctx);
      break;
    case 'cyberhawk':
      drawCyberhawk(ctx);
      break;
    case 'olaf':
    default:
      drawOlafTheStout(ctx);
      break;
  }

  ctx.restore();
}

function drawSnakeSanders(ctx: CanvasRenderingContext2D): void {
  // Shoulders & Leather jacket
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14, 48, 36, 14);
  ctx.fillStyle = '#dc2626'; // Red tee collar
  ctx.fillRect(26, 46, 12, 6);

  // Hair back / volume
  ctx.fillStyle = '#3a200a';
  ctx.fillRect(16, 14, 32, 28);
  ctx.fillStyle = '#5c3311';
  ctx.fillRect(14, 20, 8, 18);
  ctx.fillRect(42, 20, 8, 18);
  ctx.fillRect(18, 12, 28, 8);

  // Face base & jaw
  ctx.fillStyle = '#c68652'; // shadow skin
  ctx.fillRect(20, 22, 24, 24);
  ctx.fillStyle = '#e0a97a'; // highlight skin
  ctx.fillRect(22, 24, 20, 20);
  ctx.fillRect(24, 38, 16, 6);

  // Red headband
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(16, 20, 32, 6);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(18, 21, 28, 3);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(12, 24, 4, 8); // Headband knot tail

  // Feathered brown hair bangs over headband
  ctx.fillStyle = '#784419';
  ctx.fillRect(20, 14, 8, 8);
  ctx.fillRect(26, 13, 12, 9);
  ctx.fillRect(36, 14, 8, 8);
  ctx.fillStyle = '#a1622d';
  ctx.fillRect(24, 15, 6, 4);
  ctx.fillRect(32, 15, 6, 4);

  // Aviator sunglasses
  ctx.fillStyle = '#94a3b8'; // Silver wire frame
  ctx.fillRect(20, 27, 11, 8);
  ctx.fillRect(33, 27, 11, 8);
  ctx.fillRect(30, 29, 4, 2); // Bridge

  ctx.fillStyle = '#050814'; // Dark polarized lenses
  ctx.fillRect(21, 28, 9, 6);
  ctx.fillRect(34, 28, 9, 6);

  // Specular reflection glares
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(22, 29, 3, 2);
  ctx.fillRect(35, 29, 3, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(23, 29, 1, 1);
  ctx.fillRect(36, 29, 1, 1);

  // Nose & Smirk
  ctx.fillStyle = '#a86532';
  ctx.fillRect(30, 35, 4, 2); // Nose tip
  ctx.fillStyle = '#451a03';
  ctx.fillRect(26, 40, 12, 2); // Smirk line
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(32, 40, 4, 1); // White teeth flash
}

function drawTarquinn(ctx: CanvasRenderingContext2D): void {
  // Shoulders & cyber flight suit
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#312e81';
  ctx.fillRect(16, 46, 32, 14);
  ctx.fillStyle = '#06b6d4'; // Cyan glowing collar
  ctx.fillRect(26, 46, 12, 4);

  // Pointed alien elf ears
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(14, 22, 6, 12);
  ctx.fillRect(10, 20, 4, 6); // Point tip
  ctx.fillRect(44, 22, 6, 12);
  ctx.fillRect(50, 20, 4, 6);

  // Sleek black alien hair
  ctx.fillStyle = '#090d16';
  ctx.fillRect(18, 12, 28, 14);
  ctx.fillRect(16, 18, 6, 14);
  ctx.fillRect(42, 18, 6, 14);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(22, 13, 20, 4);

  // Cerulean blue skin
  ctx.fillStyle = '#0284c7'; // shadow
  ctx.fillRect(20, 22, 24, 24);
  ctx.fillStyle = '#38bdf8'; // highlight
  ctx.fillRect(22, 24, 20, 20);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(24, 38, 16, 4); // Jaw highlight

  // Silver wrap-around cyber visor
  ctx.fillStyle = '#475569';
  ctx.fillRect(18, 27, 28, 7);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(19, 28, 26, 5);

  // Glowing cyan optic scanline
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(21, 29, 22, 3);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(24, 30, 16, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(28, 30, 4, 1);

  // Sleek chin & lips
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(30, 36, 4, 2);
  ctx.fillRect(28, 41, 8, 2);
}

function drawJakeBadlands(ctx: CanvasRenderingContext2D): void {
  // Shoulders & militarized armor
  ctx.fillStyle = '#14532d';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#166534';
  ctx.fillRect(16, 48, 32, 12);
  ctx.fillStyle = '#e2e8f0'; // Chrome armor bolts
  ctx.fillRect(14, 48, 2, 2);
  ctx.fillRect(48, 48, 2, 2);

  // Orange mohawk spikes
  ctx.fillStyle = '#b45309';
  ctx.fillRect(26, 6, 12, 20);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(28, 8, 8, 16);
  ctx.fillStyle = '#fde047'; // Spiked tips
  ctx.fillRect(30, 5, 4, 4);
  ctx.fillRect(27, 7, 3, 3);
  ctx.fillRect(34, 7, 3, 3);

  // Weathered face
  ctx.fillStyle = '#9a3412'; // dark tan shadow
  ctx.fillRect(20, 22, 24, 24);
  ctx.fillStyle = '#ea580c'; // mid tone
  ctx.fillRect(22, 24, 20, 20);
  ctx.fillStyle = '#fdba74'; // cheek highlight
  ctx.fillRect(23, 30, 6, 8);

  // Organic right eye with dark brow
  ctx.fillStyle = '#431407'; // Heavy brow
  ctx.fillRect(23, 26, 7, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(24, 29, 5, 3);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(26, 29, 3, 3);

  // Bionic left cyber eye
  ctx.fillStyle = '#1f2937'; // Metal ocular socket
  ctx.fillRect(33, 27, 8, 7);
  ctx.fillStyle = '#ef4444'; // Glowing red sensor
  ctx.fillRect(34, 28, 6, 5);
  ctx.fillStyle = '#fee2e2'; // Pupil glint
  ctx.fillRect(36, 29, 2, 2);

  // Scar & gruff mouth
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(36, 34, 2, 8); // Facial scar across cheek
  ctx.fillRect(27, 41, 10, 2); // Set jaw
}

function drawKatarinaLyons(ctx: CanvasRenderingContext2D): void {
  // Shoulders & violet bodysuit
  ctx.fillStyle = '#581c87';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#7c3aed';
  ctx.fillRect(16, 48, 32, 12);
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(28, 46, 8, 6);

  // Pointed cat ears
  ctx.fillStyle = '#b45309'; // Outer ear fur
  ctx.beginPath();
  ctx.moveTo(16, 20); ctx.lineTo(24, 8); ctx.lineTo(28, 20); ctx.fill();
  ctx.moveTo(36, 20); ctx.lineTo(40, 8); ctx.lineTo(48, 20); ctx.fill();
  ctx.fillStyle = '#f472b6'; // Pink inner ear tufts
  ctx.fillRect(20, 12, 4, 6);
  ctx.fillRect(40, 12, 4, 6);

  // Golden mane / hair volume
  ctx.fillStyle = '#d97706';
  ctx.fillRect(16, 18, 32, 26);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(14, 22, 6, 22);
  ctx.fillRect(44, 22, 6, 22);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(22, 18, 20, 6);

  // Feline peach complexion
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(22, 24, 20, 20);
  ctx.fillStyle = '#ffedd5';
  ctx.fillRect(24, 30, 16, 12);

  // Emerald green feline eyes
  ctx.fillStyle = '#065f46';
  ctx.fillRect(24, 28, 6, 4);
  ctx.fillRect(34, 28, 6, 4);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(25, 29, 4, 3);
  ctx.fillRect(35, 29, 4, 3);
  ctx.fillStyle = '#000000'; // Slit pupils
  ctx.fillRect(27, 29, 1, 3);
  ctx.fillRect(37, 29, 1, 3);

  // Cute feline nose & whiskers
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(30, 34, 4, 2);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(18, 36, 4, 1); // Whisker left
  ctx.fillRect(42, 36, 4, 1); // Whisker right
  ctx.fillRect(29, 38, 6, 2);
}

function drawIvanzypher(ctx: CanvasRenderingContext2D): void {
  // Shoulders & carapace collar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#334155';
  ctx.fillRect(16, 46, 32, 14);

  // Antennas
  ctx.fillStyle = '#64748b';
  ctx.fillRect(22, 6, 2, 14);
  ctx.fillRect(40, 6, 2, 14);
  ctx.fillStyle = '#facc15'; // Glowing sensory bulb tips
  ctx.fillRect(21, 5, 4, 3);
  ctx.fillRect(39, 5, 4, 3);

  // Chitin head carapace
  ctx.fillStyle = '#1e293b'; // Shadow chitin
  ctx.fillRect(18, 16, 28, 30);
  ctx.fillStyle = '#475569'; // Mid tone chitin
  ctx.fillRect(20, 18, 24, 26);
  ctx.fillStyle = '#94a3b8'; // Specular carapace plates
  ctx.fillRect(24, 18, 16, 4);
  ctx.fillRect(22, 28, 20, 2);

  // Four golden compound eyes (2 upper, 2 lower)
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(23, 23, 6, 5);
  ctx.fillRect(35, 23, 6, 5);
  ctx.fillRect(23, 30, 6, 5);
  ctx.fillRect(35, 30, 6, 5);

  ctx.fillStyle = '#fde047'; // Faceted glow
  ctx.fillRect(24, 24, 4, 3);
  ctx.fillRect(36, 24, 4, 3);
  ctx.fillRect(24, 31, 4, 3);
  ctx.fillRect(36, 31, 4, 3);

  // Segmented mandible plates
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(26, 38, 12, 4);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(25, 40, 4, 5);
  ctx.fillRect(35, 40, 4, 5);
}

function drawCyberhawk(ctx: CanvasRenderingContext2D): void {
  // Shoulders & titanium chassis
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#334155';
  ctx.fillRect(16, 48, 32, 12);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(28, 48, 8, 4);

  // Chrome android cranium
  ctx.fillStyle = '#334155';
  ctx.fillRect(18, 14, 28, 30);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(20, 16, 24, 26);
  ctx.fillStyle = '#cbd5e1'; // Chrome specular shine
  ctx.fillRect(22, 16, 20, 6);
  ctx.fillRect(22, 24, 8, 2);

  // Visor slot & glowing optic scanner
  ctx.fillStyle = '#090d16';
  ctx.fillRect(18, 26, 28, 7);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(20, 27, 24, 5);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(24, 28, 16, 3);
  ctx.fillStyle = '#ffffff'; // Scanner eye glint
  ctx.fillRect(30, 29, 4, 1);

  // Metal hydraulic jaw
  ctx.fillStyle = '#475569';
  ctx.fillRect(22, 36, 20, 9);
  ctx.fillStyle = '#1e293b'; // Speaker vent teeth
  for (let i = 24; i < 40; i += 3) {
    ctx.fillRect(i, 39, 2, 4);
  }
}

function drawOlafTheStout(ctx: CanvasRenderingContext2D): void {
  // Shoulders & fur armor vest
  ctx.fillStyle = '#78350f';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(16, 48, 32, 12);
  ctx.fillStyle = '#d97706'; // Bronze shield buckle
  ctx.fillRect(29, 48, 6, 6);

  // Viking steel horned helmet
  ctx.fillStyle = '#475569';
  ctx.fillRect(18, 14, 28, 14);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(20, 16, 24, 10);
  ctx.fillStyle = '#e2e8f0'; // Helmet brow rim with rivets
  ctx.fillRect(16, 22, 32, 4);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(20, 23, 2, 2);
  ctx.fillRect(26, 23, 2, 2);
  ctx.fillRect(36, 23, 2, 2);
  ctx.fillRect(42, 23, 2, 2);

  // Curved bull horns
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(12, 10, 6, 12);
  ctx.fillRect(10, 8, 4, 6);
  ctx.fillRect(46, 10, 6, 12);
  ctx.fillRect(50, 8, 4, 6);
  ctx.fillStyle = '#1e293b'; // Horn tips
  ctx.fillRect(10, 6, 3, 3);
  ctx.fillRect(51, 6, 3, 3);

  // Weathered face
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(22, 26, 20, 12);
  ctx.fillStyle = '#f87171'; // Red bulbous nose
  ctx.fillRect(29, 29, 6, 4);

  // Squinting eyes & bushy brows
  ctx.fillStyle = '#d97706'; // Brows
  ctx.fillRect(24, 25, 6, 2);
  ctx.fillRect(34, 25, 6, 2);
  ctx.fillStyle = '#1e293b'; // Eyes
  ctx.fillRect(26, 27, 3, 2);
  ctx.fillRect(35, 27, 3, 2);

  // Massive blonde braided beard
  ctx.fillStyle = '#b45309'; // Shadow beard
  ctx.fillRect(18, 33, 28, 20);
  ctx.fillStyle = '#f59e0b'; // Mid blonde
  ctx.fillRect(20, 35, 24, 18);
  ctx.fillStyle = '#fde68a'; // Braid highlights
  ctx.fillRect(24, 37, 4, 14);
  ctx.fillRect(36, 37, 4, 14);
}
