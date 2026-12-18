// Kentongan Clash main loop: input, animation timing, and turning engine
// events into sound, floating numbers, banners and screen shake.
// ?shot=title|table|alarm|win|lose stages a deterministic scene for the
// maker's screenshots; normal play never reads the query string.

import { newGame, startDuel, playCard, endTurn, resolveEnemyTurn, describeState } from './engine.js';
import { drawScene, handLayout, endTurnRect, startRect, W, H } from './render.js';
import * as sfx from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

let state = newGame();
const view = {
  time: 0, hover: -1, hoverEnd: false, hoverStart: false,
  floaters: [], particles: [], banner: null, playedAnim: null,
  shake: 0, watchMood: 'ready', shadowMood: 'lurk', moodUntil: 0,
};
let enemyTimer = 0;
let lastFrame = performance.now();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w &&
         point.y >= rect.y && point.y <= rect.y + rect.h;
}

function floater(text, x, y, colour, size = 36) {
  view.floaters.push({ text, x, y, colour, size, t: 0, life: 1.25 });
}

function burst(x, y, colour, count = 22, speed = 190) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    view.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      r: 2.5 + Math.random() * 4, colour, t: 0, life: 0.7 + Math.random() * 0.5,
    });
  }
}

function banner(text, colour = '#ffd23e', size = 54) {
  view.banner = { text, colour, size, t: 0 };
}

function setMoods(watch, shadow, seconds = 0.8) {
  view.watchMood = watch;
  view.shadowMood = shadow;
  view.moodUntil = view.time + seconds;
}

// Translate everything the engine just did into sights and sounds.
function drainEvents(fromSlot) {
  for (const event of state.events.splice(0)) {
    if (event.type === 'play') {
      sfx.cardPlay();
      const slot = fromSlot || { x: 640, y: 592 };
      view.playedAnim = { card: event.card, fromX: slot.x, fromY: slot.y, t: 0 };
      setMoods('strike', 'lurk', 0.7);
    } else if (event.type === 'draw') {
      sfx.cardDraw();
    } else if (event.type === 'alarm') {
      sfx.kentonganBeat(event.value);
      floater(`ALARM ${event.value}`, 640, 168, event.value >= 8 ? '#ff8a5c' : '#ffd23e', 32);
      burst(640, 300, '#ffd23e', 10, 130);
    } else if (event.type === 'villageWakes') {
      sfx.villageWakes();
      banner('ELEVEN BEATS! THE KAMPUNG WAKES!', '#ffd23e', 50);
      view.shake = Math.max(view.shake, 0.55);
      burst(640, 280, '#ffb02e', 60, 320);
    } else if (event.type === 'shout') {
      sfx.shoutSound();
      banner(event.doubled ? `“MALING!” — ${event.amount} DAMAGE!` : `“MALING!” ${event.amount}`, '#ff8a5c', 56);
      view.shake = Math.max(view.shake, event.doubled ? 0.8 : 0.45);
    } else if (event.type === 'enemyHit') {
      if (event.amount > 0) {
        sfx.hitSound(event.amount >= 9);
        floater(`-${event.amount}`, 902, 190, '#ff6b4a', event.amount >= 9 ? 52 : 38);
        burst(902, 290, '#ff8a5c', 18, 210);
        view.shake = Math.max(view.shake, event.amount >= 9 ? 0.6 : 0.3);
      } else {
        sfx.blockSound();
        floater('BLOCKED', 902, 190, '#9db8e8', 28);
      }
    } else if (event.type === 'playerHit') {
      if (event.amount > 0) {
        sfx.hitSound(event.amount >= 9);
        floater(`-${event.amount}`, 352, 230, '#ff6b4a', event.amount >= 9 ? 50 : 38);
        burst(352, 320, '#ff8a5c', 18, 210);
        view.shake = Math.max(view.shake, 0.55);
        setMoods('hurt', 'strike', 0.9);
      } else {
        sfx.blockSound();
        floater('BLOCKED!', 352, 230, '#a8d8ff', 30);
        burst(352, 320, '#a8d8ff', 14, 150);
      }
    } else if (event.type === 'block') {
      sfx.blockSound();
      floater(`⛨ +${event.amount}`, 352, 250, '#a8d8ff', 34);
    } else if (event.type === 'heal') {
      sfx.healSound();
      floater(`✚ +${event.amount}`, 352, 250, '#7ee2a0', 36);
      burst(352, 330, '#7ee2a0', 16, 130);
    } else if (event.type === 'energy') {
      floater('☕ +1 SEMANGAT', 640, 440, '#ffd23e', 28);
    } else if (event.type === 'reveal') {
      banner('ITS HAND IS REVEALED!', '#ffe27a', 44);
      burst(352, 118, '#ffe27a', 26, 200);
    } else if (event.type === 'enemyMove') {
      setMoods('ready', 'strike', 1.0);
    } else if (event.type === 'enemyBlock') {
      sfx.blockSound();
      floater(`⛨ +${event.amount}`, 902, 190, '#9db8e8', 32);
    } else if (event.type === 'enemyHeal') {
      floater(`✚ +${event.amount}`, 902, 190, '#7ee2a0', 32);
    } else if (event.type === 'drain') {
      floater('DROWSY… −1 ☕', 640, 440, '#f5b301', 30);
    } else if (event.type === 'stunned') {
      floater('💫 STUNNED', 902, 170, '#ffe27a', 34);
    } else if (event.type === 'denied') {
      sfx.deniedSound();
      floater('NOT ENOUGH SEMANGAT', 640, 440, '#ffb3ab', 27);
    } else if (event.type === 'won') {
      sfx.winSound();
      burst(640, 300, '#ffd23e', 90, 380);
    } else if (event.type === 'lost') {
      sfx.loseSound();
      view.shake = Math.max(view.shake, 0.8);
    } else if (event.type === 'playerTurn') {
      banner(`TURN ${event.turn}`, '#fff6e0', 40);
    }
  }
  statusEl.textContent = describeState(state);
}

function tryPlay(index) {
  const slot = handLayout(state, view)[index];
  if (playCard(state, index)) drainEvents(slot);
  else drainEvents(slot);
}

function tryEndTurn() {
  if (state.phase !== 'player') return;
  sfx.uiClick();
  endTurn(state);
  drainEvents();
  enemyTimer = 1.15; // let the played card land before the shadow moves
}

function restart() {
  state = newGame();
  view.floaters = []; view.particles = []; view.banner = null; view.playedAnim = null;
  startDuel(state);
  drainEvents();
}

canvas.addEventListener('pointermove', (event) => {
  const point = toGameCoords(event);
  view.hover = -1;
  handLayout(state, view).forEach((slot, i) => {
    if (Math.abs(point.x - slot.x) <= slot.w / 2 && Math.abs(point.y - slot.y) <= slot.h / 2) view.hover = i;
  });
  view.hoverEnd = inside(point, endTurnRect());
  view.hoverStart = inside(point, startRect());
});

canvas.addEventListener('pointerdown', (event) => {
  const point = toGameCoords(event);
  if (state.phase === 'title') {
    if (inside(point, startRect())) { sfx.uiClick(); startDuel(state); drainEvents(); }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (inside(point, startRect())) { sfx.uiClick(); restart(); }
    return;
  }
  if (state.phase !== 'player') return;
  if (inside(point, endTurnRect())) { tryEndTurn(); return; }
  const slots = handLayout(state, view);
  for (let i = slots.length - 1; i >= 0; i--) {
    const slot = slots[i];
    if (Math.abs(point.x - slot.x) <= slot.w / 2 && Math.abs(point.y - slot.y) <= slot.h / 2) {
      tryPlay(i);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { sfx.setMuted(!sfx.isMuted()); return; }
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) {
    sfx.uiClick(); startDuel(state); drainEvents(); return;
  }
  if ((state.phase === 'won' || state.phase === 'lost') && (key === 'enter' || key === ' ')) {
    sfx.uiClick(); restart(); return;
  }
  if (state.phase !== 'player') return;
  if (key >= '1' && key <= '9') {
    const index = Number(key) - 1;
    if (index < state.hand.length) tryPlay(index);
  } else if (key === 'e' || key === ' ') {
    event.preventDefault();
    tryEndTurn();
  }
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  view.time += dt;
  view.shake = Math.max(0, view.shake - dt * 1.8);
  if (view.banner) view.banner.t += dt;
  if (view.playedAnim) {
    view.playedAnim.t += dt;
    if (view.playedAnim.t > 1.2) view.playedAnim = null;
  }
  view.floaters = view.floaters.filter((f) => (f.t += dt) < f.life);
  view.particles = view.particles.filter((p) => (p.t += dt) < p.life);
  if (view.time > view.moodUntil) { view.watchMood = 'ready'; view.shadowMood = 'lurk'; }

  if (state.phase === 'enemy') {
    enemyTimer -= dt;
    if (enemyTimer <= 0) {
      resolveEnemyTurn(state);
      drainEvents();
    }
  }

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#070d2b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  drawScene(ctx, state, view);
  requestAnimationFrame(frame);
}

// --- Screenshot staging (?shot=...): real game states, arranged for the camera.
function mulberry(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function stageShot(name) {
  state = newGame(mulberry(20261218));
  if (name === 'title') {
    // title phase as-is
  } else if (name === 'table') {
    startDuel(state);
    state.turn = 4;
    state.alarm = 6;
    state.player.hp = 24; state.player.block = 7; state.player.energy = 2;
    state.enemy.hp = 34; state.enemy.block = 0; state.enemy.burn = 2; state.enemy.burnTurns = 1;
    state.hand = ['pukul', 'teriak', 'sarung', 'kopi', 'obor'];
    state.enemyHand = ['lompat', 'cakar', 'kabut', 'bisik'];
    state.revealed = true;
    state.score = 420;
    state.log = [
      'You play Pukul Kentongan.', 'Alarm rises to 6.',
      'The flashlight shows its hand!', 'Turn 4. It plans Lompatan Gelap (11).',
    ];
    view.hover = 1;
  } else if (name === 'alarm') {
    startDuel(state);
    state.turn = 6;
    state.alarm = 9;
    state.player.hp = 19; state.player.block = 11; state.player.energy = 3;
    state.enemy.hp = 26;
    state.hand = ['teriak', 'beruntun', 'nasi', 'senter', 'pos'];
    state.enemyHand = ['cakar', 'lompat', 'kabut', 'pulih'];
    state.score = 780;
    state.log = [
      'Kentongan Beruntun: three beats!', 'Alarm 9 — one shout ends it.',
      'Turn 6. It plans Cakar Bayangan (7).',
    ];
    view.hover = 0;
    banner('ALARM 9 — SHOUT “MALING!”', '#ff8a5c', 48);
    view.banner.t = 0.35;
  } else if (name === 'win') {
    startDuel(state);
    state.phase = 'won';
    state.turn = 7;
    state.player.hp = 18;
    state.enemy.hp = 0;
    state.score = 1490;
  } else if (name === 'lose') {
    startDuel(state);
    state.phase = 'lost';
    state.turn = 8;
    state.player.hp = 0;
    state.enemy.hp = 12;
    state.score = 640;
  }
  state.events = [];
  statusEl.textContent = describeState(state);
  window.__shotReady = true;
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) stageShot(shot);
else drainEvents();

// Exposed for the maker's smoke test: play the real game headlessly.
window.__kentongan = { get state() { return state; }, playCard: tryPlay, endTurn: tryEndTurn, describe: () => describeState(state) };

requestAnimationFrame(frame);
