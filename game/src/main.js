// Ember Clash — game loop and screens. One job: own the screen flow
// (title → character select → fight → winner), wire input, the CPU brain
// and the match together, and run the deterministic ?shot= scenes for
// screenshots. The fight itself lives in world.js, the drawing in
// render.js, the fighters in fighter.js.
import { FIGHTERS, ARENAS, DIFFICULTIES, fighterById, arenaById } from './config.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { SoundBank } from './audio.js';
import { Match, PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { CpuBrain } from './ai.js';
import { drawScreen, SCREEN_TITLE, SCREEN_SELECT, SCREEN_PLAY } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
input.attach(canvas);
const sounds = new SoundBank();

const state = {
  screen: SCREEN_TITLE,
  match: null,
  selection: { p1: 'kira', p2: 'taro', arena: 'rooftop', mode: 'versus' },
  picking: 'p1', // which side the next fighter click picks for
  cpu: null,
  mouse: { x: 0, y: 0 },
};

function startMatch() {
  const sel = state.selection;
  const f1 = fighterById(sel.p1);
  const f2 = fighterById(sel.p2);
  const arena = arenaById(sel.arena);
  state.match = new Match(f1, f2, arena, sounds);
  state.cpu = sel.mode.startsWith('cpu-') ? new CpuBrain(DIFFICULTIES.find((d) => `cpu-${d.id}` === sel.mode) ?? DIFFICULTIES[1], 987654) : null;
  state.screen = SCREEN_PLAY;
  sounds.roundStart();
}

function pointIn(x, y, rx, ry, rw, rh) {
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}

function handleTitleClick(click) {
  if (pointIn(click.x, click.y, 490, 420, 300, 60)) {
    sounds.select();
    state.screen = SCREEN_SELECT;
  }
}

function handleSelectClick(click) {
  // Fighter cards: P1 picks first, then P2; clicking a picked card again
  // re-picks it for the other side.
  FIGHTERS.forEach((f, i) => {
    const x = 60 + i * 300;
    if (pointIn(click.x, click.y, x, 130, 270, 300)) {
      if (state.picking === 'p1') {
        state.selection.p1 = f.id;
        state.picking = 'p2';
      } else {
        state.selection.p2 = f.id;
        state.picking = 'p1';
      }
      sounds.select();
    }
  });
  ARENAS.forEach((a, i) => {
    if (pointIn(click.x, click.y, 260 + i * 260, 495, 230, 44)) {
      state.selection.arena = a.id;
      sounds.select();
    }
  });
  const modes = [{ id: 'versus' }, ...DIFFICULTIES.map((d) => ({ id: `cpu-${d.id}` }))];
  modes.forEach((m, i) => {
    if (pointIn(click.x, click.y, 140 + i * 250, 592, 230, 44)) {
      state.selection.mode = m.id;
      sounds.select();
    }
  });
  // ENTER / FIGHT lives in the keyboard path; a click on the bottom hint
  // line also starts the fight once both fighters are chosen.
  if (pointIn(click.x, click.y, 0, 660, 1280, 60)) startMatch();
}

function handleSelectKeys() {
  const pressed = input.pressed;
  const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].find((c) => pressed.has(c));
  if (digit) {
    const f = FIGHTERS[Number(digit.slice(-1)) - 1];
    if (state.picking === 'p1') { state.selection.p1 = f.id; state.picking = 'p2'; }
    else { state.selection.p2 = f.id; state.picking = 'p1'; }
    sounds.select();
  }
  if (input.enterPressed) startMatch();
}

function update() {
  const click = input.consumeClick();
  state.mouse = input.mouse;
  if (state.screen === SCREEN_TITLE) {
    if (click) handleTitleClick(click);
    if (input.enterPressed) { sounds.select(); state.screen = SCREEN_SELECT; }
  } else if (state.screen === SCREEN_SELECT) {
    if (click) handleSelectClick(click);
    handleSelectKeys();
  } else if (state.screen === SCREEN_PLAY && state.match) {
    const match = state.match;
    if (match.phase === PHASE_MATCH_END) {
      if (input.enterPressed) {
        state.match = new Match(fighterById(state.selection.p1), fighterById(state.selection.p2), arenaById(state.selection.arena), sounds);
        state.match.resetRound();
      } else if (input.escapePressed) {
        state.screen = SCREEN_TITLE;
        state.match = null;
      }
    } else {
      const in1 = input.player1;
      let in2;
      if (state.cpu) {
        in2 = state.cpu.decide(match.p2, match.p1, match.frame);
        // Merge the CPU plan with nothing from the keyboard: P2 is the CPU.
      } else {
        in2 = input.player2;
      }
      match.step(in1, in2);
    }
    if (input.escapePressed && match.phase !== PHASE_MATCH_END) {
      state.screen = SCREEN_TITLE;
      state.match = null;
    }
  }
  input.endFrame();
}

function frame() {
  if (state.screen === SCREEN_PLAY && state.match) {
    // Sounds unlock on the first gesture; the loop keeps running either way.
    sounds.unlock();
    sounds.resume();
  }
  update();
  drawScreen(ctx, state.screen, state);
  requestAnimationFrame(frame);
}

// Screenshot mode: ?shot=cover|special|select|ko stages a deterministic
// scene from the real match code and holds it frozen on screen.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, sounds);
  state.screen = staged.screen;
  state.match = staged.match;
  state.selection = staged.selection ?? state.selection;
  // Freeze the staged frame: draw it every frame without stepping time,
  // so a headless screenshot always catches the same image.
  drawScreen(ctx, state.screen, state);
  const frozen = () => {
    drawScreen(ctx, state.screen, state);
    requestAnimationFrame(frozen);
  };
  requestAnimationFrame(frozen);
} else {
  requestAnimationFrame(frame);
}
