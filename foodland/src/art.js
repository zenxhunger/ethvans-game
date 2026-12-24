// Hand-drawn comic book renderer inspired directly by the original sketchbook!
// Invariants from PRODUCT.md:
// - Healthy veggies & fruits ALWAYS wear sunglasses.
// - Carrot King ALWAYS wears a golden crown (and sunglasses).
// - Soda Can Junk King ALWAYS wears a golden crown and curly mustache.
// - NO carrot mech or soda mech anywhere.

export const INK = '#1b1f2a';

export function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Cool comic sunglasses worn by every Healthy character
export function drawSunglasses(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;

  // Left lens
  drawRoundedRect(ctx, -16, -6, 13, 10, 3);
  ctx.fill();
  // Right lens
  drawRoundedRect(ctx, 3, -6, 13, 10, 3);
  ctx.fill();
  // Bridge
  ctx.beginPath();
  ctx.moveTo(-3, -3);
  ctx.lineTo(3, -3);
  ctx.stroke();

  // White comic shine streaks
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-13, -3);
  ctx.lineTo(-9, 1);
  ctx.moveTo(6, -3);
  ctx.lineTo(10, 1);
  ctx.stroke();
  ctx.restore();
}

// Golden jagged crown for both Carrot King and Soda Can Junk King
export function drawCrown(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffd84d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, 6);
  ctx.lineTo(-20, -10);
  ctx.lineTo(-9, -1);
  ctx.lineTo(0, -14);
  ctx.lineTo(9, -1);
  ctx.lineTo(20, -10);
  ctx.lineTo(18, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gems on crown
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(-10, 1, 2, 0, Math.PI * 2);
  ctx.arc(10, 1, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Carrot character (Agent Carrot, Carrot Trooper, or Carrot King with crown!)
export function drawCarrot(ctx, x, y, opts = {}) {
  const {
    scale = 1,
    isKing = false,
    walk = 0,
    facing = 1,
    hasSword = false,
    hasPistol = false,
    shielding = false,
    expression = 'cool',
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 34, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Royal cape for Carrot King
  if (isKing) {
    ctx.fillStyle = '#16a34a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, -8);
    ctx.quadraticCurveTo(-30, 12, -24, 30);
    ctx.lineTo(24, 30);
    ctx.quadraticCurveTo(30, 12, 16, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Stick legs with walk cycle
  const swing = Math.sin(walk * 10) * 6;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, 22);
  ctx.lineTo(-8 - swing * 0.5, 34);
  ctx.moveTo(5, 22);
  ctx.lineTo(8 + swing * 0.5, 34);
  ctx.stroke();

  // Spiky green carrot leaves
  ctx.fillStyle = '#22c55e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-10, -24);
  ctx.lineTo(-16, -42);
  ctx.lineTo(-5, -31);
  ctx.lineTo(0, -45);
  ctx.lineTo(6, -31);
  ctx.lineTo(16, -41);
  ctx.lineTo(10, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tapered orange carrot body
  ctx.fillStyle = '#ff7b29';
  ctx.beginPath();
  ctx.moveTo(-18, -24);
  ctx.quadraticCurveTo(0, -29, 18, -24);
  ctx.lineTo(8, 22);
  ctx.quadraticCurveTo(0, 29, -8, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Carrot ridges
  ctx.strokeStyle = '#c2410c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.lineTo(-2, 4);
  ctx.moveTo(3, 12);
  ctx.lineTo(9, 12);
  ctx.stroke();

  // Crown on top for Carrot King (ALWAYS!)
  if (isKing) {
    drawCrown(ctx, 0, -44, 1.05);
  }

  // Sunglasses (ALWAYS!)
  drawSunglasses(ctx, facing * 2, -10, 0.92);

  // Grin / expression
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#ffffff';
  if (expression === 'shout') {
    ctx.beginPath();
    ctx.ellipse(facing * 2, 4, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-7 + facing * 2, 2);
    ctx.quadraticCurveTo(facing * 2, 10, 8 + facing * 2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Arms
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.lineTo(-24, 8 - swing * 0.4);
  ctx.moveTo(14, -2);
  ctx.lineTo(24, 6 + swing * 0.4);
  ctx.stroke();

  // Carrot Sword
  if (hasSword) {
    ctx.save();
    ctx.translate(facing * 23, 2);
    ctx.rotate(facing * 0.35);
    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(3, 0);
    ctx.lineTo(0, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hilt
    ctx.fillStyle = '#22c55e';
    drawRoundedRect(ctx, -7, 0, 14, 5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Spinach Pistol
  if (hasPistol) {
    ctx.save();
    ctx.translate(facing * 22, 6);
    ctx.scale(facing, 1);
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -2, -6, 18, 8, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, -2, 0, 6, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Egg Shield
  if (shielding) {
    ctx.save();
    ctx.translate(facing * 26, 0);
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sunny yolk emblem
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// Apple Guard (with sunglasses and Spinach Pistol!)
export function drawApple(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, facing = 1, expression = 'cool', hasPistol = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 30, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(walk * 10) * 5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 18);
  ctx.lineTo(-8 - swing * 0.5, 30);
  ctx.moveTo(6, 18);
  ctx.lineTo(8 + swing * 0.5, 30);
  ctx.stroke();

  // Stem & leaf
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.quadraticCurveTo(2, -28, 6, -30);
  ctx.stroke();

  ctx.fillStyle = '#22c55e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(10, -25, 8, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Apple body
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shine
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-9, -8, 4, 7, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Sunglasses (ALWAYS!)
  drawSunglasses(ctx, facing * 2, -4, 0.95);

  // Mouth
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  if (expression === 'shock') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(facing * 2, 10, 7, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'happy') {
    ctx.beginPath();
    ctx.arc(facing * 2, 7, 6, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6 + facing * 2, 9);
    ctx.lineTo(6 + facing * 2, 9);
    ctx.stroke();
  }

  // Arms & optional Spinach Pistol
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-19, 2);
  ctx.lineTo(-27, 9);
  ctx.moveTo(19, 2);
  ctx.lineTo(27, 4);
  ctx.stroke();

  if (hasPistol) {
    ctx.save();
    ctx.translate(facing * 26, 2);
    ctx.scale(facing, 1);
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -2, -5, 20, 8, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, -2, 1, 6, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// Banana citizen (with sunglasses!)
export function drawBanana(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, facing = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const swing = Math.sin(walk * 10) * 4;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-5, 18);
  ctx.lineTo(-7 - swing * 0.4, 30);
  ctx.moveTo(5, 18);
  ctx.lineTo(7 + swing * 0.4, 30);
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-8, -24);
  ctx.quadraticCurveTo(16, -24, 16, 4);
  ctx.quadraticCurveTo(14, 24, -6, 22);
  ctx.quadraticCurveTo(-16, 18, -10, -2);
  ctx.quadraticCurveTo(-14, -18, -8, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawSunglasses(ctx, facing * 2, -5, 0.82);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(facing * 2, 6, 5, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

// Closet Healthy Hero: Banana Bomb (sunglasses + sizzling bomb fuse + bandolier!)
export function drawBananaBomb(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, facing = 1, time = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 31, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(walk * 10) * 5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, 19); ctx.lineTo(-8 - swing * 0.5, 31);
  ctx.moveTo(5, 19); ctx.lineTo(8 + swing * 0.5, 31);
  ctx.stroke();

  // Curved yellow banana body
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-9, -23);
  ctx.quadraticCurveTo(17, -23, 17, 5);
  ctx.quadraticCurveTo(15, 25, -6, 23);
  ctx.quadraticCurveTo(-17, 19, -11, -1);
  ctx.quadraticCurveTo(-15, -17, -9, -23);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Black bomb cap & sizzling fuse on top!
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, -11, -29, 14, 8, 3);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-4, -29);
  ctx.quadraticCurveTo(-1, -40, 8, -38);
  ctx.stroke();

  // Animated bright fuse spark
  const sparkR = 4.5 + Math.sin(time * 20) * 1.4;
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(9, -38, sparkR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(9, -38, sparkR * 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Mini bomb bandolier stripe
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-11, 12);
  ctx.lineTo(14, 4);
  ctx.stroke();

  // Cool sunglasses (Healthy invariant!)
  drawSunglasses(ctx, facing * 2, -6, 0.85);

  // Grin
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(facing * 2, 5, 5, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// Closet Healthy Hero: Strong Strawberry (sunglasses + leafy cap + HUGE flexing muscular arms!)
export function drawStrongStrawberry(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, facing = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 31, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(walk * 10) * 5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 19); ctx.lineTo(-9 - swing * 0.5, 31);
  ctx.moveTo(6, 19); ctx.lineTo(9 + swing * 0.5, 31);
  ctx.stroke();

  // Huge flexing muscular comic arms!
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  // Left bicep + fist
  ctx.beginPath();
  ctx.ellipse(-22, 0, 10, 7, -0.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(-28, -9, 6.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // Right bicep + fist
  ctx.beginPath();
  ctx.ellipse(22, 0, 10, 7, 0.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(28, -9, 6.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Plump strawberry body
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(-20, -14);
  ctx.quadraticCurveTo(0, -24, 20, -14);
  ctx.quadraticCurveTo(22, 10, 0, 24);
  ctx.quadraticCurveTo(-22, 10, -20, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Strawberry seeds
  ctx.fillStyle = '#fde047';
  for (const [sx, sy] of [[-10, 6], [10, 6], [-5, 14], [5, 14], [0, 18], [-12, -4], [12, -4]]) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, 1.5, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Leafy green crown cap
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(-16, -15);
  ctx.lineTo(-9, -27);
  ctx.lineTo(-2, -19);
  ctx.lineTo(0, -29);
  ctx.lineTo(3, -19);
  ctx.lineTo(10, -27);
  ctx.lineTo(16, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cool sunglasses (Healthy invariant!)
  drawSunglasses(ctx, facing * 2, -5, 0.94);

  // Confident toothy grin
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-7 + facing * 2, 5);
  ctx.quadraticCurveTo(facing * 2, 13, 7 + facing * 2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Closet Healthy Hero: Water Warrior (sparkling blue droplet knight with sunglasses & aqua crest!)
export function drawWaterWarrior(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, facing = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 31, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(walk * 10) * 5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 18); ctx.lineTo(-8 - swing * 0.5, 31);
  ctx.moveTo(6, 18); ctx.lineTo(8 + swing * 0.5, 31);
  ctx.stroke();

  // Flowing water cape
  ctx.fillStyle = '#0284c7';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.quadraticCurveTo(-28, 12, -21, 24);
  ctx.lineTo(21, 24);
  ctx.quadraticCurveTo(28, 12, 14, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sparkling water droplet body
  ctx.fillStyle = '#38bdf8';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.bezierCurveTo(18, -10, 23, 8, 14, 19);
  ctx.quadraticCurveTo(0, 27, -14, 19);
  ctx.bezierCurveTo(-23, 8, -18, -10, 0, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Aqua warrior helmet crest & white water gleam
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.ellipse(-8, -4, 3.8, 9, 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0369a1';
  ctx.beginPath();
  ctx.moveTo(-12, -14);
  ctx.lineTo(0, -24);
  ctx.lineTo(12, -14);
  ctx.lineTo(0, -17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cool sunglasses (Healthy invariant!)
  drawSunglasses(ctx, facing * 2, -1, 0.9);

  // Heroic smile
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(facing * 2, 10, 5.5, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// Closet Junk Hero: Big Burger (towering double-decker sesame burger!)
export function drawBigBurger(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, facing = 1, crying = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 31, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(walk * 9) * 5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 19); ctx.lineTo(-11 - swing * 0.5, 31);
  ctx.moveTo(9, 19); ctx.lineTo(11 + swing * 0.5, 31);
  ctx.stroke();

  // Bottom bun
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  drawRoundedRect(ctx, -24, 11, 48, 10, 5);
  ctx.fill(); ctx.stroke();

  // Lower patty + melty cheese
  ctx.fillStyle = '#78350f';
  drawRoundedRect(ctx, -25, 4, 50, 8, 4);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-23, 2, 46, 4);
  ctx.strokeRect(-23, 2, 46, 4);

  // Lettuce ruffle + upper patty
  ctx.fillStyle = '#22c55e';
  drawRoundedRect(ctx, -24, -4, 48, 6, 3);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#78350f';
  drawRoundedRect(ctx, -25, -11, 50, 8, 4);
  ctx.fill(); ctx.stroke();

  // Giant sesame top bun
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(0, -10, 24, Math.PI, 0);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Sesame seeds
  ctx.fillStyle = '#fef3c7';
  for (const [sx, sy] of [[-12, -23], [0, -27], [11, -23]]) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, 2.5, 1.4, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fierce eyes & brows
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-7 + facing * 1.5, -17, 2.8, 0, Math.PI * 2);
  ctx.arc(7 + facing * 1.5, -17, 2.8, 0, Math.PI * 2);
  ctx.fill();
  if (!crying) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-12 + facing, -22); ctx.lineTo(-4 + facing, -19);
    ctx.moveTo(12 + facing, -22); ctx.lineTo(4 + facing, -19);
    ctx.stroke();
  }
  ctx.restore();
}

// Closet Junk Hero: Muscle Milkshake (strawberry milkshake cup + whipped cream + cherry + striped straw + HUGE flexing biceps!)
export function drawMuscleMilkshake(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, facing = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 32, 21, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(walk * 9) * 5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, 20); ctx.lineTo(-10 - swing * 0.5, 32);
  ctx.moveTo(7, 20); ctx.lineTo(10 + swing * 0.5, 32);
  ctx.stroke();

  // HUGE flexing milkshake muscles!
  ctx.fillStyle = '#f9a8d4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  // Left giant bicep & fist
  ctx.beginPath();
  ctx.ellipse(-24, 1, 11, 8, -0.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(-30, -10, 7.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // Right giant bicep & fist
  ctx.beginPath();
  ctx.ellipse(24, 1, 11, 8, 0.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(30, -10, 7.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Striped bendy straw sticking out top right
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(7, -22);
  ctx.lineTo(12, -37);
  ctx.lineTo(22, -39);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Tapered strawberry milkshake cup
  ctx.fillStyle = '#f472b6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-19, -15);
  ctx.lineTo(19, -15);
  ctx.lineTo(14, 21);
  ctx.lineTo(-14, 21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Diner cup vertical shine stripe
  ctx.fillStyle = '#fbcfe8';
  ctx.beginPath();
  ctx.moveTo(-13, -12);
  ctx.lineTo(-7, -12);
  ctx.lineTo(-5, 18);
  ctx.lineTo(-10, 18);
  ctx.closePath();
  ctx.fill();

  // Red workout headband around cup rim
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-19, -15, 38, 6);
  ctx.strokeRect(-19, -15, 38, 6);

  // Fluffy whipped cream swirl on top
  ctx.fillStyle = '#fffdf7';
  const creamPuffs = [
    [-12, -19, 8],
    [12, -19, 8],
    [-5, -24, 9],
    [5, -24, 9],
    [0, -29, 8],
  ];
  for (const [cx, cy, cr] of creamPuffs) {
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Bright red cherry on top!
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, -36, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Determined eyes & heroic grin
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-6 + facing * 1.5, -2, 2.9, 0, Math.PI * 2);
  ctx.arc(6 + facing * 1.5, -2, 2.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-7 + facing * 2, 6);
  ctx.quadraticCurveTo(facing * 2, 14, 8 + facing * 2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Closet Junk Hero: Flipping Fries (dynamic acrobatic fry hero with headband & flip spin!)
export function drawFlippingFries(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, facing = 1, flipSpin = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(flipSpin);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 30, 17, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dynamic ninja scarf tail
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-facing * 14, -8);
  ctx.quadraticCurveTo(-facing * 30, -14, -facing * 32, -2);
  ctx.lineTo(-facing * 14, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawFries(ctx, 0, 0, { scale: 1.05, walk });

  // Extra cool grin on top of fry box
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(facing * 1.5, 3, 4.5, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// Unified character avatar renderer for both Gameplay AND Closet portraits!
export function drawCharacterAvatar(ctx, avatarId, x, y, opts = {}) {
  switch (avatarId) {
    case 'bananaBomb':
      drawBananaBomb(ctx, x, y, opts);
      break;
    case 'strongStrawberry':
      drawStrongStrawberry(ctx, x, y, opts);
      break;
    case 'waterWarrior':
      drawWaterWarrior(ctx, x, y, opts);
      break;
    case 'apple':
      drawApple(ctx, x, y, { ...opts, hasPistol: false });
      break;
    case 'bigBurger':
      drawBigBurger(ctx, x, y, opts);
      break;
    case 'muscleMilkshake':
    case 'marshmallowMuscle':
      drawMuscleMilkshake(ctx, x, y, opts);
      break;
    case 'flippingFries':
      drawFlippingFries(ctx, x, y, opts);
      break;
    case 'burger':
      drawBurger(ctx, x, y, opts);
      break;
    case 'pizza':
      drawPizza(ctx, x, y, { ...opts, hasBlaster: false, shielding: false });
      break;
    case 'carrot':
    default:
      drawCarrot(ctx, x, y, { ...opts, hasSword: false, hasPistol: false, shielding: false });
      break;
  }
}

// Broccoli Brute / Citizen (wearing sunglasses!)
export function drawBroccoliChar(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, facing = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const swing = Math.sin(walk * 8) * 5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-7, 18);
  ctx.lineTo(-9 - swing * 0.4, 31);
  ctx.moveTo(7, 18);
  ctx.lineTo(9 + swing * 0.4, 31);
  ctx.stroke();

  // Stalk
  ctx.fillStyle = '#86efac';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, -11, -2, 22, 22, 6);
  ctx.fill();
  ctx.stroke();

  // Fluffy florets
  ctx.fillStyle = '#16a34a';
  const puffs = [
    [-14, -10, 12],
    [0, -18, 14],
    [14, -10, 12],
    [-6, -4, 11],
    [7, -4, 11],
  ];
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  drawSunglasses(ctx, facing * 2, 6, 0.85);
  ctx.restore();
}

// Offscreen sprite cache for static scenic obstacles (cuts 400+ vector ops/frame down to instant GPU blits!)
const PROP_SPRITE_CACHE = {};
function getCachedPropSprite(key, w, h, ox, oy, drawFn) {
  if (typeof document === 'undefined') return null;
  if (PROP_SPRITE_CACHE[key]) return PROP_SPRITE_CACHE[key];
  const res = 1.5;
  const c = document.createElement('canvas');
  c.width = Math.round(w * res);
  c.height = Math.round(h * res);
  const sctx = c.getContext('2d');
  if (!sctx) return null;
  sctx.scale(res, res);
  sctx.translate(ox, oy);
  drawFn(sctx);
  PROP_SPRITE_CACHE[key] = { canvas: c, w, h, ox, oy };
  return PROP_SPRITE_CACHE[key];
}

function renderBroccoliTreeVector(ctx) {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 44, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Broccoli trunk/stalk
  ctx.fillStyle = '#65a30d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, 42);
  ctx.quadraticCurveTo(-11, 10, -18, -8);
  ctx.lineTo(18, -8);
  ctx.quadraticCurveTo(11, 10, 14, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stalk vertical comic lines
  ctx.strokeStyle = '#3f6212';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, 36);
  ctx.lineTo(-6, 4);
  ctx.moveTo(5, 36);
  ctx.lineTo(6, 4);
  ctx.stroke();

  // Big fluffy broccoli canopy
  const puffs = [
    [-26, -14, 20, '#16a34a'],
    [26, -14, 20, '#16a34a'],
    [-16, -32, 22, '#22c55e'],
    [16, -32, 22, '#22c55e'],
    [0, -40, 24, '#22c55e'],
    [0, -16, 22, '#15803d'],
  ];
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (const [px, py, pr, col] of puffs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

// Fluffy Broccoli Tree scenery (Healthy Side landmark!)
export function drawBroccoliTree(ctx, x, y, scale = 1) {
  const spr = getCachedPropSprite('broccoliTree', 120, 140, 60, 76, renderBroccoliTreeVector);
  if (spr) {
    ctx.drawImage(spr.canvas, x - spr.ox * scale, y - spr.oy * scale, spr.w * scale, spr.h * scale);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  renderBroccoliTreeVector(ctx);
  ctx.restore();
}

// Soda Can Junk King (with golden crown & big curly mustache — NO MECH!)
export function drawSodaKing(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, expression = 'stern', facing = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 38, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  const swing = Math.sin(walk * 9) * 6;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 24);
  ctx.lineTo(-11 - swing * 0.5, 38);
  ctx.moveTo(9, 24);
  ctx.lineTo(11 + swing * 0.5, 38);
  ctx.stroke();

  // Arms
  ctx.beginPath();
  ctx.moveTo(-22, 2);
  ctx.lineTo(-32, 12 - swing * 0.4);
  ctx.moveTo(22, 2);
  ctx.lineTo(32, 12 + swing * 0.4);
  ctx.stroke();

  // Soda Can body (red & silver)
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -22, -26, 44, 52, 8);
  ctx.fill();
  ctx.stroke();

  // White/cream comic stripe across can
  ctx.fillStyle = '#fef2f2';
  ctx.fillRect(-20, -14, 40, 26);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-21, -14);
  ctx.lineTo(21, -14);
  ctx.moveTo(-21, 12);
  ctx.lineTo(21, 12);
  ctx.stroke();

  // Metallic silver top rim & pull tab
  ctx.fillStyle = '#d1d5db';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -25, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#9ca3af';
  ctx.beginPath();
  ctx.ellipse(0, -25, 11, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crown on top (ALWAYS!)
  drawCrown(ctx, 0, -39, 1.15);

  // Eyes & angry brows
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  if (expression === 'angry') {
    ctx.beginPath();
    ctx.moveTo(-13, -11);
    ctx.lineTo(-4, -7);
    ctx.moveTo(13, -11);
    ctx.lineTo(4, -7);
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(-12 + facing, -4);
  ctx.lineTo(-5 + facing, -4);
  ctx.moveTo(5 + facing, -4);
  ctx.lineTo(12 + facing, -4);
  ctx.stroke();

  // Iconic big curly mustache (straight from the original comic!)
  ctx.fillStyle = '#292524';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-6, -2, -16, 1, -20, 7);
  ctx.bezierCurveTo(-14, 12, -5, 11, 0, 7);
  ctx.bezierCurveTo(5, 11, 14, 12, 20, 7);
  ctx.bezierCurveTo(16, 1, 6, -2, 0, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// Pizza character (messenger in Healthy cutscene, player Captain Pizza on Junk Side, and Junk guard)
export function drawPizza(ctx, x, y, opts = {}) {
  const {
    scale = 1,
    walk = 0,
    facing = 1,
    knockedOut = false,
    crying = false,
    shielding = false,
    hasBlaster = false,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 32, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(walk * 10) * 6;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 20);
  ctx.lineTo(-8 - swing * 0.5, 32);
  ctx.moveTo(4, 20);
  ctx.lineTo(8 + swing * 0.5, 32);
  ctx.stroke();

  // Cheese triangle slice
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-19, -22);
  ctx.lineTo(19, -22);
  ctx.lineTo(0, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden crust at top
  ctx.fillStyle = '#d97706';
  drawRoundedRect(ctx, -21, -29, 42, 10, 5);
  ctx.fill();
  ctx.stroke();

  // Pepperoni dots
  ctx.fillStyle = '#dc2626';
  ctx.lineWidth = 1.6;
  const peps = [
    [-8, -12, 4],
    [9, -10, 4],
    [0, 10, 3.8],
  ];
  for (const [px, py, pr] of peps) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Eyes
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  if (knockedOut) {
    // X eyes just like the original comic!
    ctx.beginPath();
    ctx.moveTo(-9, -7); ctx.lineTo(-3, -1);
    ctx.moveTo(-3, -7); ctx.lineTo(-9, -1);
    ctx.moveTo(3, -7); ctx.lineTo(9, -1);
    ctx.moveTo(9, -7); ctx.lineTo(3, -1);
    ctx.stroke();
  } else {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-5 + facing * 1.5, -4, 2.7, 0, Math.PI * 2);
    ctx.arc(5 + facing * 1.5, -4, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crying tears if sad in Junk cutscene
  if (crying) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(-6, 3, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(6, 4, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 6, 4.5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-4 + facing, 4);
    ctx.lineTo(4 + facing, 4);
    ctx.stroke();
  }

  // Arms
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(-22, 5);
  ctx.moveTo(12, -4);
  ctx.lineTo(22, 4);
  ctx.stroke();

  if (hasBlaster) {
    ctx.save();
    ctx.translate(facing * 21, 3);
    ctx.scale(facing, 1);
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -2, -5, 17, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (shielding) {
    ctx.save();
    ctx.translate(facing * 24, 0);
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// Burger character (crying in Junk cutscene, charging guard in gameplay)
export function drawBurger(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, crying = false, facing = 1 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(walk * 10) * 4;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-7, 16);
  ctx.lineTo(-9 - swing * 0.5, 26);
  ctx.moveTo(7, 16);
  ctx.lineTo(9 + swing * 0.5, 26);
  ctx.stroke();

  // Bottom bun
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, -20, 7, 40, 10, 5);
  ctx.fill();
  ctx.stroke();

  // Patty
  ctx.fillStyle = '#78350f';
  drawRoundedRect(ctx, -21, 0, 42, 8, 4);
  ctx.fill();
  ctx.stroke();

  // Cheese & lettuce
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(20, 0);
  ctx.lineTo(14, 5);
  ctx.lineTo(0, 1);
  ctx.lineTo(-13, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top sesame bun
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(0, 0, 20, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eyes on top bun
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-6 + facing * 1.5, -8, 2.6, 0, Math.PI * 2);
  ctx.arc(6 + facing * 1.5, -8, 2.6, 0, Math.PI * 2);
  ctx.fill();

  if (crying) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(-8, -2, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(8, -1, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -1, 4.5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  ctx.restore();
}

// Angry Fries box (with golden M arch straight from the original comic!)
export function drawFries(ctx, x, y, opts = {}) {
  const { scale = 1, walk = 0, crying = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const swing = Math.sin(walk * 10) * 4;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, 18);
  ctx.lineTo(-8 - swing * 0.4, 28);
  ctx.moveTo(6, 18);
  ctx.lineTo(8 + swing * 0.4, 28);
  ctx.stroke();

  // Crispy fries sticking out
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  const fries = [-13, -7, -1, 5, 11];
  fries.forEach((fx, i) => {
    const h = 18 + (i % 2) * 6;
    drawRoundedRect(ctx, fx - 2.5, -14 - h * 0.6, 5.5, h, 2);
    ctx.fill();
    ctx.stroke();
  });

  // Red fry carton
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-18, -12);
  ctx.lineTo(18, -12);
  ctx.lineTo(14, 18);
  ctx.lineTo(-14, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden M logo
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.quadraticCurveTo(-5, -2, 0, 8);
  ctx.quadraticCurveTo(5, -2, 8, 12);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-6, -4, 3.2, 0, Math.PI * 2);
  ctx.arc(6, -4, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-6, -4, 1.4, 0, Math.PI * 2);
  ctx.arc(6, -4, 1.4, 0, Math.PI * 2);
  ctx.fill();

  if (crying) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(-7, 3, 2.2, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(7, 3, 2.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function renderFryTowerVector(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 42, 34, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Giant fries sticking out
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    const h = 42 + (i % 2 === 0 ? 10 : 0);
    drawRoundedRect(ctx, i * 10 - 4, -22 - h * 0.7, 9, h, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Red box
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-30, -18);
  ctx.lineTo(30, -18);
  ctx.lineTo(23, 40);
  ctx.lineTo(-23, 40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden M
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-14, 24);
  ctx.quadraticCurveTo(-8, -6, 0, 14);
  ctx.quadraticCurveTo(8, -6, 14, 24);
  ctx.stroke();
}

// Giant Fry Tower prop for Junk Kingdom
export function drawFryTower(ctx, x, y, scale = 1) {
  const spr = getCachedPropSprite('fryTower', 110, 140, 55, 76, renderFryTowerVector);
  if (spr) {
    ctx.drawImage(spr.canvas, x - spr.ox * scale, y - spr.oy * scale, spr.w * scale, spr.h * scale);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  renderFryTowerVector(ctx);
  ctx.restore();
}

// Objective crate (Junk Weapon Crate for Healthy Side, Healthy Supply Crate for Junk Side)
export function drawObjectiveCrate(ctx, x, y, side, pulse = 0, hpRatio = 1) {
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(pulse * 4) * 2.5;

  // Glow ring so objectives are super clear
  ctx.strokeStyle = side === 'healthy' ? 'rgba(255, 216, 77, 0.85)' : 'rgba(74, 222, 128, 0.85)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 30 + Math.sin(pulse * 5) * 3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.translate(0, bob);
  ctx.fillStyle = side === 'healthy' ? '#92400e' : '#15803d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -27, -21, 54, 42, 7);
  ctx.fill();
  ctx.stroke();

  // Cross planks / ribbon
  ctx.fillStyle = side === 'healthy' ? '#facc15' : '#bbf7d0';
  ctx.fillRect(-25, -7, 50, 14);
  ctx.strokeRect(-25, -7, 50, 14);

  // Label icon
  ctx.fillStyle = INK;
  ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(side === 'healthy' ? 'WEAPONS' : 'SUPPLIES', 0, 0.5);

  // Small HP bar if damaged
  if (hpRatio < 1) {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-20, -30, 40, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-19, -29, 38 * Math.max(0, hpRatio), 4);
  }
  ctx.restore();
}

// 360° Aimable Player Weapons:
// Healthy Side: Carrot Sword, Spinach Pistol, Egg Shield
// Junk Side: French Fry Sword, Hot Dog Gun, Chicken Nugget Shield
export function drawAimedWeapon(ctx, x, y, opts = {}) {
  const {
    side = 'healthy',
    activeWeapon = 'gun',
    aimAngle = 0,
    shielding = false,
    slashTimer = 0,
  } = opts;

  const isHealthy = side === 'healthy';
  const flipped = Math.cos(aimAngle) < 0;

  // Draw active sword or gun rotated to exact aimAngle
  ctx.save();
  ctx.translate(x, y);

  // Swing animation when slashing
  let rot = aimAngle;
  if (slashTimer > 0) {
    const swingT = 1 - slashTimer / 0.16; // 0 -> 1
    rot += (-0.95 + swingT * 1.9);
  }
  ctx.rotate(rot);

  if (activeWeapon === 'sword' || slashTimer > 0) {
    ctx.translate(22, 0);
    if (isHealthy) {
      // Carrot Sword pointing right (+X)
      ctx.fillStyle = '#fb923c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(4, -5);
      ctx.lineTo(36, 0);
      ctx.lineTo(4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Carrot ridges
      ctx.strokeStyle = '#c2410c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(14, -3); ctx.lineTo(14, 1);
      ctx.moveTo(22, -1); ctx.lineTo(22, 2.5);
      ctx.stroke();

      // Leafy green hilt
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      drawRoundedRect(ctx, -3, -9, 7, 18, 2.5);
      ctx.fill();
      ctx.stroke();
      drawRoundedRect(ctx, -10, -3, 8, 6, 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // French Fry Sword pointing right (+X)!
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      drawRoundedRect(ctx, 4, -5.5, 34, 11, 3);
      ctx.fill();
      ctx.stroke();

      // Crispy golden fry ridge & salt speckles
      ctx.fillStyle = '#fde047';
      ctx.fillRect(6, -3.5, 29, 3.5);
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(12, 1, 2.2, 2.2);
      ctx.fillRect(21, -2, 2.2, 2.2);
      ctx.fillRect(29, 1.5, 2.2, 2.2);

      // Red fry-box crossguard hilt
      ctx.fillStyle = '#dc2626';
      drawRoundedRect(ctx, -3, -9.5, 8, 19, 2.5);
      ctx.fill();
      ctx.stroke();
      drawRoundedRect(ctx, -10, -3, 8, 6, 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Ranged Gun rotated cleanly to aimAngle (auto-flip Y so it's never upside down)
    ctx.translate(21, 0);
    if (flipped) ctx.scale(1, -1);

    if (isHealthy) {
      // Spinach Pistol
      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      drawRoundedRect(ctx, -3, -6, 24, 10, 4);
      ctx.fill();
      ctx.stroke();
      // Grip
      drawRoundedRect(ctx, -3, 2, 7, 10, 2.5);
      ctx.fill();
      ctx.stroke();
      // Leafy spinach barrel accent
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(12, -3, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Hot Dog Gun! (Toasted bun + red frankfurter + squiggly yellow mustard!)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;

      // Grip underneath bun
      ctx.fillStyle = '#92400e';
      drawRoundedRect(ctx, -2, 3, 7, 9, 2.5);
      ctx.fill();
      ctx.stroke();

      // Hot dog sausage sticking out both ends
      ctx.fillStyle = '#dc2626';
      drawRoundedRect(ctx, -5, -5.5, 32, 9, 4.5);
      ctx.fill();
      ctx.stroke();

      // Toasted bun wrapping around middle
      ctx.fillStyle = '#f59e0b';
      drawRoundedRect(ctx, -1, -7.5, 23, 13, 5.5);
      ctx.fill();
      ctx.stroke();

      // Sausage peek inside bun
      ctx.fillStyle = '#ef4444';
      drawRoundedRect(ctx, 0, -4.5, 21, 6.5, 3);
      ctx.fill();
      ctx.stroke();

      // Squiggly yellow mustard line on top!
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(1, -1.5);
      ctx.quadraticCurveTo(4.5, -5, 8, -1.5);
      ctx.quadraticCurveTo(11.5, 2, 15, -1.5);
      ctx.quadraticCurveTo(18, -4.5, 21, -1.5);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Shield positioned along exact aimAngle!
  if (shielding) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aimAngle);
    ctx.translate(29, 0);

    if (isHealthy) {
      // Egg Shield
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(1, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Chicken Nugget Shield! (Crispy bumpy golden-brown nugget!)
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.bezierCurveTo(9, -22, 15, -9, 12, 0);
      ctx.bezierCurveTo(15, 11, 8, 22, -4, 19);
      ctx.bezierCurveTo(-13, 16, -13, 5, -11, -2);
      ctx.bezierCurveTo(-14, -10, -11, -16, -6, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crispy golden breading highlights & speckles
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(1, -5, 5, 8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      for (const [nx, ny] of [[-4, -8], [4, -10], [5, 4], [-3, 9], [1, 13], [-5, 1]]) {
        ctx.beginPath();
        ctx.arc(nx, ny, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

// Clear comic aim sight reticle in front of player + optional mouse crosshair
export function drawAimSight(ctx, x, y, aimAngle, color = '#ffd84d') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aimAngle);

  // Subtle dashed aim guide
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(66, 0);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp targeting chevron / sight ring
  ctx.translate(72, 0);
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-4, -5.5);
  ctx.lineTo(-1.5, 0);
  ctx.lineTo(-4, 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawCrosshair(ctx, x, y, color = '#ffd84d') {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.moveTo(-17, 0); ctx.lineTo(-7, 0);
  ctx.moveTo(7, 0); ctx.lineTo(17, 0);
  ctx.moveTo(0, -17); ctx.lineTo(0, -7);
  ctx.moveTo(0, 7); ctx.lineTo(0, 17);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.moveTo(-16, 0); ctx.lineTo(-7, 0);
  ctx.moveTo(7, 0); ctx.lineTo(16, 0);
  ctx.moveTo(0, -16); ctx.lineTo(0, -7);
  ctx.moveTo(0, 7); ctx.lineTo(0, 16);
  ctx.stroke();
  ctx.restore();
}

// Comic speech bubble helper
export function drawSpeechBubble(ctx, x, y, w, h, tailX, tailY, text, opts = {}) {
  const { bg = '#fffdf5', fontSize = 18, bold = false } = opts;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;

  // Tail
  ctx.beginPath();
  ctx.moveTo(x + w * 0.42, y + h - 4);
  ctx.lineTo(tailX, tailY);
  ctx.lineTo(x + w * 0.58, y + h - 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rounded bubble
  drawRoundedRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();

  // Cover tail seam
  ctx.fillStyle = bg;
  ctx.fillRect(x + w * 0.41, y + h - 8, w * 0.18, 7);

  // Wrapped text
  ctx.fillStyle = INK;
  ctx.font = `${bold ? '900' : '700'} ${fontSize}px "Trebuchet MS", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const words = text.split(' ');
  const lines = [];
  let line = '';
  const maxWidth = w - 28;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const lineH = fontSize * 1.28;
  const startY = y + h / 2 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, x + w / 2, startY + idx * lineH);
  });
  ctx.restore();
}

// Ringed Planet Foodland for Title Screen background!
const BACKDROP_STARS = Array.from({ length: 55 }, (_, i) => ({
  fx: (i * 197.3) % 1,
  fy: ((i * 313.7) % 1) * 0.72,
  r: (i % 3) + 1,
  phase: i,
}));

export function drawFoodlandBackdrop(ctx, w, h, time) {
  // Deep space sky
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.55, '#1e293b');
  grad.addColorStop(1, '#312e81');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Twinkling stars (zero per-star string allocations!)
  ctx.fillStyle = '#fffde0';
  for (let i = 0; i < BACKDROP_STARS.length; i++) {
    const st = BACKDROP_STARS[i];
    ctx.globalAlpha = 0.45 + 0.55 * Math.sin(time * 2.2 + st.phase);
    ctx.fillRect(st.fx * w, st.fy * h, st.r * 1.8, st.r * 1.8);
  }
  ctx.globalAlpha = 1;

  // Ringed planet Foodland centered in upper sky (higher & compact on narrow portrait screens)
  const isCompact = w < 620;
  const cx = w / 2;
  const cy = isCompact ? Math.min(h * 0.145, 118) : Math.min(h * 0.23, 172);
  const pr = isCompact ? Math.max(44, Math.min(w, h) * 0.12) : Math.max(58, Math.min(w, h) * 0.13);

  ctx.save();
  ctx.translate(cx, cy + Math.sin(time * 1.3) * 4);

  // Back half of ring
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = pr * 0.16;
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 1.78, pr * 0.42, -0.09, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Planet body clipped
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, pr, 0, Math.PI * 2);
  ctx.clip();

  // Top half: Healthy Side (lush green)
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(-pr, -pr, pr * 2, pr);
  // Bottom half: Junk Side (golden-red)
  ctx.fillStyle = '#fb923c';
  ctx.fillRect(-pr, 0, pr * 2, pr);

  // Mini broccoli trees on top half
  drawBroccoliTree(ctx, -pr * 0.42, -pr * 0.25, pr / 145);
  drawBroccoliTree(ctx, pr * 0.35, -pr * 0.2, pr / 155);

  // Mini fry tower on bottom half
  drawFryTower(ctx, pr * 0.32, pr * 0.42, pr / 165);
  drawBurger(ctx, -pr * 0.36, pr * 0.46, { scale: pr / 130 });

  // Dividing equator line
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-pr, 0);
  ctx.lineTo(pr, 0);
  ctx.stroke();
  ctx.restore();

  // Planet bold comic outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, pr, 0, Math.PI * 2);
  ctx.stroke();

  // Front half of ring
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = pr * 0.15;
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 1.78, pr * 0.42, -0.09, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 1.85, pr * 0.46, -0.09, 0.05, Math.PI - 0.05);
  ctx.stroke();

  // Comic labels pointing to Healthy & Junk halves (just like the comic's Panel 1!)
  ctx.fillStyle = '#dcfce7';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, -pr * 1.35, -pr * 1.15, 96, 28, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '900 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HEALTHY', -pr * 1.35 + 48, -pr * 1.15 + 14);

  ctx.fillStyle = '#fee2e2';
  drawRoundedRect(ctx, pr * 0.52, pr * 0.66, 86, 28, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillText('JUNK!', pr * 0.52 + 43, pr * 0.66 + 14);

  ctx.restore();
}
