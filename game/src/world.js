// Ember Clash — the match. One job: rounds, the timer, meter, hitstop,
// projectiles, sparks and knockback — everything that happens between the
// two fighters. Fighters own their state machines; this class owns the
// fight between them.
import { Fighter, STATE_KO, STATE_WIN } from './fighter.js';
import { CANVAS_WIDTH, GROUND_Y, MAX_HEALTH, ROUND_TIME_SECONDS, ROUNDS_TO_WIN } from './config.js';
import { mulberry32 } from './config.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export class Spark {
  constructor(x, y, color, rng) {
    this.x = x;
    this.y = y;
    this.vx = (rng() - 0.5) * 14;
    this.vy = (rng() - 0.7) * 12;
    this.life = 14 + Math.floor(rng() * 10);
    this.maxLife = this.life;
    this.color = color;
    this.size = 3 + rng() * 5;
  }
  update() { this.x += this.vx; this.y += this.vy; this.vy += 0.5; this.life -= 1; }
}

export class Projectile {
  constructor(x, y, dir, owner, def) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.owner = owner;
    this.def = def;
    this.active = true;
    this.frame = 0;
  }
  update() {
    this.x += this.dir * 9;
    this.frame += 1;
    if (this.x < 40 || this.x > CANVAS_WIDTH - 40) this.active = false;
  }
}

export class Match {
  constructor(fighterA, fighterB, arena, sounds) {
    this.sounds = sounds;
    this.arena = arena;
    this.p1 = new Fighter(fighterA, 440, 1);
    this.p2 = new Fighter(fighterB, 840, -1);
    this.phase = PHASE_INTRO;
    this.phaseFrame = 0;
    this.round = 1;
    this.timerFrames = ROUND_TIME_SECONDS * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
    this.sparks = [];
    this.projectiles = [];
    this.rng = mulberry32(20261129);
    this.winner = null;
    this.frame = 0;
    this.banner = 'ROUND 1';
  }

  resetRound() {
    this.p1.reset(440, 1);
    this.p2.reset(840, -1);
    this.timerFrames = ROUND_TIME_SECONDS * 60;
    this.projectiles = [];
    this.sparks = [];
    this.hitstop = 0;
    this.slowmo = 0;
    this.phase = PHASE_INTRO;
    this.phaseFrame = 0;
    this.banner = `ROUND ${this.round}`;
  }

  get timeLeft() { return Math.max(0, Math.ceil(this.timerFrames / 60)); }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) this.sparks.push(new Spark(x, y, color, this.rng));
  }

  resolveAttack(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || attacker.attack.hasHit) return;
    const hurt = defender.hurtbox();
    const overlap = box.x < hurt.x + hurt.w && box.x + box.w > hurt.x && box.y < hurt.y + hurt.h && box.y + box.h > hurt.y;
    if (!overlap) return;
    attacker.attack.hasHit = true;
    const move = attacker.attack.def;
    const blocked = defender.state === 'block';
    const dealt = defender.takeHit(move, blocked);
    attacker.gainMeter(blocked ? 4 : 8);
    defender.gainMeter(blocked ? 3 : 5);
    const hitX = defender.x - defender.facing * (defender.width / 2);
    const hitY = defender.y - defender.height * 0.6;
    if (blocked) {
      this.burst(hitX, hitY, '#9db8d6', 8);
      this.sounds.block();
      this.hitstop = 3;
    } else {
      this.burst(hitX, hitY, attacker.def.trim, 16);
      this.burst(hitX, hitY, '#ffffff', 6);
      this.hitstop = move.hitstop;
      this.shake = move.damage >= 11 ? 9 : 4;
      if (move.damage >= 11) this.sounds.heavyHit(); else this.sounds.lightHit();
      if (attacker.attack.kind === 'special') this.sounds.special();
    }
    if (!defender.alive) this.endRound(attacker, defender);
  }

  resolveProjectile(proj, defender) {
    const hurt = defender.hurtbox();
    const hit = proj.x > hurt.x - 12 && proj.x < hurt.x + hurt.w + 12 && proj.y > hurt.y && proj.y < hurt.y + hurt.h;
    if (!hit) return;
    proj.active = false;
    const blocked = defender.state === 'block';
    defender.takeHit(proj.def, blocked);
    this.burst(proj.x, proj.y, '#ffb347', 18);
    this.hitstop = 6;
    this.shake = 7;
    this.sounds.heavyHit();
    if (!defender.alive) this.endRound(proj.owner === this.p1 ? this.p1 : this.p2, defender);
  }

  endRound(winner, loser) {
    this.winner = winner;
    winner.roundsWon += 1;
    this.phase = PHASE_ROUND_END;
    this.phaseFrame = 0;
    this.slowmo = 40;
    this.sounds.ko();
    loser.state = STATE_KO;
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      winner.state = STATE_WIN;
    }
  }

  endRoundByTime() {
    const winner = this.p1.health === this.p2.health ? null : this.p1.health > this.p2.health ? this.p1 : this.p2;
    if (!winner) {
      // A drawn round: both fighters take the round again, no one scores.
      this.phase = PHASE_ROUND_END;
      this.phaseFrame = 0;
      this.winner = null;
      return;
    }
    this.endRound(winner, winner === this.p1 ? this.p2 : this.p1);
  }

  // One 60fps step. `in1`/`in2` are the two fighters' intents.
  step(in1, in2) {
    this.frame += 1;
    if (this.slowmo > 0) {
      this.slowmo -= 1;
      // During KO slow-mo the world barely moves: update sparks only.
      for (const s of this.sparks) s.update();
      this.sparks = this.sparks.filter((s) => s.life > 0);
      if (this.phase === PHASE_ROUND_END) this.phaseFrame += 1;
      if (this.phase === PHASE_ROUND_END && this.phaseFrame > 110) this.advanceAfterRound();
      return;
    }
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }
    if (this.shake > 0) this.shake -= 1;
    this.phaseFrame += 1;

    if (this.phase === PHASE_INTRO) {
      if (this.phaseFrame === 1) this.sounds.roundStart();
      if (this.phaseFrame > 100) { this.phase = PHASE_FIGHT; this.phaseFrame = 0; }
      return;
    }
    if (this.phase === PHASE_ROUND_END) {
      for (const s of this.sparks) s.update();
      this.sparks = this.sparks.filter((s) => s.life > 0);
      if (this.phaseFrame > 130) this.advanceAfterRound();
      return;
    }
    if (this.phase === PHASE_MATCH_END) {
      for (const s of this.sparks) s.update();
      this.sparks = this.sparks.filter((s) => s.life > 0);
      return;
    }

    // PHASE_FIGHT
    this.timerFrames -= 1;
    if (this.timerFrames <= 0) { this.endRoundByTime(); return; }

    const p1WasAttacking = this.p1.state === 'attack' && this.p1.attack && this.p1.attack.kind === 'special' && this.p1.attack.def.kind === 'fireball' && !this.p1.attack.launched && this.p1.attack.frame === this.p1.attack.def.startup;
    const p2WasAttacking = this.p2.state === 'attack' && this.p2.attack && this.p2.attack.kind === 'special' && this.p2.attack.def.kind === 'fireball' && !this.p2.attack.launched && this.p2.attack.frame === this.p2.attack.def.startup;

    this.p1.update(in1, this.p2);
    this.p2.update(in2, this.p1);

    // Keep fighters from walking through each other.
    const minGap = (this.p1.width + this.p2.width) / 2 - 6;
    if (Math.abs(this.p1.x - this.p2.x) < minGap && this.p1.y > GROUND_Y - 100 && this.p2.y > GROUND_Y - 100) {
      const mid = (this.p1.x + this.p2.x) / 2;
      const dir = this.p1.x < this.p2.x ? -1 : 1;
      this.p1.x = mid + dir * (minGap / 2);
      this.p2.x = mid - dir * (minGap / 2);
    }

    if (p1WasAttacking) {
      this.p1.attack.launched = true;
      this.projectiles.push(new Projectile(this.p1.x + this.p1.facing * 50, this.p1.y - 95, this.p1.facing, this.p1, this.p1.def.special));
      this.sounds.special();
    }
    if (p2WasAttacking) {
      this.p2.attack.launched = true;
      this.projectiles.push(new Projectile(this.p2.x + this.p2.facing * 50, this.p2.y - 95, this.p2.facing, this.p2, this.p2.def.special));
      this.sounds.special();
    }

    this.resolveAttack(this.p1, this.p2);
    if (this.phase !== PHASE_FIGHT) return;
    this.resolveAttack(this.p2, this.p1);
    if (this.phase !== PHASE_FIGHT) return;

    for (const proj of this.projectiles) {
      proj.update();
      if (proj.active) this.resolveProjectile(proj, proj.owner === this.p1 ? this.p2 : this.p1);
      if (this.phase !== PHASE_FIGHT) return;
    }
    this.projectiles = this.projectiles.filter((p) => p.active);
    for (const s of this.sparks) s.update();
    this.sparks = this.sparks.filter((s) => s.life > 0);

    // Passive meter trickle rewards staying in the fight.
    if (this.frame % 120 === 0) {
      this.p1.gainMeter(2);
      this.p2.gainMeter(2);
    }
  }

  advanceAfterRound() {
    if (this.winner && this.winner.roundsWon >= ROUNDS_TO_WIN) {
      this.phase = PHASE_MATCH_END;
      this.phaseFrame = 0;
      this.sounds.roundWin();
      return;
    }
    this.round += 1;
    this.resetRound();
  }
}
