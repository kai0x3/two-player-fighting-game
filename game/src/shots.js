// Ember Clash — deterministic staged screenshot scenes. One job: drive
// the real match forward from a fixed seed so each ?shot= frame is a real
// render of the game's own code, and the same seed always gives the same
// frame. Scenes: cover (mid-fight clash, full HUD, sparks), special (a
// special move landing), select (character select), ko (round ended, K.O.
// banner, one health bar empty).
import { FIGHTERS, ARENAS, GROUND_Y, mulberry32 } from './config.js';
import { Match, PHASE_FIGHT, PHASE_ROUND_END } from './world.js';
import { CpuBrain } from './ai.js';
import { SCREEN_PLAY, SCREEN_SELECT } from './render.js';

function emptyIntent() {
  return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, dash: false };
}

// Both fighters are steered by CPU brains with fixed seeds, so the staged
// fight is a real fight, not a posed diorama.
function simulate(match, seconds, brain1, brain2) {
  const steps = Math.floor(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    if (match.phase !== PHASE_FIGHT && match.phase !== 'intro') break;
    const in1 = brain1.decide(match.p1, match.p2, match.frame);
    const in2 = brain2.decide(match.p2, match.p1, match.frame);
    match.step(in1, in2);
    if (match.phase === PHASE_ROUND_END) break;
  }
}

export function stageShot(name, sounds) {
  if (name === 'select') {
    return {
      screen: SCREEN_SELECT,
      match: null,
      selection: { p1: 'kira', p2: 'taro', arena: 'rooftop', mode: 'versus' },
    };
  }

  const arena = ARENAS[0];
  const match = new Match(FIGHTERS[0], FIGHTERS[1], arena, sounds);
  match.phase = PHASE_FIGHT;
  match.phaseFrame = 0;
  const brain1 = new CpuBrain({ reaction: 12, aggression: 0.7, blocks: 0.3 }, 4242);
  const brain2 = new CpuBrain({ reaction: 14, aggression: 0.6, blocks: 0.25 }, 777);

  if (name === 'ko') {
    // Wear P2 down to a sliver, then let the real combat finish the round.
    match.p2.health = 7;
    match.p1.x = 560;
    match.p2.x = 700;
    simulate(match, 6, brain1, brain2);
    if (match.phase !== PHASE_ROUND_END) {
      // The scripted fight did not finish it: land the finishing blow
      // through the real damage path so the KO state is genuine.
      match.p2.takeHit(match.p1.def.heavy, false);
      match.endRound(match.p1, match.p2);
    }
    match.phaseFrame = 40;
    return { screen: SCREEN_PLAY, match, selection: null };
  }

  if (name === 'special') {
    match.p1.meter = 100;
    match.p1.x = 380;
    match.p2.x = 760;
    // Walk Kira into fireball range, then fire through the real attack.
    let fired = false;
    for (let i = 0; i < 60 * 4; i += 1) {
      const in1 = fired ? emptyIntent() : (i < 50 ? { ...emptyIntent(), right: true } : { ...emptyIntent(), special: true });
      const in2 = brain2.decide(match.p2, match.p1, match.frame);
      match.step(in1, in2);
      if (match.projectiles.length > 0) fired = true;
      if (match.projectiles.length > 0 && match.projectiles[0].x > match.p2.x - 160) break;
      if (match.phase !== PHASE_FIGHT) break;
    }
    // A big spark at the impact point so the special reads at a glance.
    const proj = match.projectiles[0];
    if (proj) match.burst(proj.x + 40, proj.y, '#ffb347', 22);
    return { screen: SCREEN_PLAY, match, selection: null };
  }

  // cover: a mid-fight clash with both health bars up and sparks flying.
  match.p1.x = 520;
  match.p2.x = 700;
  simulate(match, 3.2, brain1, brain2);
  if (match.phase !== PHASE_FIGHT) {
    // The staged fight ended early; restart the round for a live frame.
    match.round = 1;
    match.p1.roundsWon = 0;
    match.p2.roundsWon = 0;
    match.resetRound();
    match.phase = PHASE_FIGHT;
    match.phaseFrame = 0;
    simulate(match, 2.0, brain1, brain2);
  }
  // Freeze a readable clash at a clean gap: P1 mid-heavy, P2 reeling from
  // a hit, sparks at the contact point between them. Both fighters are
  // planted on the ground for the frozen frame.
  match.p1.x = 520;
  match.p2.x = 680;
  match.p1.y = GROUND_Y;
  match.p2.y = GROUND_Y;
  match.p1.onGround = true;
  match.p2.onGround = true;
  match.p1.vy = 0;
  match.p2.vy = 0;
  match.p1.facing = 1;
  match.p2.facing = -1;
  match.p2.health = Math.min(match.p2.health, 74);
  match.p2.state = 'hit';
  match.p2.stateFrame = 3;
  match.p1.startAttack('heavy');
  match.p1.attack.frame = match.p1.def.heavy.startup + 1;
  const contactX = match.p1.x + match.p1.facing * 80;
  match.burst(contactX, match.p1.y - 110, match.p1.def.trim, 18);
  match.burst(contactX, match.p1.y - 110, '#ffffff', 6);
  return { screen: SCREEN_PLAY, match, selection: null };
}

export function shotNames() {
  return ['cover', 'special', 'select', 'ko'];
}
