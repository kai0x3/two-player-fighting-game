// Ember Clash — CPU opponent. One job: decide what the computer fighter
// does each frame, with a reaction delay and a block chance set by the
// chosen difficulty, so Easy is beatable and Hard reads you.
import { mulberry32 } from './config.js';

export class CpuBrain {
  constructor(difficulty, seed = 1234) {
    this.difficulty = difficulty;
    this.rng = mulberry32(seed);
    this.thinkFrame = 0;
    this.plan = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, dash: false };
    this.decideAt = 0;
  }

  emptyPlan() {
    return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, dash: false };
  }

  // Re-decide every `reaction` frames; between decisions the plan holds,
  // so the CPU has human-like commitment instead of frame-perfect play.
  decide(me, foe, frame) {
    if (frame < this.decideAt) return this.plan;
    this.decideAt = frame + this.difficulty.reaction;
    const plan = this.emptyPlan();
    const gap = Math.abs(foe.x - me.x);
    const dirToFoe = foe.x > me.x ? 1 : -1;
    const roll = this.rng();

    // In range: strike, sometimes block, sometimes spend meter.
    if (gap < 95) {
      if (roll < this.difficulty.blocks && foe.state === 'attack') {
        plan.block = true;
      } else if (me.meter >= 50 && roll < 0.3) {
        plan.special = true;
      } else if (roll < 0.55) {
        plan.light = true;
      } else if (roll < 0.8) {
        plan.heavy = true;
      } else {
        plan.block = true;
      }
      if (roll > 0.85) plan.jump = true;
      this.plan = plan;
      return plan;
    }
    // Just outside heavy range: step in or poke with heavy.
    if (gap < 150) {
      if (roll < 0.3) plan.heavy = true;
      else if (dirToFoe === 1) plan.right = true;
      else plan.left = true;
      this.plan = plan;
      return plan;
    }
    // Far away: walk in, dash in, or throw a fireball if Kira has meter.
    if (roll < this.difficulty.aggression) {
      if (dirToFoe === 1) plan.right = true;
      else plan.left = true;
      if (roll < 0.18) plan.dash = true;
      if (me.def.special.kind === 'fireball' && me.meter >= 50 && roll < 0.35) plan.special = true;
    } else if (roll < this.difficulty.aggression + 0.15) {
      plan.jump = true;
      if (dirToFoe === 1) plan.right = true;
      else plan.left = true;
    } else {
      plan.block = true;
    }
    this.plan = plan;
    return plan;
  }
}
