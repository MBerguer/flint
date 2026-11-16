/**
 * Pixel-art portrait renderer for NPCs, Trophies, and Hub Icons.
 * Authentic 16-bit styling matching the 1993 SNES aesthetic.
 */

export function renderNpcPixelArt(ctx: CanvasRenderingContext2D, npcId: 'braddock' | 'gordo' | 'eddie'): void {
  ctx.save();
  if (npcId === 'braddock') {
    drawCaptainBraddock(ctx);
  } else if (npcId === 'gordo') {
    drawGordoTheSaurion(ctx);
  } else {
    drawFastEddie(ctx);
  }
  ctx.restore();
}

function drawFastEddie(ctx: CanvasRenderingContext2D): void {
  // Flashy crimson double-breasted suit
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(16, 46, 32, 14);
  ctx.fillStyle = '#0f172a'; // Black lapels
  ctx.fillRect(20, 46, 8, 14);
  ctx.fillRect(36, 46, 8, 14);
  ctx.fillStyle = '#eab308'; // Gold necktie
  ctx.fillRect(30, 48, 4, 12);

  // High slick pompadour with glossy sheen
  ctx.fillStyle = '#09090b';
  ctx.fillRect(18, 10, 28, 16);
  ctx.fillRect(16, 14, 32, 12);
  ctx.fillStyle = '#27272a';
  ctx.fillRect(20, 10, 24, 6);
  ctx.fillStyle = '#71717a'; // Gloss highlight
  ctx.fillRect(22, 11, 14, 2);

  // Tanned salesman face
  ctx.fillStyle = '#ea580c'; // shadow skin
  ctx.fillRect(20, 22, 24, 24);
  ctx.fillStyle = '#fed7aa'; // face tone
  ctx.fillRect(22, 24, 20, 20);
  ctx.fillStyle = '#ffedd5';
  ctx.fillRect(24, 32, 16, 8);

  // Sleek eyes & pencil mustache
  ctx.fillStyle = '#18181b';
  ctx.fillRect(24, 27, 6, 3);
  ctx.fillRect(34, 27, 6, 3);
  ctx.fillRect(28, 36, 8, 2); // Thin pencil mustache

  // Big confident grin with gold tooth shimmer
  ctx.fillStyle = '#451a03';
  ctx.fillRect(26, 39, 12, 4); // Smile cavity
  ctx.fillStyle = '#ffffff'; // White teeth
  ctx.fillRect(27, 39, 10, 2);
  ctx.fillStyle = '#eab308'; // Gold front tooth!
  ctx.fillRect(31, 39, 2, 2);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(31, 39, 1, 1);
}

function drawGordoTheSaurion(ctx: CanvasRenderingContext2D): void {
  // Greasy mechanic overalls & tool strap
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(16, 46, 32, 14);
  ctx.fillStyle = '#475569'; // Leather tool strap
  ctx.fillRect(22, 46, 6, 14);
  ctx.fillStyle = '#94a3b8'; // Wrench head sticking out of pocket
  ctx.fillRect(16, 44, 4, 6);

  // Scaly reptilian head & snout
  ctx.fillStyle = '#064e3b'; // Dark scales
  ctx.fillRect(18, 16, 28, 30);
  ctx.fillStyle = '#059669'; // Emerald scales
  ctx.fillRect(20, 18, 24, 26);
  ctx.fillStyle = '#10b981'; // Snout highlight
  ctx.fillRect(22, 26, 20, 16);
  ctx.fillStyle = '#34d399'; // Dorsal scale ridges
  ctx.fillRect(28, 12, 8, 8);

  // Orange mechanic bandana tied on forehead
  ctx.fillStyle = '#c2410c';
  ctx.fillRect(16, 18, 32, 6);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(18, 19, 28, 3);
  ctx.fillStyle = '#ea580c'; // Bandana knot
  ctx.fillRect(12, 21, 5, 6);

  // Yellow slitted reptilian eyes
  ctx.fillStyle = '#eab308';
  ctx.fillRect(24, 26, 6, 5);
  ctx.fillRect(34, 26, 6, 5);
  ctx.fillStyle = '#000000'; // Vertical cat/reptile pupil slit
  ctx.fillRect(26, 26, 2, 5);
  ctx.fillRect(36, 26, 2, 5);

  // Wide lizard mouth with tooth points
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(24, 38, 16, 3);
  ctx.fillStyle = '#ffffff'; // Sharp white teeth
  ctx.fillRect(26, 39, 2, 2);
  ctx.fillRect(32, 39, 2, 2);
  ctx.fillRect(36, 39, 2, 2);
}

function drawCaptainBraddock(ctx: CanvasRenderingContext2D): void {
  // Fleet Commander navy uniform & medals
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(12, 46, 40, 16);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(16, 46, 32, 14);
  ctx.fillStyle = '#eab308'; // Gold epaulettes & collar trim
  ctx.fillRect(14, 46, 6, 3);
  ctx.fillRect(44, 46, 6, 3);
  ctx.fillRect(28, 47, 8, 2);
  // Service medal ribbons
  ctx.fillStyle = '#ef4444'; ctx.fillRect(20, 52, 4, 3);
  ctx.fillStyle = '#38bdf8'; ctx.fillRect(25, 52, 4, 3);
  ctx.fillStyle = '#eab308'; ctx.fillRect(30, 52, 4, 3);

  // Grey crew cut military flattop
  ctx.fillStyle = '#334155';
  ctx.fillRect(18, 12, 28, 12);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(20, 13, 24, 8);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(22, 13, 20, 2);

  // Weathered, scarred commander face
  ctx.fillStyle = '#9a3412'; // shadow
  ctx.fillRect(20, 22, 24, 24);
  ctx.fillStyle = '#d4a373'; // mid tone
  ctx.fillRect(22, 24, 20, 20);
  ctx.fillStyle = '#e0a97a';
  ctx.fillRect(24, 34, 16, 8);

  // Right eye: black eye patch with diagonal strap
  ctx.fillStyle = '#09090b';
  ctx.fillRect(16, 24, 32, 2); // Strap
  ctx.fillRect(23, 27, 7, 7); // Eye patch

  // Left eye: piercing cybernetic blue optic
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(33, 27, 7, 7);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(34, 28, 5, 5);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(35, 29, 3, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(36, 30, 1, 1);

  // Gruff mouth clenched around lit cigar
  ctx.fillStyle = '#451a03';
  ctx.fillRect(26, 40, 10, 2); // Grim jaw
  ctx.fillStyle = '#78350f'; // Brown cigar body
  ctx.fillRect(34, 40, 9, 3);
  ctx.fillStyle = '#f97316'; // Glowing red-orange ash ember
  ctx.fillRect(43, 40, 3, 3);
  ctx.fillStyle = '#94a3b8'; // Smoke puff
  ctx.fillRect(45, 36, 3, 2);
  ctx.fillRect(47, 33, 2, 2);
}
