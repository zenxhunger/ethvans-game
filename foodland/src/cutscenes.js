import {
  INK,
  drawRoundedRect,
  drawCarrot,
  drawApple,
  drawBanana,
  drawBroccoliChar,
  drawBroccoliTree,
  drawSodaKing,
  drawPizza,
  drawBurger,
  drawFries,
  drawFryTower,
  drawSpeechBubble,
  drawCharacterAvatar,
  drawAimedWeapon,
} from './art.js';
import { sfx } from './audio.js';

function drawCutsceneHero(ctx, x, y, heroId, side, scale, opts = {}) {
  const { facing = -1, walk = 0, time = 0, shielding = true } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  drawCharacterAvatar(ctx, heroId, 0, 0, { scale: 1, facing, walk, time });
  drawAimedWeapon(ctx, 0, 0, {
    side,
    activeWeapon: 'sword',
    aimAngle: facing >= 0 ? -0.35 : Math.PI + 0.35,
    shielding,
    slashTimer: 0,
  });
  ctx.restore();
}

function formatHeroNames(cast) {
  const names = (cast?.heroes || []).map((h) => h.name);
  if (names.length === 0) return cast?.side === 'junk' ? 'Captain Pizza' : 'Agent Carrot';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names[0]} & the ${names.length}-Hero Squad`;
}

function drawCutsceneSquad(ctx, centerX, baseY, heroes, side, baseScale, opts = {}) {
  const count = heroes.length;
  if (count <= 1) {
    drawCutsceneHero(ctx, centerX, baseY, heroes[0].id, side, baseScale, opts);
    return;
  }
  const scale = count === 2 ? baseScale * 0.88 : count === 3 ? baseScale * 0.78 : baseScale * 0.7;
  const spread = count === 2 ? 120 : count === 3 ? 165 : 210;
  heroes.forEach((h, i) => {
    const frac = count === 1 ? 0 : (i / (count - 1)) - 0.5;
    const hx = centerX + frac * spread;
    const hy = baseY + (i % 2 === 0 ? -6 : 12);
    drawCutsceneHero(ctx, hx, hy, h.id, side, scale, {
      ...opts,
      walk: (opts.walk || 0) + i * 0.6,
    });
  });
}

function drawCaptionBox(ctx, text, x = 24, y = 20) {
  ctx.save();
  ctx.font = '900 18px "Trebuchet MS", system-ui, sans-serif';
  const padX = 18;
  const w = Math.min(ctx.measureText(text).width + padX * 2, 860);
  ctx.fillStyle = '#ffd84d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  drawRoundedRect(ctx, x, y, w, 40, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y + 21);
  ctx.restore();
}

function drawSun(ctx, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  // Rays
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + time * 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5));
    ctx.lineTo(Math.cos(a) * (r + 16), Math.sin(a) * (r + 16));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHealthyScenery(ctx, w, h, time) {
  // Sunny blue sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, '#7dd3fc');
  sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  drawSun(ctx, w - 95, 82, 34, time);

  // Rolling healthy green hills
  ctx.fillStyle = '#86efac';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.62);
  ctx.quadraticCurveTo(w * 0.25, h * 0.52, w * 0.55, h * 0.61);
  ctx.quadraticCurveTo(w * 0.8, h * 0.68, w, h * 0.58);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Foreground meadow
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(0, h * 0.68, w, h * 0.32);
  ctx.beginPath();
  ctx.moveTo(0, h * 0.68);
  ctx.lineTo(w, h * 0.68);
  ctx.stroke();

  // Surrounding Broccoli Trees!
  drawBroccoliTree(ctx, 95, h * 0.60, 1.35);
  drawBroccoliTree(ctx, 250, h * 0.56, 1.15);
  drawBroccoliTree(ctx, w - 245, h * 0.57, 1.2);
  drawBroccoliTree(ctx, w - 92, h * 0.61, 1.4);
}

function drawJunkScenery(ctx, w, h, time) {
  // Moody orange-purple sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, '#581c87');
  sky.addColorStop(0.55, '#b91c1c');
  sky.addColorStop(1, '#f97316');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Dreary drifting clouds
  ctx.fillStyle = 'rgba(30, 27, 45, 0.35)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 260 + time * 14) % (w + 180)) - 90;
    const cy = 78 + (i % 2) * 32;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy - 8, 28, 0, Math.PI * 2);
    ctx.arc(cx + 56, cy, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  // Junk wasteland hills
  ctx.fillStyle = '#9a3412';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.60);
  ctx.quadraticCurveTo(w * 0.3, h * 0.50, w * 0.6, h * 0.62);
  ctx.quadraticCurveTo(w * 0.85, h * 0.70, w, h * 0.58);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c2410c';
  ctx.fillRect(0, h * 0.69, w, h * 0.31);
  ctx.beginPath();
  ctx.moveTo(0, h * 0.69);
  ctx.lineTo(w, h * 0.69);
  ctx.stroke();

  // Giant Fry Towers
  drawFryTower(ctx, 115, h * 0.57, 1.25);
  drawFryTower(ctx, w - 120, h * 0.56, 1.35);
}

function drawThroneRoom(ctx, w, h, side) {
  const isHealthy = side === 'healthy';
  ctx.fillStyle = isHealthy ? '#dcfce7' : '#450a0a';
  ctx.fillRect(0, 0, w, h);

  // Pillars
  ctx.fillStyle = isHealthy ? '#bbf7d0' : '#7f1d1d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (const px of [60, 210, w - 250, w - 100]) {
    ctx.fillRect(px, 0, 44, h * 0.74);
    ctx.strokeRect(px, 0, 44, h * 0.74);
  }

  // Floor
  ctx.fillStyle = isHealthy ? '#86efac' : '#991b1b';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.lineTo(w, h * 0.72);
  ctx.stroke();

  // Royal carpet
  ctx.fillStyle = isHealthy ? '#facc15' : '#f97316';
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.72);
  ctx.lineTo(w * 0.66, h * 0.72);
  ctx.lineTo(w * 0.78, h);
  ctx.lineTo(w * 0.22, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Throne chair
  const tx = w * 0.5;
  ctx.fillStyle = isHealthy ? '#16a34a' : '#7c2d12';
  drawRoundedRect(ctx, tx - 70, h * 0.36, 140, h * 0.36, 16);
  ctx.fill();
  ctx.stroke();
}

const HEALTHY_PANELS = [
  {
    caption: 'In Foodland — The Healthy Side',
    draw(ctx, w, h, t) {
      drawHealthyScenery(ctx, w, h, t);

      // Sunglasses veggies & fruits happily playing catch under broccoli trees!
      const bounce = Math.abs(Math.sin(t * 4.5)) * 12;
      drawCarrot(ctx, w * 0.32, h * 0.77 - bounce * 0.6, { scale: 1.45, facing: 1, walk: t });
      drawApple(ctx, w * 0.50, h * 0.79 - Math.abs(Math.cos(t * 4.5)) * 8, {
        scale: 1.3,
        facing: -1,
        expression: 'happy',
        walk: t * 0.8,
      });
      drawBanana(ctx, w * 0.68, h * 0.77 - bounce * 0.5, { scale: 1.4, facing: -1, walk: t });
      drawBroccoliChar(ctx, w * 0.17, h * 0.82, { scale: 1.15, facing: 1, walk: t * 0.5 });

      // Animated ball tossed between the sunglasses carrot and banana
      const arcPhase = (t * 0.85) % 1;
      const bx = w * 0.35 + (w * 0.65 - w * 0.35) * (arcPhase < 0.5 ? arcPhase * 2 : (1 - arcPhase) * 2);
      const by = h * 0.62 - Math.sin((arcPhase * 2 % 1) * Math.PI) * 95;
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawSpeechBubble(
        ctx,
        w * 0.14,
        92,
        300,
        78,
        w * 0.31,
        h * 0.62,
        'Nice catch! Everyone is so happy under the broccoli trees!'
      );
      drawSpeechBubble(
        ctx,
        w * 0.56,
        104,
        240,
        66,
        w * 0.67,
        h * 0.62,
        'Best day in Foodland!'
      );
    },
  },
  {
    caption: 'Some time later... At the Healthy Border!',
    draw(ctx, w, h, t) {
      drawHealthyScenery(ctx, w, h, t);

      const blasted = t > 2.4;
      // Pizza messenger from Junk Side
      ctx.save();
      if (blasted) {
        const fly = Math.min(1, (t - 2.4) * 1.4);
        ctx.translate(w * 0.28 - fly * 110, h * 0.76 - fly * 40);
        ctx.rotate(-fly * 0.9);
        drawPizza(ctx, 0, 0, { scale: 1.75, facing: 1, knockedOut: true });
      } else {
        drawPizza(ctx, w * 0.28, h * 0.76, { scale: 1.75, facing: 1, walk: t * 0.4 });
      }
      ctx.restore();

      // Apple Guard wearing sunglasses!
      drawApple(ctx, w * 0.70, h * 0.77, {
        scale: 1.65,
        facing: -1,
        expression: blasted ? 'cool' : 'shock',
        hasPistol: blasted,
      });

      // Spinach Pistol laser blast (just like the original comic!)
      if (blasted && t < 3.1) {
        ctx.save();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(w * 0.62, h * 0.76);
        ctx.lineTo(w * 0.32, h * 0.73);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      drawSpeechBubble(
        ctx,
        w * 0.06,
        88,
        355,
        88,
        w * 0.27,
        h * 0.58,
        'Hello, I am from the Junk Side! We will attack your kingdom in 3 days!',
        { bg: '#fff0e6' }
      );
      drawSpeechBubble(
        ctx,
        w * 0.54,
        118,
        290,
        74,
        w * 0.69,
        h * 0.60,
        blasted ? 'ZAP! I need to tell the Carrot King right now!' : 'WHAT?! Attack in 3 days?!',
        { bg: '#fef08a', bold: true }
      );
    },
  },
  {
    caption: 'Inside the Healthy Palace — Emergency Report!',
    draw(ctx, w, h, t) {
      drawThroneRoom(ctx, w, h, 'healthy');

      // Gasping veggie citizens in background
      drawBroccoliChar(ctx, w * 0.16, h * 0.72, { scale: 1.0, facing: 1 });
      drawBanana(ctx, w * 0.84, h * 0.72, { scale: 1.1, facing: -1 });
      ctx.fillStyle = INK;
      ctx.font = 'italic 900 20px "Trebuchet MS", sans-serif';
      ctx.fillText('*gasp!*', w * 0.11, h * 0.58 + Math.sin(t * 5) * 4);
      ctx.fillText('*gasp!*', w * 0.78, h * 0.58 + Math.cos(t * 5) * 4);

      // Apple Guard reporting urgently
      drawApple(ctx, w * 0.32, h * 0.78, {
        scale: 1.55,
        facing: 1,
        expression: 'shock',
        walk: t * 1.5,
      });

      // Crowned Carrot King (with golden crown and sunglasses!)
      drawCarrot(ctx, w * 0.64, h * 0.74, {
        scale: 1.85,
        isKing: true,
        facing: -1,
        expression: 'shout',
      });

      drawSpeechBubble(
        ctx,
        w * 0.08,
        90,
        360,
        86,
        w * 0.32,
        h * 0.60,
        'Your Majesty! A Junk Side Pizza warned us they will attack in 3 days!'
      );
      drawSpeechBubble(
        ctx,
        w * 0.53,
        84,
        345,
        86,
        w * 0.64,
        h * 0.49,
        'Not on my watch! We must stop them before they can strike!',
        { bg: '#fef08a', bold: true }
      );
    },
  },
  {
    caption: 'The Carrot King\'s Secret Mission',
    draw(ctx, w, h, t, cast) {
      drawThroneRoom(ctx, w, h, 'healthy');

      const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'carrot', name: 'Agent Carrot' }];
      const heroNames = formatHeroNames(cast);

      // Crowned Carrot King giving orders to the player's equipped hero(es)!
      drawCarrot(ctx, w * 0.31, h * 0.74, {
        scale: 1.9,
        isKing: true,
        facing: 1,
        expression: 'shout',
      });

      drawCutsceneSquad(ctx, w * 0.71, h * 0.77, heroes, 'healthy', 1.65, {
        facing: -1,
        walk: Math.sin(t * 2) * 0.2,
        time: t,
        shielding: true,
      });

      drawSpeechBubble(
        ctx,
        w * 0.04,
        76,
        455,
        106,
        w * 0.31,
        h * 0.49,
        `${heroNames}! Sneak into the Junk Side's kingdom right now. Steal and destroy ALL their weapons!`,
        { bg: '#fef08a', bold: true }
      );
      drawSpeechBubble(
        ctx,
        w * 0.56,
        142,
        340,
        88,
        w * 0.69,
        h * 0.59,
        heroes.length > 1
          ? 'Got it, Your Majesty! Our team is ready with Carrot Swords & Egg Shields!'
          : 'Got it, Your Majesty! Carrot Sword, Spinach Pistol & Egg Shield ready!'
      );
    },
  },
  {
    caption: 'MISSION START — Infiltrate the Junk Kingdom!',
    draw(ctx, w, h, t, cast) {
      drawJunkScenery(ctx, w, h, t);
      const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'carrot', name: 'Agent Carrot' }];
      drawCutsceneSquad(ctx, w * 0.5, h * 0.76 - Math.abs(Math.sin(t * 5)) * 7, heroes, 'healthy', 1.9, {
        facing: 1,
        walk: t * 1.2,
        time: t,
        shielding: true,
      });
      drawSpeechBubble(
        ctx,
        w * 0.20,
        92,
        560,
        94,
        w * 0.5,
        h * 0.55,
        heroes.length > 1
          ? 'We made it to the Junk Kingdom! Time to smash their weapon crates and defeat the Soda Can King!'
          : 'I made it to the Junk Kingdom! Time to smash their weapon crates and defeat the Soda Can King!',
        { bg: '#dcfce7', bold: true }
      );
    },
  },
];

const JUNK_PANELS = [
  {
    caption: 'In Foodland — The Junk Side',
    draw(ctx, w, h, t) {
      drawJunkScenery(ctx, w, h, t);

      // Crying junk food citizens having a bad time!
      const tremble = Math.sin(t * 14) * 2.5;
      drawBurger(ctx, w * 0.28 + tremble, h * 0.79, { scale: 1.55, crying: true, facing: 1 });
      drawFries(ctx, w * 0.50 - tremble, h * 0.78, { scale: 1.55, crying: true });
      drawPizza(ctx, w * 0.72 + tremble, h * 0.77, { scale: 1.55, crying: true, facing: -1 });

      // Animated comic "wah! wah!" cry text
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.font = 'italic 900 24px "Trebuchet MS", sans-serif';
      const bob = Math.sin(t * 6) * 5;
      ctx.strokeText('wah! wah!', w * 0.19, h * 0.62 + bob);
      ctx.fillText('wah! wah!', w * 0.19, h * 0.62 + bob);
      ctx.strokeText('*sob*', w * 0.66, h * 0.60 - bob);
      ctx.fillText('*sob*', w * 0.66, h * 0.60 - bob);

      drawSpeechBubble(
        ctx,
        w * 0.18,
        88,
        580,
        84,
        w * 0.5,
        h * 0.61,
        'The Junk Kingdom is suffering! Citizens are crying and having a terrible time...',
        { bg: '#fff0e6' }
      );
    },
  },
  {
    caption: 'The Junk King Addresses His Kingdom',
    draw(ctx, w, h, t) {
      drawThroneRoom(ctx, w, h, 'junk');

      // Crowd of junk citizens listening
      drawBurger(ctx, w * 0.15, h * 0.84, { scale: 1.0, crying: true });
      drawPizza(ctx, w * 0.27, h * 0.85, { scale: 1.0, crying: true });
      drawFries(ctx, w * 0.74, h * 0.85, { scale: 1.0, crying: true });
      drawBurger(ctx, w * 0.86, h * 0.84, { scale: 1.0, crying: true });

      // Crowned Soda Can Junk King (with crown & mustache!)
      drawSodaKing(ctx, w * 0.5, h * 0.70, {
        scale: 2.0,
        expression: 'stern',
        walk: Math.sin(t * 2) * 0.15,
      });

      drawSpeechBubble(
        ctx,
        w * 0.14,
        80,
        660,
        104,
        w * 0.5,
        h * 0.46,
        'Hear me, my people! We have had enough! We lost our homes, our food, and many people!',
        { bg: '#fef08a', bold: true }
      );
    },
  },
  {
    caption: 'The Royal Decree',
    draw(ctx, w, h, t) {
      drawThroneRoom(ctx, w, h, 'junk');

      // Crowd cheering up!
      const hop = Math.abs(Math.sin(t * 5)) * 10;
      drawBurger(ctx, w * 0.18, h * 0.84 - hop, { scale: 1.05, facing: 1 });
      drawPizza(ctx, w * 0.30, h * 0.84 - hop * 0.7, { scale: 1.05, facing: 1 });
      drawFries(ctx, w * 0.71, h * 0.84 - hop * 0.7, { scale: 1.05 });
      drawBurger(ctx, w * 0.84, h * 0.84 - hop, { scale: 1.05, facing: -1 });

      drawSodaKing(ctx, w * 0.5, h * 0.70, {
        scale: 2.05,
        expression: 'angry',
      });

      drawSpeechBubble(
        ctx,
        w * 0.14,
        82,
        660,
        102,
        w * 0.5,
        h * 0.46,
        'I have decided to take the Healthy Side\'s food, supplies, and everything we need!',
        { bg: '#fed7aa', bold: true }
      );
    },
  },
  {
    caption: '3 DAYS LATER — THE ATTACK BEGINS!',
    draw(ctx, w, h, t, cast) {
      // Dramatic comic speed-lines backdrop!
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h * 0.62);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.32)';
      ctx.lineWidth = 6;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + t * 0.25;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 110, Math.sin(a) * 110);
        ctx.lineTo(Math.cos(a) * 580, Math.sin(a) * 580);
        ctx.stroke();
      }
      ctx.restore();

      const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'pizza', name: 'Captain Pizza' }];
      const heroNames = formatHeroNames(cast);

      // Crowned Soda Can Junk King commanding the player's equipped Junk hero(es)!
      drawSodaKing(ctx, w * 0.33, h * 0.73 + Math.sin(t * 7) * 3, {
        scale: 2.2,
        expression: 'angry',
        facing: 1,
      });

      drawCutsceneSquad(ctx, w * 0.72, h * 0.76 - Math.abs(Math.sin(t * 4.5)) * 6, heroes, 'junk', 1.72, {
        facing: -1,
        walk: t * 0.9,
        time: t,
        shielding: true,
      });

      drawSpeechBubble(
        ctx,
        w * 0.08,
        78,
        590,
        102,
        w * 0.33,
        h * 0.45,
        `IN THREE DAYS, WE ATTACK! ${heroNames} — go raid the Healthy Kingdom for supplies!`,
        { bg: '#fde047', fontSize: 20, bold: true }
      );
    },
  },
];

const STORY_DAY2_PANELS = {
  healthy: [
    {
      caption: 'DAY 2 — Deeper Into the Junk Fortress!',
      draw(ctx, w, h, t, cast) {
        drawThroneRoom(ctx, w, h, 'healthy');
        const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'carrot', name: 'Agent Carrot' }];
        const heroName = formatHeroNames(cast);

        drawCarrot(ctx, w * 0.25, h * 0.74, { scale: 1.85, isKing: true, facing: 1, expression: 'shout' });
        drawApple(ctx, w * 0.44, h * 0.79, { scale: 1.4, facing: 1, expression: 'happy', hasPistol: true });
        drawCutsceneSquad(ctx, w * 0.74, h * 0.77, heroes, 'healthy', 1.65, {
          facing: -1,
          walk: Math.sin(t * 3) * 0.25,
          time: t,
          shielding: true,
        });

        drawSpeechBubble(
          ctx,
          w * 0.05,
          78,
          445,
          102,
          w * 0.25,
          h * 0.49,
          `Amazing work on Day 1, ${heroName}! Now sneak into the Grease Armory and smash the rest of their weapons!`,
          { bg: '#fef08a', bold: true }
        );
        drawSpeechBubble(
          ctx,
          w * 0.56,
          132,
          340,
          82,
          w * 0.74,
          h * 0.58,
          'Full health restored! Ready for Day 2, Your Majesty!',
          { bg: '#dcfce7' }
        );
      },
    },
  ],
  junk: [
    {
      caption: 'DAY 2 — The March on Veggie Plaza!',
      draw(ctx, w, h, t, cast) {
        drawJunkScenery(ctx, w, h, t);
        const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'pizza', name: 'Captain Pizza' }];
        const heroName = formatHeroNames(cast);
        const hop = Math.abs(Math.sin(t * 5)) * 10;

        // Citizens cheering now that first supplies arrived!
        drawBurger(ctx, w * 0.16, h * 0.80 - hop, { scale: 1.2, facing: 1 });
        drawFries(ctx, w * 0.29, h * 0.80 - hop * 0.7, { scale: 1.2 });
        drawSodaKing(ctx, w * 0.48, h * 0.73, { scale: 1.85, expression: 'stern', facing: 1 });
        drawCutsceneSquad(ctx, w * 0.77, h * 0.77, heroes, 'junk', 1.65, {
          facing: -1,
          walk: t * 0.8,
          time: t,
          shielding: true,
        });

        drawSpeechBubble(
          ctx,
          w * 0.16,
          80,
          560,
          102,
          w * 0.48,
          h * 0.48,
          `The first food arrived and our people are cheering! ${heroName} — push into Veggie Plaza for the rest!`,
          { bg: '#fed7aa', bold: true }
        );
      },
    },
  ],
};

const STORY_DAY3_PANELS = {
  healthy: [
    {
      caption: 'DAY 3 — FACE TO FACE WITH THE JUNK KING!',
      draw(ctx, w, h, t, cast) {
        drawThroneRoom(ctx, w, h, 'junk');
        const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'carrot', name: 'Agent Carrot' }];
        const heroName = formatHeroNames(cast);

        drawCutsceneSquad(ctx, w * 0.28, h * 0.77, heroes, 'healthy', 1.72, {
          facing: 1,
          walk: Math.sin(t * 4) * 0.2,
          time: t,
          shielding: true,
        });
        drawSodaKing(ctx, w * 0.72, h * 0.72 + Math.sin(t * 6) * 3, {
          scale: 2.15,
          expression: 'angry',
          facing: -1,
        });

        drawSpeechBubble(
          ctx,
          w * 0.44,
          76,
          470,
          104,
          w * 0.72,
          h * 0.45,
          `YOU SMASHED ALL MY WEAPONS, ${heroName.toUpperCase()}?! Fine — the Soda Can King will stop you himself!`,
          { bg: '#fde047', bold: true }
        );
        drawSpeechBubble(
          ctx,
          w * 0.05,
          168,
          310,
          78,
          w * 0.28,
          h * 0.58,
          'Bring it on! Foodland belongs to everyone!',
          { bg: '#dcfce7', bold: true }
        );
      },
    },
  ],
  junk: [
    {
      caption: 'DAY 3 — SHOWDOWN AT CARROT PALACE!',
      draw(ctx, w, h, t, cast) {
        drawThroneRoom(ctx, w, h, 'healthy');
        const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'pizza', name: 'Captain Pizza' }];
        const heroName = formatHeroNames(cast);

        drawCutsceneSquad(ctx, w * 0.28, h * 0.77, heroes, 'junk', 1.72, {
          facing: 1,
          walk: Math.sin(t * 4) * 0.2,
          time: t,
          shielding: true,
        });
        drawCarrot(ctx, w * 0.72, h * 0.72 + Math.sin(t * 6) * 3, {
          scale: 2.1,
          isKing: true,
          facing: -1,
          hasSword: true,
          expression: 'shout',
        });

        drawSpeechBubble(
          ctx,
          w * 0.44,
          76,
          465,
          102,
          w * 0.72,
          h * 0.45,
          `HALT, ${heroName.toUpperCase()}! Not one more supply crate! Face the Carrot King!`,
          { bg: '#fef08a', bold: true }
        );
        drawSpeechBubble(
          ctx,
          w * 0.05,
          168,
          320,
          78,
          w * 0.28,
          h * 0.58,
          heroes.length > 1
            ? 'Our French Fry Swords & Hot Dog Guns are ready!'
            : 'My French Fry Sword & Hot Dog Gun are ready!',
          { bg: '#fed7aa', bold: true }
        );
      },
    },
  ],
};

const STORY_EPILOGUE_PANELS = {
  healthy: [
    {
      caption: 'EPILOGUE — THE JUNK KING SURRENDERS!',
      draw(ctx, w, h, t, cast) {
        drawThroneRoom(ctx, w, h, 'junk');
        const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'carrot', name: 'Agent Carrot' }];
        const heroName = formatHeroNames(cast);

        drawCutsceneSquad(ctx, w * 0.34, h * 0.76 - Math.abs(Math.sin(t * 5)) * 8, heroes, 'healthy', 1.85, {
          facing: 1,
          walk: t,
          time: t,
          shielding: false,
        });

        // Defeated Soda Can King waving a white flag!
        drawSodaKing(ctx, w * 0.71, h * 0.76, { scale: 1.8, expression: 'stern', facing: -1 });
        ctx.save();
        ctx.translate(w * 0.62, h * 0.68);
        ctx.rotate(Math.sin(t * 5) * 0.2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, -28); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, -28, 42, 24);
        ctx.strokeRect(0, -28, 42, 24);
        ctx.restore();

        drawSpeechBubble(
          ctx,
          w * 0.45,
          82,
          440,
          92,
          w * 0.71,
          h * 0.50,
          `Okay, okay, ${heroName}! You win! We call off the attack — let's share Foodland in peace!`,
          { bg: '#fff0e6', bold: true }
        );
      },
    },
    {
      caption: 'THE END — HERO OF FOODLAND!',
      draw(ctx, w, h, t, cast) {
        drawHealthyScenery(ctx, w, h, t);
        const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'carrot', name: 'Agent Carrot' }];
        const heroName = formatHeroNames(cast);
        const cheer = Math.abs(Math.sin(t * 5.5)) * 12;

        drawCarrot(ctx, w * 0.25, h * 0.75, { scale: 1.75, isKing: true, facing: 1 });
        drawApple(ctx, w * 0.12, h * 0.80 - cheer * 0.6, { scale: 1.25, facing: 1, expression: 'happy' });
        drawBanana(ctx, w * 0.86, h * 0.79 - cheer * 0.7, { scale: 1.3, facing: -1 });
        drawBroccoliChar(ctx, w * 0.74, h * 0.81 - cheer * 0.5, { scale: 1.15, facing: -1 });

        drawCutsceneSquad(ctx, w * 0.50, h * 0.75 - cheer, heroes, 'healthy', 1.9, {
          facing: 1,
          walk: t,
          time: t,
          shielding: false,
        });

        drawSpeechBubble(
          ctx,
          w * 0.16,
          84,
          620,
          94,
          w * 0.25,
          h * 0.52,
          `Three cheers for ${heroName}! The Broccoli Trees and the Healthy Kingdom are safe forever!`,
          { bg: '#fef08a', fontSize: 19, bold: true }
        );
      },
    },
  ],
  junk: [
    {
      caption: 'EPILOGUE — SUPPLIES ARRIVE HOME!',
      draw(ctx, w, h, t, cast) {
        drawJunkScenery(ctx, w, h, t);
        const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'pizza', name: 'Captain Pizza' }];
        const heroName = formatHeroNames(cast);
        const cheer = Math.abs(Math.sin(t * 5.5)) * 11;

        // Happy cheering junk citizens — no more tears!
        drawBurger(ctx, w * 0.18, h * 0.80 - cheer, { scale: 1.35, facing: 1 });
        drawFries(ctx, w * 0.32, h * 0.79 - cheer * 0.8, { scale: 1.35 });
        drawPizza(ctx, w * 0.82, h * 0.79 - cheer * 0.9, { scale: 1.35, facing: -1 });

        drawCutsceneSquad(ctx, w * 0.56, h * 0.76 - cheer * 0.6, heroes, 'junk', 1.8, {
          facing: -1,
          walk: t,
          time: t,
          shielding: false,
        });

        drawSpeechBubble(
          ctx,
          w * 0.16,
          84,
          600,
          92,
          w * 0.56,
          h * 0.54,
          `HOORAY FOR ${heroName.toUpperCase()}! No more crying — we have food and supplies for everyone!`,
          { bg: '#dcfce7', fontSize: 19, bold: true }
        );
      },
    },
    {
      caption: 'THE END — CHAMPION OF THE JUNK KINGDOM!',
      draw(ctx, w, h, t, cast) {
        drawThroneRoom(ctx, w, h, 'junk');
        const heroes = cast?.heroes?.length ? cast.heroes : [{ id: 'pizza', name: 'Captain Pizza' }];
        const heroName = formatHeroNames(cast);
        const cheer = Math.abs(Math.sin(t * 5)) * 9;

        drawSodaKing(ctx, w * 0.34, h * 0.72, { scale: 2.0, expression: 'stern', facing: 1 });
        drawCutsceneSquad(ctx, w * 0.68, h * 0.75 - cheer, heroes, 'junk', 1.85, {
          facing: -1,
          walk: t,
          time: t,
          shielding: false,
        });

        drawSpeechBubble(
          ctx,
          w * 0.10,
          80,
          620,
          96,
          w * 0.34,
          h * 0.45,
          `Our kingdom is saved! ${heroName}, you are forever the greatest champion of the Junk Side!`,
          { bg: '#fde047', fontSize: 19, bold: true }
        );
      },
    },
  ],
};

export class CutscenePlayer {
  constructor(side, onComplete, onPanelChange = () => {}, heroes = [], deck = 'intro') {
    this.side = side;
    this.deck = deck;
    if (deck === 'day2') {
      this.panels = STORY_DAY2_PANELS[side] || STORY_DAY2_PANELS.healthy;
    } else if (deck === 'day3') {
      this.panels = STORY_DAY3_PANELS[side] || STORY_DAY3_PANELS.healthy;
    } else if (deck === 'epilogue') {
      this.panels = STORY_EPILOGUE_PANELS[side] || STORY_EPILOGUE_PANELS.healthy;
    } else {
      this.panels = side === 'healthy' ? HEALTHY_PANELS : JUNK_PANELS;
    }
    this.cast = { side, heroes };
    this.index = 0;
    this.panelTime = 0;
    this.paused = false;
    this.finished = false;
    this.onComplete = onComplete;
    this.onPanelChange = onPanelChange;
  }

  get currentDuration() {
    if (this.deck === 'intro' && this.side === 'healthy' && this.index === 1) return 5.8;
    return 4.8;
  }

  get progressText() {
    return `Panel ${this.index + 1} / ${this.panels.length}`;
  }

  get isLastPanel() {
    return this.index >= this.panels.length - 1;
  }

  togglePause() {
    this.paused = !this.paused;
    sfx.click();
    return this.paused;
  }

  next(silent = false) {
    if (this.finished) return true;
    if (!silent) sfx.click();
    if (this.index + 1 < this.panels.length) {
      this.index += 1;
      this.panelTime = 0;
      this.onPanelChange();
      return false;
    }
    this.finished = true;
    this.onComplete();
    return true;
  }

  skip() {
    if (this.finished) return;
    this.finished = true;
    sfx.click();
    this.onComplete();
  }

  update(dt) {
    if (this.paused || this.finished) return;
    this.panelTime += dt;
    if (this.panelTime >= this.currentDuration) {
      this.next(true);
    }
  }

  render(ctx, viewW, viewH) {
    // Comic page desk backdrop
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, viewW, viewH);

    // Virtual comic panel stage (940 x 560) cleanly centered with safe top/bottom room for HUD bars
    const topSafe = 62;
    const bottomSafe = 90;
    const availW = Math.max(260, viewW - 28);
    const availH = Math.max(220, viewH - topSafe - bottomSafe);
    const stageW = 940;
    const stageH = 560;
    const scale = Math.min(availW / stageW, availH / stageH);
    const drawW = stageW * scale;
    const drawH = stageH * scale;
    const offsetX = (viewW - drawW) / 2;
    const offsetY = topSafe + (availH - drawH) / 2;

    ctx.save();
    // Comic panel drop shadow & border
    ctx.fillStyle = INK;
    drawRoundedRect(ctx, offsetX + 8, offsetY + 8, drawW, drawH, 20);
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(offsetX, offsetY, drawW, drawH, 20);
    ctx.clip();

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const panel = this.panels[this.index];
    panel.draw(ctx, stageW, stageH, this.panelTime, this.cast);
    drawCaptionBox(ctx, panel.caption, 22, 18);

    // Auto-advance progress bar along bottom edge of comic panel
    const pct = Math.min(1, this.panelTime / this.currentDuration);
    ctx.fillStyle = 'rgba(27, 31, 42, 0.35)';
    ctx.fillRect(0, stageH - 10, stageW, 10);
    ctx.fillStyle = this.paused ? '#94a3b8' : '#ffd84d';
    ctx.fillRect(0, stageH - 10, stageW * pct, 10);

    ctx.restore();

    // Crisp outer ink frame
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    drawRoundedRect(ctx, offsetX, offsetY, drawW, drawH, 20);
    ctx.stroke();
  }
}
