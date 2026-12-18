// Kentongan Clash rendering: the whole kampung night scene on one canvas.
// Matte blocky figures, a wooden guard-post table, a teplok oil lamp, and
// big readable cards. Everything is drawn from code — no image files.

import { CARDS, SUITS, ENEMY_MOVES } from './cards.js';
import { ALARM_MAX } from './engine.js';

export const W = 1280;
export const H = 720;

const INK = '#fff6e0';
const PAPER = '#fdf3d8';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour = INK, align = 'center', weight = 800) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, fill, stroke = '#1a1033', width = 7) {
  ctx.font = `900 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

// Deterministic pseudo-random from a seed, so stars and rooftops never shimmer.
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function drawNightSky(ctx, time, dawn = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (dawn > 0) {
    sky.addColorStop(0, '#2b3a6e'); sky.addColorStop(0.55, '#b45a7a'); sky.addColorStop(1, '#ffb45e');
  } else {
    sky.addColorStop(0, '#070d2b'); sky.addColorStop(0.55, '#14204d'); sky.addColorStop(1, '#24356e');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const rand = seeded(20261218);
  for (let i = 0; i < 130; i++) {
    const x = rand() * W, y = rand() * 360, r = rand() * 1.7 + 0.4;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + i * 1.93);
    ctx.globalAlpha = (1 - dawn) * tw;
    ctx.fillStyle = '#ffeec2';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo (the sun takes its place at dawn).
  const mx = 1135, my = 92 - dawn * 10;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
  halo.addColorStop(0, dawn > 0 ? 'rgba(255,190,90,0.85)' : 'rgba(255,240,190,0.55)');
  halo.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 140, my - 140, 280, 280);
  ctx.fillStyle = dawn > 0 ? '#ffd27a' : '#f7ead0';
  ctx.beginPath(); ctx.arc(mx, my, dawn > 0 ? 46 : 38, 0, Math.PI * 2); ctx.fill();
  if (dawn === 0) {
    ctx.fillStyle = 'rgba(190,175,150,0.5)';
    for (const [dx, dy, r] of [[-12, -6, 7], [10, 12, 5], [16, -14, 4]]) {
      ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawRooftops(ctx, time, dawn);
}

function drawRooftops(ctx, time, dawn) {
  const rand = seeded(777);
  ctx.fillStyle = dawn > 0 ? '#3a2b4d' : '#182452';
  let x = -30;
  const houses = [];
  while (x < W + 40) {
    const w = 110 + rand() * 90;
    const h = 90 + rand() * 80;
    houses.push({ x, w, h });
    x += w + 14;
  }
  for (const house of houses) {
    const top = 470 - house.h;
    ctx.fillRect(house.x, top + 34, house.w, house.h);
    ctx.beginPath(); // pitched tile roof
    ctx.moveTo(house.x - 14, top + 40);
    ctx.lineTo(house.x + house.w / 2, top - 16);
    ctx.lineTo(house.x + house.w + 14, top + 40);
    ctx.closePath(); ctx.fill();
    // Lit windows: neighbours asleep behind warm glass.
    const wrand = seeded(Math.floor(house.x * 7 + house.w));
    for (let i = 0; i < 4; i++) {
      const wx = house.x + 14 + wrand() * (house.w - 40);
      const wy = top + 52 + wrand() * (house.h - 70);
      const lit = wrand() > 0.35;
      ctx.fillStyle = lit ? `rgba(255,${185 + Math.floor(20 * Math.sin(time * 3 + i))},90,0.95)` : 'rgba(70,85,140,0.7)';
      ctx.fillRect(wx, wy, 15, 20);
      ctx.fillStyle = dawn > 0 ? '#3a2b4d' : '#182452';
    }
  }
  // Ground and the guard-post yard.
  ctx.fillStyle = dawn > 0 ? '#4a3350' : '#101a3d';
  ctx.fillRect(0, 468, W, H - 468);
  ctx.fillStyle = 'rgba(255,220,150,0.05)';
  ctx.beginPath(); ctx.ellipse(640, 560, 560, 150, 0, 0, Math.PI * 2); ctx.fill();
}

// A matte blocky villager, drawn from rounded blocks like a clay figure.
export function drawWatchman(ctx, x, y, scale, time, mood = 'ready') {
  const bob = Math.sin(time * 2.2) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  // legs + sarong
  ctx.fillStyle = '#274b73';
  rr(ctx, -30, 58, 24, 52, 7); ctx.fill();
  rr(ctx, 7, 58, 24, 52, 7); ctx.fill();
  ctx.fillStyle = '#1d7a5f';
  rr(ctx, -36, 30, 72, 44, 8); ctx.fill();
  ctx.fillStyle = '#f5b301';
  ctx.fillRect(-36, 44, 72, 6); ctx.fillRect(-36, 58, 72, 6);
  // torso: blue jacket
  ctx.fillStyle = '#2f6fd0';
  rr(ctx, -38, -34, 76, 70, 12); ctx.fill();
  ctx.fillStyle = '#24579f';
  rr(ctx, -6, -34, 12, 70, 5); ctx.fill();
  // arms: one holds the kentongan beater up, ready to strike
  ctx.fillStyle = '#2f6fd0';
  ctx.save(); ctx.translate(-36, -24); ctx.rotate(0.5); rr(ctx, -11, 0, 22, 58, 10); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(36, -24); ctx.rotate(mood === 'strike' ? -2.2 : -0.9);
  rr(ctx, -11, 0, 22, 58, 10); ctx.fill();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(0, 60, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(6, 96); ctx.stroke();
  ctx.fillStyle = '#a96f35'; ctx.beginPath(); ctx.arc(7, 100, 10, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(-52, 30, 12, 0, Math.PI * 2); ctx.fill();
  // head: blocky, black hair, determined eyes
  ctx.fillStyle = '#f2c79b';
  rr(ctx, -30, -96, 60, 64, 14); ctx.fill();
  ctx.fillStyle = '#191919';
  rr(ctx, -31, -100, 62, 26, 12); ctx.fill();
  ctx.fillRect(-31, -82, 8, 20); ctx.fillRect(23, -82, 8, 20);
  ctx.fillStyle = '#191919';
  const blink = Math.sin(time * 0.9) > 0.985;
  if (blink) { ctx.fillRect(-19, -58, 12, 3); ctx.fillRect(8, -58, 12, 3); }
  else {
    ctx.beginPath(); ctx.arc(-13, -58, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -58, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#191919'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-20, -70); ctx.lineTo(-6, -66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(21, -70); ctx.lineTo(7, -66); ctx.stroke();
  ctx.beginPath();
  if (mood === 'hurt') ctx.arc(0, -38, 8, Math.PI * 1.15, Math.PI * 1.85);
  else if (mood === 'win') ctx.arc(0, -46, 11, Math.PI * 0.15, Math.PI * 0.85);
  else { ctx.moveTo(-8, -42); ctx.lineTo(9, -42); }
  ctx.stroke();
  // red headband of the ronda
  ctx.fillStyle = '#e5484d';
  ctx.fillRect(-31, -80, 62, 9);
  ctx.restore();
}

// The Bayangan Malam: a tall matte shadow with ember eyes and long claws.
export function drawShadow(ctx, x, y, scale, time, mood = 'lurk') {
  const sway = Math.sin(time * 1.4) * 6;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.scale(scale, scale);
  const body = ctx.createLinearGradient(0, -150, 0, 130);
  body.addColorStop(0, '#39406e'); body.addColorStop(1, 'rgba(30,34,72,0.55)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-52, 128);
  ctx.quadraticCurveTo(-66, -40, -40, -108);
  ctx.quadraticCurveTo(-20, -152, 4, -154);
  ctx.quadraticCurveTo(40, -150, 50, -100);
  ctx.quadraticCurveTo(68, -30, 54, 128);
  for (let i = 0; i < 6; i++) { // tattered hem
    const hx = 54 - i * 18;
    ctx.lineTo(hx - 9, 104 + (i % 2) * 16);
    ctx.lineTo(hx - 18, 128);
  }
  ctx.closePath(); ctx.fill();
  // long arms with claws
  ctx.strokeStyle = '#39406e'; ctx.lineWidth = 24; ctx.lineCap = 'round';
  const reach = mood === 'strike' ? 26 : 0;
  ctx.beginPath(); ctx.moveTo(-46, -70); ctx.quadraticCurveTo(-92, -10, -84 - reach, 62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(48, -70); ctx.quadraticCurveTo(94, -16, 86 + reach, 56); ctx.stroke();
  ctx.strokeStyle = '#cfd8ff'; ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(side * (86 + reach) + i * 9, 60);
      ctx.lineTo(side * (92 + reach) + i * 13, 92);
      ctx.stroke();
    }
  }
  // ember eyes + grin
  const glow = 0.75 + 0.25 * Math.sin(time * 3.1);
  ctx.fillStyle = `rgba(255,${120 + Math.floor(60 * glow)},40,1)`;
  ctx.shadowColor = '#ff7a28'; ctx.shadowBlur = 18 * glow;
  ctx.beginPath(); ctx.ellipse(-17, -112, 8, 11, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(19, -112, 8, 11, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,150,60,0.9)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(1, -84, 24, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
  ctx.fillStyle = '#e8ecff';
  for (let i = 0; i < 5; i++) {
    const tx = -16 + i * 8;
    ctx.beginPath(); ctx.moveTo(tx, -72); ctx.lineTo(tx + 4, -60); ctx.lineTo(tx + 8, -72); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// The kentongan: a hollow log drum hanging from the guard-post beam.
export function drawKentongan(ctx, x, y, scale, time, alarm) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const swing = Math.sin(time * (1.2 + alarm * 0.22)) * (0.03 + alarm * 0.008);
  ctx.rotate(swing);
  ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(0, -62); ctx.stroke();
  const logGrad = ctx.createLinearGradient(-34, 0, 34, 0);
  logGrad.addColorStop(0, '#7c4f21'); logGrad.addColorStop(0.45, '#b57e3a'); logGrad.addColorStop(1, '#6e451d');
  ctx.fillStyle = logGrad;
  rr(ctx, -34, -64, 68, 138, 30); ctx.fill();
  ctx.fillStyle = '#3d2712'; // the hollow slit that makes it sing
  rr(ctx, -9, -34, 18, 76, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(61,39,18,0.65)'; ctx.lineWidth = 3;
  for (const yy of [-46, 52]) { ctx.beginPath(); ctx.moveTo(-32, yy); ctx.lineTo(32, yy); ctx.stroke(); }
  ctx.fillStyle = '#e5484d';
  ctx.fillRect(-34, -64, 68, 10);
  ctx.restore();
}

function drawLamp(ctx, x, y, time, scale = 1) {
  const flicker = 0.85 + 0.15 * Math.sin(time * 11) * Math.sin(time * 5.3);
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 120 * scale);
  glow.addColorStop(0, `rgba(255,190,80,${0.5 * flicker})`);
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 130 * scale, y - 130 * scale, 260 * scale, 260 * scale);
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = '#5a3d1c'; rr(ctx, -16, 16, 32, 12, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,225,160,0.85)'; rr(ctx, -13, -22, 26, 40, 9); ctx.fill();
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath();
  ctx.moveTo(0, -16 - 6 * flicker);
  ctx.quadraticCurveTo(8, -2, 4, 10);
  ctx.quadraticCurveTo(0, 15, -4, 10);
  ctx.quadraticCurveTo(-8, -2, 0, -16 - 6 * flicker);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.ellipse(0, 4, 3.4, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Little pictograms printed on each card, drawn in the suit colour.
function drawCardIcon(ctx, icon, x, y, s, colour) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = colour; ctx.fillStyle = colour; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (icon === 'kentongan' || icon === 'kentongan3') {
    rr(ctx, -16, -30, 32, 62, 15); ctx.fill();
    ctx.fillStyle = PAPER; rr(ctx, -4.5, -14, 9, 34, 4); ctx.fill();
    ctx.strokeStyle = colour;
    const arcs = icon === 'kentongan3' ? 3 : 2;
    for (let i = 0; i < arcs; i++) {
      ctx.beginPath(); ctx.arc(0, 0, 30 + i * 11, -0.7, 0.7); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 30 + i * 11, Math.PI - 0.7, Math.PI + 0.7); ctx.stroke();
    }
  } else if (icon === 'shout') {
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 ? 20 : 38;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAPER; text(ctx, '!', 0, 2, 42, PAPER);
  } else if (icon === 'torch') {
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-6, 34); ctx.lineTo(2, -4); ctx.stroke();
    ctx.fillStyle = '#ff8a2a';
    ctx.beginPath(); ctx.moveTo(4, -40); ctx.quadraticCurveTo(24, -14, 12, 2);
    ctx.quadraticCurveTo(2, 12, -8, 0); ctx.quadraticCurveTo(-16, -18, 4, -40); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.ellipse(3, -12, 7, 13, 0, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'sarong') {
    rr(ctx, -30, -26, 60, 54, 8); ctx.fill();
    ctx.fillStyle = PAPER;
    for (const yy of [-12, 2, 16]) ctx.fillRect(-30, yy, 60, 6);
    ctx.fillStyle = colour;
    for (const xx of [-18, 0, 18]) ctx.fillRect(xx - 3, -26, 6, 54);
  } else if (icon === 'post') {
    ctx.fillRect(-5, -6, 10, 40);
    ctx.beginPath(); ctx.moveTo(-38, -8); ctx.lineTo(0, -38); ctx.lineTo(38, -8); ctx.closePath(); ctx.fill();
    ctx.fillRect(-26, 32, 52, 7);
    ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.arc(0, 12, 8, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'torchlight') {
    ctx.save(); ctx.rotate(-0.6);
    rr(ctx, -10, -6, 20, 38, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,210,62,0.85)';
    ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(10, -6); ctx.lineTo(26, -46); ctx.lineTo(-26, -46); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (icon === 'coffee') {
    rr(ctx, -24, -14, 44, 34, 6); ctx.fill();
    ctx.beginPath(); ctx.arc(26, 3, 11, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = colour; ctx.lineWidth = 4;
    for (const dx of [-10, 4]) {
      ctx.beginPath(); ctx.moveTo(dx, -24);
      ctx.quadraticCurveTo(dx - 6, -34, dx, -44); ctx.stroke();
    }
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.ellipse(-2, -13, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'run') {
    ctx.beginPath(); ctx.arc(14, -30, 9, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(10, -20); ctx.lineTo(-2, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(-24, 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(16, 16); ctx.lineTo(14, 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(-16, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(26, -2); ctx.stroke();
    ctx.lineWidth = 4;
    for (const yy of [-16, -2, 12]) { ctx.beginPath(); ctx.moveTo(-44, yy); ctx.lineTo(-28, yy); ctx.stroke(); }
  } else if (icon === 'rice') {
    ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(32, 22); ctx.lineTo(-32, 22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PAPER; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-18, 2); ctx.lineTo(18, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -16); ctx.lineTo(10, -16); ctx.stroke();
    ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.arc(0, -38, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export const CARD_W = 148;
export const CARD_H = 208;

// One face-up card. `dim` greys a card the player cannot afford this turn.
export function drawCard(ctx, cardId, x, y, opts = {}) {
  const card = CARDS[cardId];
  const suit = SUITS[card.suit];
  const scale = opts.scale || 1;
  const w = CARD_W * scale, h = CARD_H * scale;
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);
  if (opts.glow) { ctx.shadowColor = '#ffd23e'; ctx.shadowBlur = 26; }
  ctx.fillStyle = 'rgba(5,8,25,0.45)';
  rr(ctx, -w / 2 + 4, -h / 2 + 8, w, h, 16 * scale); ctx.fill();
  ctx.shadowBlur = 0;
  const face = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  face.addColorStop(0, '#fffaf0'); face.addColorStop(1, '#f3e3bd');
  ctx.fillStyle = face;
  rr(ctx, -w / 2, -h / 2, w, h, 16 * scale); ctx.fill();
  ctx.lineWidth = 3.5 * scale; ctx.strokeStyle = suit.dark;
  rr(ctx, -w / 2, -h / 2, w, h, 16 * scale); ctx.stroke();
  // suit banner
  ctx.fillStyle = suit.colour;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 3, -h / 2 + 44 * scale);
  ctx.lineTo(-w / 2 + 3, -h / 2 + 16 * scale);
  ctx.quadraticCurveTo(-w / 2 + 3, -h / 2 + 3, -w / 2 + 16 * scale, -h / 2 + 3);
  ctx.lineTo(w / 2 - 16 * scale, -h / 2 + 3);
  ctx.quadraticCurveTo(w / 2 - 3, -h / 2 + 3, w / 2 - 3, -h / 2 + 16 * scale);
  ctx.lineTo(w / 2 - 3, -h / 2 + 44 * scale);
  ctx.closePath(); ctx.fill();
  text(ctx, suit.glyph, w / 2 - 20 * scale, -h / 2 + 24 * scale, 24 * scale, '#ffffff');
  // cost orb
  ctx.fillStyle = '#173a7d';
  ctx.beginPath(); ctx.arc(-w / 2 + 24 * scale, -h / 2 + 24 * scale, 19 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3 * scale; ctx.strokeStyle = '#ffd23e'; ctx.stroke();
  text(ctx, String(card.cost), -w / 2 + 24 * scale, -h / 2 + 25 * scale, 26 * scale, '#ffffff');
  // name (two lines max) + english subtitle
  const words = card.name.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > 13 && line) { lines.push(line); line = word; }
    else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) =>
    text(ctx, l, 6 * scale, -h / 2 + (57 + i * 19) * scale, 17 * scale, '#241a3d'));
  text(ctx, card.sub, 0, -h / 2 + (57 + Math.min(lines.length, 2) * 19) * scale, 12 * scale, '#7a6a4d', 'center', 700);
  // icon medallion
  ctx.fillStyle = 'rgba(36,26,61,0.08)';
  ctx.beginPath(); ctx.arc(0, 27 * scale, 31 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = suit.colour; ctx.lineWidth = 2.5 * scale; ctx.stroke();
  drawCardIcon(ctx, card.icon, 0, 27 * scale, 0.68 * scale, suit.dark);
  // rules text
  card.text.split('\n').forEach((l, i) =>
    text(ctx, l, -15 * scale, h / 2 - (48 - i * 16) * scale, 13.5 * scale, '#33264f', 'center', 750));
  // big value badge, bottom corner: damage, block or heal at a glance
  const value = card.hits ? `${card.hits.length}×${card.hits[0]}`
    : card.shout ? '4+A'
    : card.damage ? String(card.damage)
    : card.block ? String(card.block)
    : card.heal ? `+${card.heal}` : '';
  if (value) {
    ctx.fillStyle = suit.colour;
    ctx.beginPath(); ctx.arc(w / 2 - 24 * scale, h / 2 - 24 * scale, 21 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3 * scale; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(ctx, value, w / 2 - 24 * scale, h / 2 - 23 * scale, (value.length > 2 ? 17 : 23) * scale, '#ffffff');
  }
  text(ctx, suit.label, -w / 2 + 14 * scale, h / 2 - 16 * scale, 11 * scale, suit.dark, 'left', 900);
  if (opts.dim) {
    ctx.fillStyle = 'rgba(16,18,44,0.55)';
    rr(ctx, -w / 2, -h / 2, w, h, 16 * scale); ctx.fill();
  }
  ctx.restore();
}

// A face-down card back: woven mat pattern with a kentongan crest.
export function drawCardBack(ctx, x, y, scale = 1, angle = 0, shadowy = false) {
  const w = CARD_W * scale, h = CARD_H * scale;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(5,8,25,0.45)';
  rr(ctx, -w / 2 + 3, -h / 2 + 6, w, h, 16 * scale); ctx.fill();
  const grad = ctx.createLinearGradient(0, -h / 2, w / 2, h / 2);
  if (shadowy) { grad.addColorStop(0, '#2a2f57'); grad.addColorStop(1, '#141836'); }
  else { grad.addColorStop(0, '#b03a3a'); grad.addColorStop(1, '#7c2323'); }
  ctx.fillStyle = grad;
  rr(ctx, -w / 2, -h / 2, w, h, 16 * scale); ctx.fill();
  ctx.lineWidth = 3 * scale; ctx.strokeStyle = shadowy ? '#4a548f' : '#f5b301';
  rr(ctx, -w / 2, -h / 2, w, h, 16 * scale); ctx.stroke();
  ctx.strokeStyle = shadowy ? 'rgba(150,165,230,0.35)' : 'rgba(255,210,120,0.4)';
  ctx.lineWidth = 2 * scale;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i * 22 * scale - h / 2, -h / 2 + 8 * scale); ctx.lineTo(i * 22 * scale + h / 2, h / 2 - 8 * scale); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i * 22 * scale + h / 2, -h / 2 + 8 * scale); ctx.lineTo(i * 22 * scale - h / 2, h / 2 - 8 * scale); ctx.stroke();
  }
  ctx.fillStyle = shadowy ? '#1b2047' : '#8f2b2b';
  ctx.beginPath(); ctx.arc(0, 0, 38 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = shadowy ? '#8fa2e8' : '#ffd23e'; ctx.lineWidth = 3 * scale; ctx.stroke();
  drawCardIcon(ctx, 'kentongan', 0, 0, 0.8 * scale, shadowy ? '#aebdf2' : '#ffd23e');
  ctx.restore();
}

function drawHpBar(ctx, x, y, w, hp, maxHp, colour) {
  ctx.fillStyle = 'rgba(8,10,32,0.8)';
  rr(ctx, x, y, w, 26, 13); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, colour); grad.addColorStop(1, '#ffd23e');
    ctx.fillStyle = grad;
    rr(ctx, x + 3, y + 3, Math.max(20, (w - 6) * frac), 20, 10); ctx.fill();
  }
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,246,224,0.7)';
  rr(ctx, x, y, w, 26, 13); ctx.stroke();
  text(ctx, `♥ ${hp} / ${maxHp}`, x + w / 2, y + 14, 18, '#ffffff');
}

function drawPanel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(13,17,46,${alpha})`;
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(245,177,1,0.55)';
  rr(ctx, x, y, w, h, 16); ctx.stroke();
}

// Where the player's hand sits; main.js hit-tests clicks against the same rects.
export function handLayout(state, view) {
  const n = state.hand.length;
  const spacing = n <= 5 ? 158 : Math.max(104, 760 / n);
  const startX = 640 - ((n - 1) * spacing) / 2;
  return state.hand.map((id, i) => {
    const lift = view.hover === i && state.phase === 'player' ? 34 : 0;
    return {
      id, index: i,
      x: startX + i * spacing,
      y: 592 - lift + Math.abs(i - (n - 1) / 2) * 7,
      angle: (i - (n - 1) / 2) * 0.045,
      w: CARD_W, h: CARD_H,
    };
  });
}

export function endTurnRect() { return { x: 1072, y: 560, w: 178, h: 76 }; }
export function startRect() { return { x: 490, y: 628, w: 300, h: 68 }; }

function drawButton(ctx, rect, label, sub, hot) {
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  grad.addColorStop(0, hot ? '#ffb02e' : '#e5484d');
  grad.addColorStop(1, hot ? '#e5484d' : '#a11f28');
  ctx.fillStyle = 'rgba(5,8,25,0.5)';
  rr(ctx, rect.x + 3, rect.y + 6, rect.w, rect.h, 18); ctx.fill();
  ctx.fillStyle = grad;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 18); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffd23e';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 18); ctx.stroke();
  outlinedText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 11 : 0), 27, '#ffffff', '#5c0f16', 5);
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 19, 15, '#ffe9b8');
}

// The alarm meter: eleven pips around the kentongan, filling as beats land.
function drawAlarmMeter(ctx, state, time) {
  const cx = 640, cy = 300;
  drawKentongan(ctx, cx, cy + 6, 0.92, time, state.alarm);
  for (let i = 0; i < ALARM_MAX; i++) {
    const a = Math.PI * (1 - i / (ALARM_MAX - 1));
    const px = cx + Math.cos(a) * 132;
    const py = cy - 8 - Math.sin(a) * 128;
    const lit = i < state.alarm;
    ctx.fillStyle = lit ? (i >= 7 ? '#ff5a3c' : '#ffd23e') : 'rgba(160,175,230,0.28)';
    if (lit) { ctx.shadowColor = '#ffb02e'; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.arc(px, py, lit ? 13 : 10, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    text(ctx, String(i + 1), px, py + 1, 13, lit ? '#5c2e00' : 'rgba(220,228,255,0.75)');
  }
  const label = state.alarm >= 8 ? 'ALARM — SHOUT NOW!' : 'ALARM';
  outlinedText(ctx, `${label}  ${state.alarm} / ${ALARM_MAX}`, cx, cy + 128, 25,
    state.alarm >= 8 ? '#ff8a5c' : '#ffd23e', '#1a1033', 6);
}

function drawIntentBadge(ctx, state, time) {
  const move = state.intent;
  if (!move || state.phase === 'won' || state.phase === 'lost') return;
  const x = 902, y = 118;
  const pulse = 1 + Math.sin(time * 4) * 0.03;
  ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse); ctx.translate(-x, -y);
  drawPanel(ctx, x - 128, y - 40, 256, 80, 0.88);
  text(ctx, 'IT PLANS', x, y - 24, 14, '#9db8e8', 'center', 900);
  text(ctx, `${move.glyph} ${move.name}`, x, y + 1, 21, move.colour);
  const detail = move.kind === 'attack' ? `${move.value} damage incoming`
    : move.kind === 'block' ? `gains ${move.value} Block`
    : move.kind === 'drain' ? 'steals Semangat, Alarm −2'
    : `heals ${move.value} HP`;
  text(ctx, detail, x, y + 25, 15.5, INK, 'center', 700);
  ctx.restore();
}

function drawEnemyHand(ctx, state, time) {
  const n = state.enemyHand.length;
  text(ctx, state.revealed ? 'ITS HAND — REVEALED!' : 'ITS HAND', 448, 44, 15, '#9db8e8', 'center', 900);
  state.enemyHand.forEach((moveId, i) => {
    const x = 448 + (i - (n - 1) / 2) * 86;
    const y = 118 + Math.abs(i - (n - 1) / 2) * 5;
    const angle = (i - (n - 1) / 2) * 0.07;
    if (state.revealed) {
      const move = ENEMY_MOVES[moveId];
      ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
      ctx.fillStyle = '#fdf3d8';
      rr(ctx, -40, -56, 80, 112, 11); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = move.colour;
      rr(ctx, -40, -56, 80, 112, 11); ctx.stroke();
      text(ctx, move.glyph, 0, -34, 30, move.colour);
      text(ctx, String(move.value), 0, 2, 34, '#241a3d');
      const words = move.name.split(' ');
      words.forEach((word, wi) => text(ctx, word, 0, 30 + wi * 16, 12.5, '#5a4a78', 'center', 800));
      ctx.restore();
    } else {
      drawCardBack(ctx, x, y, 0.54, angle, true);
    }
  });
  void time;
}

function drawTableScene(ctx, state, view) {
  const time = view.time;
  drawNightSky(ctx, time);
  // wooden guard-post table across the middle
  const table = ctx.createLinearGradient(0, 380, 0, 520);
  table.addColorStop(0, '#8a5a2b'); table.addColorStop(1, '#5f3c1a');
  ctx.fillStyle = table;
  ctx.beginPath();
  ctx.moveTo(60, 470); ctx.lineTo(1220, 470); ctx.lineTo(1280, 560); ctx.lineTo(0, 560);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(46,28,10,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(30, 486 + i * 17); ctx.lineTo(1250, 486 + i * 17); ctx.stroke();
  }
  ctx.fillStyle = '#c73e3e'; // woven mat runner
  ctx.beginPath();
  ctx.moveTo(330, 470); ctx.lineTo(950, 470); ctx.lineTo(990, 548); ctx.lineTo(290, 548);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.6)'; ctx.lineWidth = 3;
  ctx.stroke();
  drawLamp(ctx, 150, 428, time, 1.05);
  drawLamp(ctx, 1146, 428, time + 2, 0.9);

  // header: turn + score
  drawPanel(ctx, 24, 20, 218, 62, 0.72);
  text(ctx, `TURN ${state.turn}`, 133, 40, 21, '#ffd23e');
  text(ctx, `Score ${state.score}`, 133, 65, 16.5, INK, 'center', 700);

  // enemy panel + figure
  drawPanel(ctx, 24, 96, 252, 118, 0.8);
  text(ctx, 'BAYANGAN MALAM', 150, 118, 20, '#ffb3ab');
  text(ctx, 'the Night Shadow', 150, 140, 14.5, '#9db8e8', 'center', 700);
  drawHpBar(ctx, 40, 152, 220, state.enemy.hp, state.enemy.maxHp, '#e5484d');
  const enemyStatus = [
    state.enemy.block ? `⛨ Block ${state.enemy.block}` : '',
    state.enemy.burnTurns ? `🔥 Burn ${state.enemy.burn}` : '',
    state.enemy.stunned ? '💫 Stunned' : '',
  ].filter(Boolean).join('   ');
  if (enemyStatus) text(ctx, enemyStatus, 150, 198, 16, '#ffd9a8');

  drawEnemyHand(ctx, state, time);
  drawIntentBadge(ctx, state, time);
  const shadowMood = view.shadowMood || 'lurk';
  drawShadow(ctx, 902, 316, 1.02, time, shadowMood);
  drawWatchman(ctx, 352, 330, 0.98, time, view.watchMood || 'ready');
  drawAlarmMeter(ctx, state, time);

  // battle log
  drawPanel(ctx, 1010, 196, 248, 160, 0.72);
  text(ctx, 'RONDA LOG', 1134, 216, 14, '#ffd23e', 'center', 900);
  const recent = state.log.slice(-4);
  let logY = 242;
  recent.forEach((line, i) => {
    const words = line.split(' ');
    const lines = [];
    let cur = '';
    for (const word of words) {
      if ((cur + ' ' + word).length > 27 && cur) { lines.push(cur); cur = word; }
      else cur = (cur + ' ' + word).trim();
    }
    if (cur) lines.push(cur);
    for (const l of lines.slice(0, 2)) {
      if (logY > 344) break;
      text(ctx, l, 1026, logY, 13.5, i === recent.length - 1 ? INK : 'rgba(255,246,224,0.62)', 'left', 650);
      logY += 16;
    }
    logY += 5;
  });

  // player panel: HP, block, Semangat orbs
  drawPanel(ctx, 24, 356, 252, 108, 0.8);
  text(ctx, 'PETUGAS RONDA', 150, 376, 19, '#a8e6b0');
  text(ctx, 'you, the night watch', 150, 396, 14, '#9db8e8', 'center', 700);
  drawHpBar(ctx, 40, 406, 220, state.player.hp, state.player.maxHp, '#46c26a');
  if (state.player.block) text(ctx, `⛨ Block ${state.player.block}`, 150, 448, 16, '#a8d8ff');

  // deck + discard piles
  drawCardBack(ctx, 84, 612, 0.62, -0.06);
  text(ctx, `DECK ${state.deck.length}`, 84, 694, 15, INK);
  if (state.discard.length) {
    drawCard(ctx, state.discard[state.discard.length - 1], 196, 612, { scale: 0.62, angle: 0.05, dim: true });
  } else {
    ctx.strokeStyle = 'rgba(255,246,224,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
    rr(ctx, 196 - 46, 612 - 65, 92, 130, 12); ctx.stroke(); ctx.setLineDash([]);
  }
  text(ctx, `DISCARD ${state.discard.length}`, 196, 694, 15, INK);

  // Semangat orbs above the hand
  const orbs = Math.max(state.player.maxEnergy, state.player.energy);
  for (let i = 0; i < orbs; i++) {
    const x = 640 + (i - (orbs - 1) / 2) * 52;
    const lit = i < state.player.energy;
    ctx.fillStyle = lit ? '#ffd23e' : 'rgba(160,175,230,0.25)';
    if (lit) { ctx.shadowColor = '#ffb02e'; ctx.shadowBlur = 16; }
    ctx.beginPath(); ctx.arc(x, 458, 18, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    text(ctx, '☕', x, 459, 18, '#5c2e00');
  }
  text(ctx, 'SEMANGAT', 640 + (orbs / 2) * 52 + 62, 459, 14, '#ffd9a8', 'center', 900);

  // the hand itself
  for (const slot of handLayout(state, view)) {
    const card = CARDS[slot.id];
    const affordable = state.phase === 'player' && card.cost <= state.player.energy;
    drawCard(ctx, slot.id, slot.x, slot.y, {
      angle: slot.angle,
      dim: !affordable,
      glow: view.hover === slot.index && affordable,
      key: String(slot.index + 1),
    });
  }

  if (state.phase === 'player') {
    drawButton(ctx, endTurnRect(), 'END TURN', 'press E', view.hoverEnd);
  } else if (state.phase === 'enemy') {
    drawPanel(ctx, 1072, 560, 178, 76, 0.85);
    text(ctx, 'SHADOW ACTS…', 1161, 598, 19, '#ffb3ab');
  }
  text(ctx, '1–5 play · E end · M mute', 1161, 660, 14.5, 'rgba(255,246,224,0.8)', 'center', 650);
}

function drawTitleScene(ctx, state, view) {
  const time = view.time;
  drawNightSky(ctx, time);
  drawLamp(ctx, 120, 470, time, 1.3);
  drawLamp(ctx, 1160, 470, time + 2, 1.3);
  drawWatchman(ctx, 215, 360, 1.25, time, 'strike');
  drawShadow(ctx, 1065, 340, 1.3, time, 'lurk');
  drawKentongan(ctx, 640, 118, 0.72, time, 6);

  outlinedText(ctx, 'KENTONGAN', 640, 238, 92, '#ffd23e', '#3d1503', 13);
  outlinedText(ctx, 'CLASH', 640, 322, 92, '#ff6b4a', '#3d1503', 13);
  text(ctx, 'A kampung night-watch card duel', 640, 382, 27, INK, 'center', 750);
  text(ctx, 'Beat the kentongan to Alarm 11 and wake the whole village —', 640, 418, 20, 'rgba(255,246,224,0.92)', 'center', 650);
  text(ctx, 'or shout “MALING!” at Alarm 8+ for double damage.', 640, 444, 20, 'rgba(255,246,224,0.92)', 'center', 650);

  // a fan of real cards under the title
  const fan = ['pukul', 'sarung', 'teriak', 'kopi', 'obor'];
  fan.forEach((id, i) => {
    drawCard(ctx, id, 640 + (i - 2) * 128, 542 + Math.abs(i - 2) * 12,
      { scale: 0.62, angle: (i - 2) * 0.13 });
  });
  drawButton(ctx, startRect(), '▶  START THE RONDA', 'click or press Enter', view.hoverStart);
  void state;
}

function drawEndScene(ctx, state, view, won) {
  const time = view.time;
  drawNightSky(ctx, time, won ? 1 : 0);
  if (won) {
    drawWatchman(ctx, 430, 380, 1.35, time, 'win');
    drawKentongan(ctx, 640, 300, 1.15, time, 11);
    drawWatchman(ctx, 850, 390, 1.1, time + 1, 'win');
    outlinedText(ctx, 'KAMPUNG AMAN!', 640, 128, 76, '#ffd23e', '#3d1503', 12);
    text(ctx, 'The village is safe — the Bayangan Malam is gone with the dawn.', 640, 182, 23, INK, 'center', 750);
  } else {
    drawShadow(ctx, 640, 330, 1.7, time, 'strike');
    drawLamp(ctx, 300, 540, time, 0.7);
    outlinedText(ctx, 'MALAM MENANG…', 640, 118, 72, '#ff6b4a', '#1a0b2e', 12);
    text(ctx, 'The night wins this time. The lamp gutters out over the pos ronda.', 640, 172, 23, INK, 'center', 750);
  }
  drawPanel(ctx, 440, 470, 400, 118, 0.85);
  text(ctx, won ? '★ VICTORY ★' : '✚ DEFEAT ✚', 640, 498, 24, won ? '#ffd23e' : '#ffb3ab');
  text(ctx, `Score ${state.score}   ·   Turns ${state.turn}   ·   Your HP ${state.player.hp}/${state.player.maxHp}`, 640, 532, 19, INK, 'center', 700);
  text(ctx, won ? 'Eleven beats, one safe village. Sleep well, ronda.' : 'Beat the kentongan earlier — Alarm is your second weapon.', 640, 560, 16.5, 'rgba(255,246,224,0.85)', 'center', 650);
  drawButton(ctx, startRect(), '↻  PLAY AGAIN', 'click or press Enter', view.hoverStart);
}

// Floating damage numbers, banners and particles the main loop feeds us.
function drawEffects(ctx, view) {
  for (const f of view.floaters || []) {
    const alpha = Math.max(0, 1 - f.t / f.life);
    ctx.globalAlpha = alpha;
    outlinedText(ctx, f.text, f.x, f.y - f.t * 56, f.size || 34, f.colour, '#1a1033', 6);
    ctx.globalAlpha = 1;
  }
  for (const p of view.particles || []) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x + p.vx * p.t, p.y + p.vy * p.t + 130 * p.t * p.t, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (view.playedAnim) {
    const a = view.playedAnim;
    const t = Math.min(1, a.t / 0.55);
    const ease = 1 - Math.pow(1 - t, 3);
    const x = a.fromX + (640 - a.fromX) * ease;
    const y = a.fromY + (330 - a.fromY) * ease - Math.sin(t * Math.PI) * 60;
    ctx.globalAlpha = a.t > 0.85 ? Math.max(0, 1 - (a.t - 0.85) / 0.3) : 1;
    drawCard(ctx, a.card, x, y, { scale: 0.72 + ease * 0.34, angle: (1 - ease) * 0.2, glow: true });
    ctx.globalAlpha = 1;
  }
  if (view.banner && view.banner.t < 1.6) {
    const b = view.banner;
    const alpha = b.t < 0.18 ? b.t / 0.18 : Math.max(0, 1 - (b.t - 1.15) / 0.45);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(10,12,38,0.55)';
    ctx.fillRect(0, 258, W, 104);
    outlinedText(ctx, b.text, 640, 312, b.size || 54, b.colour || '#ffd23e', '#1a1033', 9);
    ctx.globalAlpha = 1;
  }
}

export function drawScene(ctx, state, view) {
  ctx.save();
  if (view.shake > 0) {
    const s = view.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  if (state.phase === 'title') drawTitleScene(ctx, state, view);
  else if (state.phase === 'won') drawEndScene(ctx, state, view, true);
  else if (state.phase === 'lost') drawEndScene(ctx, state, view, false);
  else drawTableScene(ctx, state, view);
  drawEffects(ctx, view);
  ctx.restore();
}
