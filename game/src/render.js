// Ember Clash — canvas drawing. One job: paint everything — the arena,
// both fighters with readable poses, the HUD (health bars, timer, round
// pips, meter), hit sparks, and every menu screen — from the match state.
import { CANVAS_HEIGHT, CANVAS_WIDTH, FIGHTERS, ARENAS, GROUND_Y, MAX_HEALTH, MAX_METER, DIFFICULTIES } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_PLAY = 'play';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, arena) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, arena.skyTop);
  g.addColorStop(1, arena.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);
  ctx.fillStyle = arena.sun;
  ctx.beginPath();
  ctx.arc(1060, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(1060, 150, 70, 0, Math.PI * 2);
  ctx.fill();
}

function drawArenaDetail(ctx, arena) {
  ctx.save();
  if (arena.detail === 'lanterns') {
    ctx.fillStyle = 'rgba(20,12,40,0.55)';
    for (let i = 0; i < 7; i += 1) {
      const x = 60 + i * 180;
      const w = 130 + (i % 3) * 20;
      ctx.fillRect(x, 300 + (i % 2) * 40, w, 300);
      ctx.fillStyle = '#241640';
      ctx.fillRect(x - 8, 290 + (i % 2) * 40, w + 16, 16);
      ctx.fillStyle = 'rgba(20,12,40,0.55)';
    }
    for (let i = 0; i < 9; i += 1) {
      const x = 90 + i * 140;
      const y = 210 + (i % 3) * 46;
      ctx.fillStyle = i % 2 === 0 ? '#ff5d73' : '#ffb347';
      ctx.beginPath();
      ctx.ellipse(x, y, 20, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x - 2, y - 34, 4, 8);
    }
  } else if (arena.detail === 'stalls') {
    for (let i = 0; i < 5; i += 1) {
      const x = 40 + i * 250;
      ctx.fillStyle = i % 2 === 0 ? '#7a2e3d' : '#2e5a4a';
      ctx.fillRect(x, 420, 200, 180);
      ctx.fillStyle = i % 2 === 0 ? '#ff5d73' : '#ffb347';
      for (let s = 0; s < 5; s += 1) {
        ctx.fillRect(x + s * 40, 400, 20, 22);
      }
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(x + 100, 470, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,233,168,0.5)';
    for (let i = 0; i < 12; i += 1) {
      ctx.beginPath();
      ctx.arc(70 + i * 105, 180 + (i % 4) * 40, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(40,70,50,0.5)';
    for (let i = 0; i < 5; i += 1) {
      const x = 80 + i * 260;
      ctx.beginPath();
      ctx.moveTo(x, 300);
      ctx.lineTo(x + 55, 130);
      ctx.lineTo(x + 110, 300);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8ba184';
      ctx.fillRect(x + 50, 300, 10, 300);
      ctx.fillStyle = 'rgba(40,70,50,0.5)';
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.ellipse(180 + i * 190, 200 + (i % 2) * 60, 90, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a2f24';
    ctx.fillRect(60, 470, 1160, 14);
    ctx.fillStyle = '#a83a2c';
    ctx.fillRect(60, 484, 1160, 8);
  }
  ctx.restore();
}

function drawFloor(ctx, arena) {
  ctx.fillStyle = arena.floor;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
  ctx.fillStyle = arena.floorLine;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 12; i += 1) ctx.fillRect(40 + i * 105, GROUND_Y + 46, 60, 4);
}

// Draw one fighter as a stylised figure: distinct build, hair/hood and
// colours per fighter, with a readable pose per state — a punch extended,
// a block shield, a jump tuck, a KO slump.
function drawFighter(ctx, f) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(f.stateFrame * 0.08) * 3 : 0;
  const wobble = f.state === 'walk' ? Math.sin(f.walkFrame * 0.3) * 4 : 0;
  const cx = f.x;
  const feetY = f.y;
  const h = d.height;
  const ko = f.state === 'ko';
  const flip = f.facing === -1;
  ctx.save();
  ctx.translate(cx, feetY);
  if (ko) {
    ctx.rotate(flip ? -Math.PI / 2.15 : Math.PI / 2.15);
    ctx.translate(0, -h * 0.12);
  }
  if (flip) ctx.scale(-1, 1);
  const lean = f.state === 'hit' ? -0.22 : f.state === 'walk' ? 0.08 : 0;
  ctx.rotate(lean);

  const legSwing = f.state === 'walk' ? Math.sin(f.walkFrame * 0.35) * 14 : 0;
  const crouch = f.state === 'block' ? 10 : 0;
  const lift = f.state === 'jump' ? -14 : 0;
  const top = -h + bob + lift + crouch;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 4, d.width * 0.75, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs.
  ctx.strokeStyle = '#2b2333';
  ctx.lineWidth = d.build === 'bulky' ? 15 : 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, top + h * 0.55);
  ctx.lineTo(-10 + legSwing, 0);
  ctx.moveTo(0, top + h * 0.55);
  ctx.lineTo(10 - legSwing, 0);
  ctx.stroke();

  // Torso — wider for the bulky guardian, slim for the dancers.
  const torsoW = d.build === 'bulky' ? 46 : 34;
  ctx.fillStyle = d.body;
  roundRect(ctx, -torsoW / 2, top + h * 0.28, torsoW, h * 0.32, 8);
  ctx.fill();
  ctx.fillStyle = d.trim;
  ctx.fillRect(-torsoW / 2, top + h * 0.52, torsoW, 5);
  // Belt sash.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-torsoW / 2, top + h * 0.28, 6, h * 0.32);

  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(4, top + h * 0.14, 15, 0, Math.PI * 2);
  ctx.fill();
  // Hair / hood per fighter.
  ctx.fillStyle = d.hair;
  if (d.build === 'hooded') {
    ctx.beginPath();
    ctx.arc(4, top + h * 0.12, 18, Math.PI, 0);
    ctx.lineTo(22, top + h * 0.3);
    ctx.lineTo(-14, top + h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(12, top + h * 0.13, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.id === 'kira') {
    ctx.beginPath();
    ctx.arc(2, top + h * 0.1, 15, Math.PI * 0.9, Math.PI * 2.05);
    ctx.quadraticCurveTo(24, top - 6, 14, top + h * 0.22);
    ctx.closePath();
    ctx.fill();
  } else if (d.id === 'yuna') {
    ctx.beginPath();
    ctx.arc(2, top + h * 0.1, 14, Math.PI, 0);
    ctx.quadraticCurveTo(-26, top + h * 0.2, -30, top + h * 0.42);
    ctx.quadraticCurveTo(-12, top + h * 0.3, 2, top + h * 0.24);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(4, top + h * 0.1, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-11, top + h * 0.08, 30, 5);
  }

  // Arms — the pose that sells the move.
  const armY = top + h * 0.36;
  ctx.strokeStyle = d.body;
  ctx.lineWidth = 10;
  const attacking = f.state === 'attack' && f.attack;
  if (attacking) {
    const move = f.attack.def;
    const f0 = f.attack.frame;
    const extend = f0 >= move.startup && f0 < move.startup + move.active ? 1 : 0.55;
    // The arm is a limb, not the hitbox: cap its drawn reach so a
    // long-range special (fireball range 999) never stretches it.
    const reach = Math.min(95, move.range * 0.55 + 20) * extend;
    if (f.attack.kind === 'uppercut') {
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(26, armY - 58);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(-16, armY + 6);
      ctx.stroke();
    } else if (f.attack.kind === 'spin') {
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(30, armY - 8);
      ctx.moveTo(0, armY);
      ctx.lineTo(-28, armY + 4);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(reach, armY - 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, armY);
      ctx.lineTo(-14, armY + 10);
      ctx.stroke();
    }
    // Fist glow on the extended arm.
    if (extend === 1) {
      ctx.fillStyle = d.trim;
      ctx.beginPath();
      ctx.arc(f.attack.kind === 'uppercut' ? 26 : reach, f.attack.kind === 'uppercut' ? armY - 58 : armY - 4, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === 'block') {
    ctx.strokeStyle = d.trim;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(30, armY - 6, 26, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.strokeStyle = d.body;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(18, armY - 4);
    ctx.stroke();
  } else if (f.state === 'hit') {
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(-20, armY - 26);
    ctx.moveTo(0, armY);
    ctx.lineTo(16, armY - 30);
    ctx.stroke();
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkFrame * 0.35) * 8 : Math.sin(f.stateFrame * 0.08) * 3;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(16 + swing, armY + 16);
    ctx.moveTo(0, armY);
    ctx.lineTo(-12 - swing, armY + 14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, fighter, alignRight, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 5);
  ctx.fill();
  const frac = Math.max(0, fighter.health / MAX_HEALTH);
  const barW = w * frac;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, frac > 0.5 ? '#7ee081' : frac > 0.25 ? '#ffc94d' : '#ff5d5d');
  grad.addColorStop(1, frac > 0.5 ? '#2f9e44' : frac > 0.25 ? '#ff8c42' : '#c0392b');
  ctx.fillStyle = grad;
  if (alignRight) {
    roundRect(ctx, x + w - barW, y, barW, 20, 4);
  } else {
    roundRect(ctx, x, y, barW, 20, 4);
  }
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(label, alignRight ? x + w : x, y + 42);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    const px = alignRight ? x + w - 14 - i * 24 : x + 14 + i * 24;
    ctx.arc(px, y + 58, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, fighter, alignRight) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, 12, 4);
  ctx.fill();
  const frac = fighter.meter / MAX_METER;
  ctx.fillStyle = fighter.meter >= 50 ? '#ffd166' : '#7fb3ff';
  const barW = w * frac;
  if (alignRight) roundRect(ctx, x + w - barW, y, barW, 8, 3);
  else roundRect(ctx, x, y, barW, 8, 3);
  ctx.fill();
  if (fighter.meter >= 50) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText('SPECIAL READY', alignRight ? x + w : x, y + 26);
  }
}

export function drawHud(ctx, match) {
  drawHealthBar(ctx, 40, 26, 480, match.p1, false, `${match.p1.def.name} — ${match.p1.def.title}`);
  drawHealthBar(ctx, 760, 26, 480, match.p2, true, `${match.p2.def.name} — ${match.p2.def.title}`);
  drawMeter(ctx, 40, 96, 220, match.p1, false);
  drawMeter(ctx, 1020, 96, 220, match.p2, true);
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(match.timeLeft), 640, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`ROUND ${match.round}`, 640, 112);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.arena.name}  •  Best of 3  •  First to 2 rounds`, 640, 136);
}

function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * 1.8 * (s.life / s.maxLife), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    g.addColorStop(0, '#fff3c4');
    g.addColorStop(0.5, '#ff7a2f');
    g.addColorStop(1, 'rgba(226,72,58,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBanner(ctx, text, sub, color = '#ffd166') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText(text, 640, 330);
  if (sub) {
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(sub, 640, 380);
  }
  ctx.restore();
}

export function drawMatch(ctx, match) {
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawSky(ctx, match.arena);
  drawArenaDetail(ctx, match.arena);
  drawFloor(ctx, match.arena);
  drawFighter(ctx, match.p1);
  drawFighter(ctx, match.p2);
  drawProjectiles(ctx, match.projectiles);
  drawSparks(ctx, match.sparks);
  ctx.restore();
  drawHud(ctx, match);
  if (match.phase === PHASE_INTRO) {
    const showFight = match.phaseFrame > 55;
    drawBanner(ctx, showFight ? 'FIGHT!' : match.banner, showFight ? '' : `${match.p1.def.name}  VS  ${match.p2.def.name}`);
  } else if (match.phase === PHASE_ROUND_END) {
    if (match.winner) {
      drawBanner(ctx, 'K.O.!', `${match.winner.def.name} takes Round ${match.round}`);
    } else {
      drawBanner(ctx, 'DRAW', 'The round is replayed — nobody scores');
    }
  } else if (match.phase === PHASE_MATCH_END) {
    ctx.fillStyle = 'rgba(10,8,24,0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawBanner(ctx, `${match.winner.def.name.toUpperCase()} WINS!`, `${match.winner.def.title} — ${match.winner.roundsWon} rounds to ${match.winner === match.p1 ? match.p2.roundsWon : match.p1.roundsWon}`);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press ENTER for a rematch — or ESC for the title screen', 640, 430);
  }
  // Controls footer, always visible during a fight so a new player can join.
  if (match.phase === PHASE_FIGHT || match.phase === PHASE_INTRO) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, CANVAS_HEIGHT - 30, CANVAS_WIDTH, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P1: A/D move · W jump · S block · F light · G heavy · H special · R dash      P2: ←/→ move · ↑ jump · ↓ block · , light · . heavy · / special · Right Shift dash', 640, CANVAS_HEIGHT - 11);
  }
}

function drawTitle(ctx, mouse) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  g.addColorStop(0, '#2b1a4e');
  g.addColorStop(0.6, '#7a2e5a');
  g.addColorStop(1, '#ff8c5a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Lanterns and skyline.
  ctx.fillStyle = 'rgba(20,12,40,0.5)';
  for (let i = 0; i < 8; i += 1) ctx.fillRect(20 + i * 160, 380 + (i % 3) * 40, 120, 340);
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#ff5d73' : '#ffb347';
    ctx.beginPath();
    ctx.ellipse(90 + i * 130, 200 + (i % 3) * 50, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2b52';
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 110px sans-serif';
  ctx.fillText('EMBER CLASH', 640, 260);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('A two-player fighting game — four fighters, three arenas, one champion', 640, 310);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Local 2-player versus  •  CPU opponent (Easy / Normal / Hard)  •  Best of 3 rounds', 640, 348);
  // Menu buttons.
  const hover = mouse.y > 420 && mouse.y < 480 && mouse.x > 490 && mouse.x < 790;
  ctx.fillStyle = hover ? '#ffb347' : '#e2483a';
  roundRect(ctx, 490, 420, 300, 60, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('▶  START FIGHT', 640, 458);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Click START or press ENTER — pick fighters, arena and mode, then fight', 640, 520);
  ctx.font = '15px sans-serif';
  ctx.fillText('P1: A/D · W · S · F · G · H · R      P2: Arrows · , . / · Right Shift', 640, 552);
}

export function drawSelect(ctx, sel) {
  ctx.fillStyle = '#1b1430';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 70);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px sans-serif';
  ctx.fillText('Player 1 picks first, then Player 2 (or the CPU). Click a card, or press 1–4.', 640, 100);

  // Fighter cards.
  FIGHTERS.forEach((f, i) => {
    const x = 60 + i * 300;
    const y = 130;
    const w = 270;
    const h = 300;
    const p1Picked = sel.p1 === f.id;
    const p2Picked = sel.p2 === f.id;
    ctx.fillStyle = p1Picked || p2Picked ? '#3a2b52' : '#2b2144';
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = p1Picked ? '#ffd166' : p2Picked ? '#7fb3ff' : f.body;
    ctx.lineWidth = p1Picked || p2Picked ? 4 : 2;
    roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();
    // Mini fighter silhouette.
    ctx.fillStyle = f.body;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 92, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.skin;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 62, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.hair;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 56, 20, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = f.body;
    roundRect(ctx, x + w / 2 - 26, y + 118, 52, 66, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(f.name, x + w / 2, y + 218);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = f.trim;
    ctx.fillText(f.title, x + w / 2, y + 244);
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px sans-serif';
    ctx.fillText(f.special.name, x + w / 2, y + 272);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(f.special.desc, x + w / 2, y + 294, w - 20);
    if (p1Picked) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('★ PLAYER 1', x + w / 2, y + 22);
    }
    if (p2Picked) {
      ctx.fillStyle = '#7fb3ff';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('★ PLAYER 2 / CPU', x + w / 2, y + 22);
    }
  });

  // Arena row.
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('ARENA', 640, 480);
  ARENAS.forEach((a, i) => {
    const x = 260 + i * 260;
    const y = 495;
    const w = 230;
    const picked = sel.arena === a.id;
    ctx.fillStyle = picked ? '#ffd166' : '#2b2144';
    roundRect(ctx, x, y, w, 44, 10);
    ctx.fill();
    ctx.fillStyle = picked ? '#1b1430' : '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(a.name, x + w / 2, y + 28);
  });

  // Mode row.
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('MODE', 640, 578);
  const modes = [{ id: 'versus', name: '2-Player Versus' }, ...DIFFICULTIES.map((d) => ({ id: `cpu-${d.id}`, name: `CPU — ${d.name}` }))];
  modes.forEach((m, i) => {
    const x = 140 + i * 250;
    const y = 592;
    const w = 230;
    const picked = sel.mode === m.id;
    ctx.fillStyle = picked ? '#7fb3ff' : '#2b2144';
    roundRect(ctx, x, y, w, 44, 10);
    ctx.fill();
    ctx.fillStyle = picked ? '#1b1430' : '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(m.name, x + w / 2, y + 28);
  });
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px sans-serif';
  ctx.fillText('Click FIGHT or press ENTER when both fighters are chosen', 640, 678);
}

export function drawScreen(ctx, screen, state) {
  if (screen === SCREEN_TITLE) drawTitle(ctx, state.mouse);
  else if (screen === SCREEN_SELECT) drawSelect(ctx, state.selection);
  else if (state.match) drawMatch(ctx, state.match);
}
