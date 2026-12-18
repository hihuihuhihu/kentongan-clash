// Kentongan Clash rules engine: pure game state, no drawing and no sound.
// main.js feeds it clicks and keys; render.js reads the state it returns.
// Every action appends to state.events so the table can animate what happened
// (a card flying to the middle, a damage number, the village waking up).

import { CARDS, ENEMY_MOVES, buildDeck, shuffle } from './cards.js';

export const ALARM_MAX = 11;      // eleven beats and the whole kampung wakes
export const HAND_SIZE = 5;
export const BASE_ENERGY = 3;     // Semangat per turn

export function newGame(random = Math.random) {
  const state = {
    random,
    phase: 'title',               // title | player | enemy | won | lost
    turn: 1,
    alarm: 0,
    player: { hp: 32, maxHp: 32, block: 0, energy: BASE_ENERGY, maxEnergy: BASE_ENERGY },
    enemy: { hp: 46, maxHp: 46, block: 0, burn: 0, burnTurns: 0, stunned: false },
    deck: buildDeck(random),
    hand: [],
    discard: [],
    enemyHand: [],                // move ids the shadow is holding (backs up)
    revealed: false,              // Senter Sorot flipped the shadow's hand
    intent: null,                 // the telegraphed next enemy move
    drained: 0,                   // Semangat stolen for next turn
    score: 0,
    log: [],
    events: [],
    lastPlayed: null,
  };
  drawCards(state, HAND_SIZE, true);
  rollEnemyHand(state);
  chooseIntent(state);
  log(state, 'Midnight. The Bayangan Malam slips into the kampung…');
  log(state, 'Beat the kentongan: raise the Alarm to 11!');
  return state;
}

export function startDuel(state) {
  if (state.phase === 'title') state.phase = 'player';
  return state;
}

function log(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

function emit(state, event) { state.events.push(event); }

export function drawCards(state, count, silent = false) {
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffle(state.discard.splice(0), state.random);
      log(state, 'The watch reshuffles its deck.');
    }
    const id = state.deck.pop();
    state.hand.push(id);
    if (!silent) emit(state, { type: 'draw', card: id });
  }
}

function rollEnemyHand(state) {
  const pool = ['cakar', 'cakar', 'lompat', 'kabut', 'bisik', 'pulih'];
  state.enemyHand = [];
  for (let i = 0; i < 4; i++) state.enemyHand.push(pool[Math.floor(state.random() * pool.length)]);
}

// The shadow picks its next move from the hand it holds, favouring a heavy
// pounce when the watch is unguarded and fog or healing when it is hurt.
// The pick is shown to the player: counterplay is the heart of the duel.
export function chooseIntent(state) {
  const e = state.enemy;
  const held = state.enemyHand.length ? state.enemyHand : ['cakar'];
  let pick = held[Math.floor(state.random() * held.length)];
  if (e.hp <= e.maxHp * 0.35 && held.includes('pulih')) pick = 'pulih';
  else if (e.hp <= e.maxHp * 0.5 && held.includes('kabut') && state.random() < 0.6) pick = 'kabut';
  else if (state.player.block === 0 && held.includes('lompat') && state.random() < 0.55) pick = 'lompat';
  else if (state.alarm >= 8 && held.includes('bisik')) pick = 'bisik';
  state.intent = ENEMY_MOVES[pick];
  return state.intent;
}

function damageEnemy(state, amount, source) {
  const e = state.enemy;
  const absorbed = Math.min(e.block, amount);
  e.block -= absorbed;
  const dealt = amount - absorbed;
  e.hp = Math.max(0, e.hp - dealt);
  state.score += dealt * 10;
  emit(state, { type: 'enemyHit', amount: dealt, absorbed, source });
  if (absorbed > 0) log(state, `Fog swallows ${absorbed} of the blow.`);
  if (e.hp <= 0 && state.phase !== 'won') {
    state.phase = 'won';
    state.score += 500 + state.player.hp * 15 + Math.max(0, 12 - state.turn) * 40;
    emit(state, { type: 'won' });
    log(state, 'The shadow breaks apart. The kampung sleeps safe!');
  }
  return dealt;
}

function damagePlayer(state, amount, source) {
  const p = state.player;
  const absorbed = Math.min(p.block, amount);
  p.block -= absorbed;
  const dealt = amount - absorbed;
  p.hp = Math.max(0, p.hp - dealt);
  emit(state, { type: 'playerHit', amount: dealt, absorbed, source });
  if (absorbed > 0) log(state, `Your sarong block absorbs ${absorbed}.`);
  if (p.hp <= 0 && state.phase !== 'lost') {
    state.phase = 'lost';
    emit(state, { type: 'lost' });
    log(state, 'The lamp gutters out. The shadow owns the night…');
  }
  return dealt;
}

// Raising the alarm is the watch's second weapon: at eleven beats the whole
// village pours out with torches — big damage, and the shadow loses its turn.
export function raiseAlarm(state, points) {
  if (points <= 0 || state.phase === 'won' || state.phase === 'lost') return;
  state.alarm = Math.min(ALARM_MAX, state.alarm + points);
  emit(state, { type: 'alarm', value: state.alarm });
  if (state.alarm >= ALARM_MAX) {
    state.alarm = 0;
    state.enemy.stunned = true;
    log(state, 'ELEVEN BEATS! The whole kampung wakes with torches!');
    emit(state, { type: 'villageWakes' });
    damageEnemy(state, 9, 'village');
  }
}

export function canPlay(state, index) {
  if (state.phase !== 'player') return false;
  const card = CARDS[state.hand[index]];
  return !!card && card.cost <= state.player.energy;
}

// Play the card at `index` in hand. Returns true when the card was played.
export function playCard(state, index) {
  if (!canPlay(state, index)) {
    emit(state, { type: 'denied', index });
    return false;
  }
  const [id] = state.hand.splice(index, 1);
  const card = CARDS[id];
  state.player.energy -= card.cost;
  state.lastPlayed = id;
  emit(state, { type: 'play', card: id, index });
  log(state, `You play ${card.name}.`);

  if (card.shout) {
    const base = 4 + state.alarm;
    const doubled = state.alarm >= 8;
    const amount = doubled ? base * 2 : base;
    log(state, doubled
      ? `“MALING!” at Alarm ${state.alarm} — the shout lands for ${amount}!`
      : `“MALING!” — the shout lands for ${amount}.`);
    state.alarm = 0;
    emit(state, { type: 'shout', amount, doubled });
    damageEnemy(state, amount, 'shout');
  }
  if (card.hits) {
    for (const hit of card.hits) {
      if (state.enemy.hp <= 0) break;
      damageEnemy(state, hit, id);
    }
  } else if (card.damage) {
    damageEnemy(state, card.damage, id);
  }
  if (card.burn && state.enemy.hp > 0) {
    state.enemy.burn = card.burn;
    state.enemy.burnTurns = 2;
    log(state, `Torchlight clings to the shadow: burn ${card.burn}.`);
  }
  if (card.block) {
    state.player.block += card.block;
    emit(state, { type: 'block', amount: card.block });
    log(state, `Block +${card.block} (now ${state.player.block}).`);
  }
  if (card.heal) {
    const healed = Math.min(card.heal, state.player.maxHp - state.player.hp);
    state.player.hp += healed;
    emit(state, { type: 'heal', amount: healed });
    log(state, `Warm rice. Heal ${healed} HP.`);
  }
  if (card.energy) {
    state.player.energy += card.energy;
    emit(state, { type: 'energy', amount: card.energy });
  }
  if (card.reveal) {
    state.revealed = true;
    emit(state, { type: 'reveal' });
    log(state, `The flashlight shows its hand: it means to ${state.intent.name}.`);
  }
  if (card.draw) drawCards(state, card.draw);
  if (card.alarm) raiseAlarm(state, card.alarm);

  state.discard.push(id);
  return true;
}

// End the player's turn: the shadow acts on its telegraphed intent, burn
// ticks, then a fresh watch turn begins with new Semangat and a full hand.
export function endTurn(state) {
  if (state.phase !== 'player') return state;
  state.phase = 'enemy';
  emit(state, { type: 'enemyTurn' });
  return state;
}

export function resolveEnemyTurn(state) {
  if (state.phase !== 'enemy') return state;
  const e = state.enemy;
  e.block = 0;

  if (e.burnTurns > 0 && e.hp > 0) {
    e.burnTurns -= 1;
    log(state, `Torch burn sears the shadow for ${e.burn}.`);
    damageEnemy(state, e.burn, 'burn');
    if (state.phase === 'won') return state;
  }

  if (e.stunned) {
    e.stunned = false;
    log(state, 'Blinded by a hundred torches, the shadow cowers!');
    emit(state, { type: 'stunned' });
  } else {
    const move = state.intent || ENEMY_MOVES.cakar;
    emit(state, { type: 'enemyMove', move: move.id });
    const heldAt = state.enemyHand.indexOf(move.id);
    if (heldAt >= 0) state.enemyHand.splice(heldAt, 1);
    if (move.kind === 'attack') {
      log(state, `${move.name}! It strikes for ${move.value}.`);
      damagePlayer(state, move.value, move.id);
    } else if (move.kind === 'block') {
      e.block += move.value;
      log(state, `${move.name}: the shadow hides, Block +${move.value}.`);
      emit(state, { type: 'enemyBlock', amount: move.value });
    } else if (move.kind === 'drain') {
      state.drained += move.value;
      state.alarm = Math.max(0, state.alarm - 2);
      log(state, `${move.name}: drowsiness steals 1 Semangat, Alarm −2.`);
      emit(state, { type: 'drain', amount: move.value });
    } else if (move.kind === 'heal') {
      const healed = Math.min(move.value, e.maxHp - e.hp);
      e.hp += healed;
      log(state, `${move.name}: the shadow knits itself, +${healed} HP.`);
      emit(state, { type: 'enemyHeal', amount: healed });
    }
    if (state.phase === 'lost') return state;
  }

  // A new watch turn: block fades, Semangat refills, hand tops back up.
  state.turn += 1;
  state.player.block = 0;
  state.player.energy = Math.max(1, state.player.maxEnergy - state.drained);
  state.drained = 0;
  state.revealed = false;
  while (state.enemyHand.length < 4) rollEnemyHandTopUp(state);
  chooseIntent(state);
  if (state.hand.length < HAND_SIZE) drawCards(state, HAND_SIZE - state.hand.length);
  state.phase = 'player';
  emit(state, { type: 'playerTurn', turn: state.turn });
  log(state, `Turn ${state.turn}. It plans ${state.intent.name} (${state.intent.value}).`);
  return state;
}

function rollEnemyHandTopUp(state) {
  const pool = ['cakar', 'cakar', 'lompat', 'kabut', 'bisik', 'pulih'];
  state.enemyHand.push(pool[Math.floor(state.random() * pool.length)]);
}

// A compact read of the duel for the status line and the smoke test.
export function describeState(state) {
  return `phase=${state.phase} turn=${state.turn} alarm=${state.alarm} ` +
    `player=${state.player.hp}/${state.player.maxHp} block=${state.player.block} energy=${state.player.energy} ` +
    `enemy=${state.enemy.hp}/${state.enemy.maxHp} hand=${state.hand.join(',')} score=${state.score}`;
}
