/*
 * Gerador dos assets gráficos originais de "A Fábrica dos Ecos".
 *
 * Toda a arte é desenhada aqui, por código, a partir de poses e paletas
 * definidas para este projeto. Execução: `npm run assets`. Os PNG resultantes
 * ficam em src/assets/sprites/ e são importados pelo jogo.
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PixelCanvas, hex, seeded } from './pixel.mjs';
import { SHEETS, IMAGES } from '../src/Animation/sheets.js';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'sprites');
mkdirSync(OUT, { recursive: true });

const OUTLINE = '#17131d';

/* ------------------------------------------------------------------ */
/* Íris                                                                */
/* ------------------------------------------------------------------ */

const IRIS = {
  helmet: '#f5c542', helmetShade: '#c9952a', helmetLight: '#ffe38a',
  hair: '#4a2f5c', skin: '#f1c7a5', skinShade: '#d49b7c', eye: '#1d1a26',
  suit: '#f28c38', suitShade: '#c4601f', suitLight: '#ffb06a',
  belt: '#5b3a29', buckle: '#f5c542', badge: '#6fe3ff',
  glove: '#3b3f4c', boot: '#2d2f3a', bootLight: '#4a4e5e',
};

/*
 * Pose: posições (em px, frame 16×24, virada para a direita) dos pés e das mãos,
 * oscilação vertical do tronco (bob) e inclinação (lean).
 */
const IRIS_POSES = {
  idle0: { bob: 0, back: [6, 22], front: [9, 22], backHand: [5, 16], frontHand: [10, 16] },
  idle1: { bob: 1, back: [6, 22], front: [9, 22], backHand: [5, 17], frontHand: [10, 17] },
  run0: { bob: 0, back: [4, 21], front: [11, 22], backHand: [10, 14], frontHand: [4, 15] },
  run1: { bob: 1, back: [5, 22], front: [10, 21], backHand: [9, 15], frontHand: [5, 15] },
  run2: { bob: 0, back: [7, 20], front: [8, 22], backHand: [7, 16], frontHand: [8, 16] },
  run3: { bob: 0, back: [11, 22], front: [4, 21], backHand: [4, 15], frontHand: [11, 14] },
  run4: { bob: 1, back: [10, 21], front: [5, 22], backHand: [5, 15], frontHand: [10, 15] },
  run5: { bob: 0, back: [8, 22], front: [7, 20], backHand: [8, 16], frontHand: [7, 16] },
  jump: { bob: -1, back: [6, 20], front: [10, 19], backHand: [4, 10], frontHand: [11, 9], hairUp: true },
  fall: { bob: 0, back: [5, 22], front: [11, 21], backHand: [3, 11], frontHand: [13, 11], hairUp: true },
  push0: { bob: 0, lean: 1, back: [3, 22], front: [9, 22], backHand: [13, 14], frontHand: [14, 15] },
  push1: { bob: 1, lean: 1, back: [4, 22], front: [10, 22], backHand: [13, 15], frontHand: [14, 14] },
  hurt: { bob: 0, lean: -1, back: [5, 22], front: [10, 22], backHand: [3, 9], frontHand: [12, 9], eyesClosed: true },
  hold0: { bob: 1, back: [4, 22], front: [11, 22], backHand: [5, 3], frontHand: [11, 3] },
  hold1: { bob: 0, back: [4, 22], front: [11, 22], backHand: [5, 2], frontHand: [11, 2] },
  interact: { bob: 0, back: [6, 22], front: [9, 22], backHand: [6, 16], frontHand: [13, 13] },
};

function drawLeg(c, hip, foot, color, shade) {
  c.line(hip[0], hip[1], foot[0], foot[1] - 1, color, 2);
  c.line(hip[0], hip[1], hip[0], hip[1] + 1, shade, 1);
  c.rect(foot[0] - 1, foot[1] - 1, 3, 2, IRIS.boot);
  c.set(foot[0] + 1, foot[1] - 1, IRIS.bootLight);
}

function drawArm(c, shoulder, hand, color) {
  c.line(shoulder[0], shoulder[1], hand[0], hand[1], color, 2);
  c.rect(hand[0], hand[1], 2, 2, IRIS.glove);
}

function drawIris(pose) {
  const c = new PixelCanvas(16, 24);
  const b = pose.bob ?? 0;
  const l = pose.lean ?? 0;
  const hip = (x) => [x + l, 17 + b];

  // Braço e perna de trás (mais escuros).
  drawArm(c, [6 + l, 12 + b], pose.backHand, IRIS.suitShade);
  drawLeg(c, hip(6), pose.back, IRIS.suitShade, '#9c4a16');

  // Tronco: fato de manutenção com cinto e refletor.
  c.rect(5 + l, 11 + b, 6, 7, IRIS.suit);
  c.vline(5 + l, 11 + b, 17 + b, IRIS.suitShade);
  c.vline(10 + l, 12 + b, 14 + b, IRIS.suitLight);
  c.hline(5 + l, 10 + l, 16 + b, IRIS.belt);
  c.set(8 + l, 16 + b, IRIS.buckle);
  c.set(9 + l, 13 + b, IRIS.badge);
  c.set(9 + l, 12 + b, IRIS.badge);

  // Cabeça: rosto, cabelo, capacete.
  const hx = l;
  const hy = b;
  c.rect(6 + hx, 7 + hy, 5, 4, IRIS.skin);
  c.vline(6 + hx, 8 + hy, 10 + hy, IRIS.skinShade);
  if (pose.eyesClosed) c.hline(9 + hx, 10 + hx, 8 + hy, IRIS.eye);
  else c.set(9 + hx, 8 + hy, IRIS.eye);
  c.set(10 + hx, 10 + hy, IRIS.skinShade);
  c.rect(4 + hx, 6 + hy, 2, 4, IRIS.hair);
  if (pose.hairUp) {
    c.rect(2 + hx, 4 + hy, 2, 3, IRIS.hair);
  } else {
    c.rect(2 + hx, 7 + hy, 2, 4, IRIS.hair);
  }
  c.hline(6 + hx, 9 + hx, 3 + hy, IRIS.helmet);
  c.hline(5 + hx, 10 + hx, 4 + hy, IRIS.helmet);
  c.hline(5 + hx, 11 + hx, 5 + hy, IRIS.helmet);
  c.hline(4 + hx, 12 + hx, 6 + hy, IRIS.helmetShade);
  c.set(7 + hx, 3 + hy, IRIS.helmetLight);
  c.set(6 + hx, 4 + hy, IRIS.helmetLight);
  c.set(9 + hx, 4 + hy, IRIS.helmetShade);
  c.set(8 + hx, 2 + hy, IRIS.helmetShade);

  // Perna e braço da frente.
  drawLeg(c, hip(8), pose.front, IRIS.suit, IRIS.suitShade);
  drawArm(c, [8 + l, 12 + b], pose.frontHand, IRIS.suit);

  c.outline(OUTLINE);
  return c;
}

/** O Eco: a mesma silhueta em ciano translúcido, com contorno tracejado. */
function toEcho(source) {
  const c = new PixelCanvas(source.width, source.height);
  for (let y = 0; y < source.height; y += 1) {
    for (let x = 0; x < source.width; x += 1) {
      const [r, g, bl, a] = source.get(x, y);
      if (a === 0) continue;
      const isOutline = r === 0x17 && g === 0x13 && bl === 0x1d;
      if (isOutline) continue;
      const luminance = (0.3 * r + 0.59 * g + 0.11 * bl) / 255;
      const scan = y % 2 === 0 ? 1 : 0.85; // linhas de "holograma"
      c.set(x, y, [
        Math.round((70 + 120 * luminance) * scan),
        Math.round((190 + 60 * luminance) * scan),
        Math.round(255 * scan),
        170,
      ]);
    }
  }
  c.outline('#d6fbff', { dashed: true });
  return c;
}

/* ------------------------------------------------------------------ */
/* Guardião mecânico                                                   */
/* ------------------------------------------------------------------ */

const GUARD = {
  tread: '#22262f', wheel: '#4a5060', spoke: '#8a92a3',
  plate: '#6b7385', plateShade: '#4b5263', plateLight: '#9aa3b5',
  head: '#50586a', visor: '#101219', eye: '#ff3b3b', eyeGlow: '#ff9a8a',
  stripeA: '#f2c14e', stripeB: '#1b1d24', vent: '#2f3542', smoke: '#9aa3b588', spark: '#ffe38a',
};

function drawGuardian(frame) {
  const c = new PixelCanvas(32, 32);
  const walk = frame.startsWith('walk') ? Number(frame.at(-1)) : 0;
  const bob = frame.startsWith('walk') ? walk % 2 : frame.startsWith('alert') ? -1 : 0;
  const lean = frame.startsWith('charge') ? 2 : 0;
  const stunned = frame.startsWith('stun');
  const off = frame === 'off';
  const tilt = stunned ? 1 : off ? 2 : 0;

  // Lagartas e rodas (os raios rodam a cada frame de marcha).
  c.rect(5, 26, 22, 5, GUARD.tread);
  c.hline(6, 25, 25, GUARD.tread);
  [9, 16, 23].forEach((wx, i) => {
    c.circle(wx, 28, 2, GUARD.wheel);
    const angle = (walk + i) % 4;
    const spokes = [[0, -2], [2, 0], [0, 2], [-2, 0]];
    const [sx, sy] = spokes[angle];
    c.set(wx + sx, 28 + sy, GUARD.spoke);
    c.set(wx, 28, GUARD.spoke);
  });

  // Corpo trapezoidal com faixa de perigo.
  const top = 12 + bob + tilt;
  for (let y = top; y <= 24; y += 1) {
    const inset = Math.max(0, Math.floor((y - top) / 5));
    const shift = Math.round(lean * (1 - (y - top) / (24 - top)));
    c.hline(7 + inset + shift, 24 - inset + shift, y, GUARD.plate);
    c.set(7 + inset + shift, y, GUARD.plateShade);
    c.set(24 - inset + shift, y, GUARD.plateLight);
  }
  for (let x = 9; x <= 22; x += 1) {
    c.set(x, 22, (x % 4 < 2) ? GUARD.stripeA : GUARD.stripeB);
    c.set(x, 23, ((x + 1) % 4 < 2) ? GUARD.stripeA : GUARD.stripeB);
  }
  // Painel e rebites.
  c.rect(11 + lean, top + 3, 8, 4, GUARD.plateShade);
  c.hline(12 + lean, 17 + lean, top + 4, off ? GUARD.plateShade : '#3d8f6a');
  [[9, top + 1], [22, top + 1], [9, 20], [22, 20]].forEach(([x, y]) => c.set(x + lean, y, GUARD.plateLight));

  // Ventilação traseira (fumo durante a investida).
  c.rect(4, top + 2, 3, 6, GUARD.vent);
  if (frame.startsWith('charge')) {
    const puff = frame === 'charge0' ? 0 : 2;
    c.circle(2 - puff, top + 3, 1, GUARD.smoke);
    c.circle(1, top + 6 + puff, 1, GUARD.smoke);
    for (let i = 0; i < 4; i += 1) c.hline(0, 3, top + 1 + i * 3, '#ffffff33');
  }

  // Cabeça em cúpula com visor.
  const hy = 4 + bob + tilt * 2;
  const hx = lean + (stunned ? -1 : 0);
  for (let y = hy; y <= hy + 7; y += 1) {
    const half = y === hy ? 4 : y === hy + 1 ? 5 : 6;
    c.hline(16 - half + hx, 15 + half + hx, y, GUARD.head);
  }
  c.hline(12 + hx, 18 + hx, hy, GUARD.plateLight);
  c.rect(14 + hx, hy + 3, 8, 3, GUARD.visor);

  // Olho: muda com o estado (patrulha, alerta, atordoado, desligado).
  if (off) {
    c.hline(17 + hx, 19 + hx, hy + 4, '#2a2e38');
  } else if (stunned) {
    const flick = frame === 'stun0';
    c.set(18 + hx, hy + 3, flick ? GUARD.spark : GUARD.eye);
    c.set(20 + hx, hy + 5, flick ? GUARD.spark : GUARD.eye);
    c.set(19 + hx, hy + 4, GUARD.spark);
    c.set(18 + hx, hy + 5, flick ? GUARD.spark : GUARD.eye);
    c.set(20 + hx, hy + 3, flick ? GUARD.spark : GUARD.eye);
  } else if (frame.startsWith('alert') || frame.startsWith('charge')) {
    const big = frame !== 'alert1';
    if (big) c.rect(17 + hx, hy + 2, 5, 5, GUARD.eyeGlow);
    c.rect(18 + hx, hy + 3, 3, 3, GUARD.eye);
  } else {
    c.rect(18 + hx + (walk % 2), hy + 4, 2, 1, GUARD.eye);
  }

  // Antena com luz.
  c.vline(12 + hx, hy - 3, hy - 1, GUARD.plateShade);
  c.set(12 + hx, hy - 4, off ? '#2a2e38' : frame.startsWith('alert') ? GUARD.eye : '#5df28a');

  // Braço-pinça: recolhido, levantado no alerta, à frente na investida.
  const shoulder = [22 + lean, top + 4];
  const claw = frame.startsWith('charge') ? [30, top + 3]
    : frame.startsWith('alert') ? [26, top - 2]
      : off ? [24, 24] : [26, top + 7 + (walk % 2)];
  c.line(shoulder[0], shoulder[1], claw[0], claw[1], GUARD.plateShade, 2);
  c.rect(claw[0], claw[1] - 1, 2, 1, GUARD.plateLight);
  c.rect(claw[0], claw[1] + 2, 2, 1, GUARD.plateLight);

  if (stunned) {
    const s = frame === 'stun0' ? 0 : 1;
    [[10, 1 + s], [16, 0], [22, 2 - s], [13, 3]].forEach(([x, y]) => {
      c.set(x, y, GUARD.spark);
      c.set(x + 1, y + 1, '#ffffff');
    });
  }

  c.outline(OUTLINE);
  if (off) c.map(([r, g, b, a]) => [Math.round(r * 0.55), Math.round(g * 0.55), Math.round(b * 0.6), a]);
  return c;
}

/* ------------------------------------------------------------------ */
/* Adereços (16×16)                                                    */
/* ------------------------------------------------------------------ */

function drawCrate() {
  const c = new PixelCanvas(16, 16);
  c.rect(0, 0, 16, 16, '#6b3f1f');
  c.rect(1, 1, 14, 14, '#b5743a');
  for (let y = 1; y < 15; y += 4) c.hline(1, 14, y, '#c98a4a');
  c.line(2, 13, 13, 2, '#8a5228', 2);
  c.rect(1, 1, 14, 2, '#8a5228');
  c.rect(1, 13, 14, 2, '#8a5228');
  [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([x, y]) => c.set(x, y, '#e0c28a'));
  c.hline(1, 14, 0, '#d9a066');
  return c;
}

function drawPlate(on) {
  const c = new PixelCanvas(16, 16);
  c.rect(0, 12, 16, 4, '#2b2f3a');
  c.hline(0, 15, 12, '#4a5163');
  const top = on ? 11 : 9;
  for (let x = 2; x <= 13; x += 1) {
    c.vline(x, top, 11, (x % 4 < 2) ? '#f2c14e' : '#1b1d24');
  }
  c.hline(2, 13, top, on ? '#ffe38a' : '#f7d77d');
  c.rect(7, 13, 2, 2, on ? '#5df28a' : '#ff4d4d');
  if (on) {
    c.set(6, 13, '#5df28a66');
    c.set(9, 13, '#5df28a66');
  }
  return c;
}

function drawHazard(frame) {
  const c = new PixelCanvas(16, 16);
  c.rect(0, 0, 16, 16, '#1d212b');
  for (let x = 0; x < 16; x += 3) c.vline(x, 4, 15, '#2a3040');
  c.rect(0, 2, 16, 3, '#3a4152');
  c.hline(0, 15, 2, '#6fe3ff');
  const random = seeded(17 + frame * 31);
  for (let i = 0; i < 3; i += 1) {
    let x = Math.floor(random() * 14) + 1;
    let y = 2;
    for (let s = 0; s < 4; s += 1) {
      c.set(x, y, s === 0 ? '#ffffff' : '#9df0ff');
      x += random() < 0.5 ? -1 : 1;
      y -= 1;
    }
  }
  c.hline(0, 15, 3, frame === 1 ? '#c9f7ff' : '#6fe3ff');
  return c;
}

function drawTerminal(mode) {
  const c = new PixelCanvas(16, 16);
  c.rect(5, 10, 6, 6, '#3b4252');
  c.vline(5, 10, 15, '#2a303d');
  c.rect(1, 1, 14, 10, '#4a5163');
  c.rect(2, 2, 12, 7, '#0e1a14');
  const glow = mode === 'rec' ? '#ff4d4d' : '#5df28a';
  if (mode === 'rec') {
    c.circle(5, 5, 2, glow);
    c.hline(9, 12, 4, '#ff9a8a');
    c.hline(9, 11, 6, '#ff9a8a');
  } else {
    c.hline(3, 9, 3, glow);
    c.hline(3, 7, 5, glow);
    c.hline(3, mode === 'blink' ? 11 : 8, 7, glow);
    if (mode === 'blink') c.set(12, 7, '#ffffff');
  }
  c.rect(3, 12, 2, 1, '#f2c14e');
  c.rect(11, 12, 2, 1, '#6fe3ff');
  c.outline(OUTLINE);
  return c;
}

function drawCheckpoint(on) {
  const c = new PixelCanvas(16, 16);
  c.rect(6, 13, 4, 3, '#3b4252');
  c.vline(7, 5, 13, '#6b7385');
  c.vline(8, 5, 13, '#4b5263');
  c.rect(5, 1, 6, 5, '#2b2f3a');
  c.rect(6, 2, 4, 3, on ? '#5df28a' : '#59606f');
  if (on) {
    c.set(6, 2, '#c8ffd9');
    c.circle(8, 3, 4, '#5df28a33');
  }
  c.outline(OUTLINE);
  return c;
}

function drawDispenser() {
  const c = new PixelCanvas(16, 16);
  c.rect(2, 0, 12, 9, '#4a5163');
  c.rect(3, 1, 10, 7, '#3b4252');
  c.rect(5, 9, 6, 3, '#2b2f3a');
  c.rect(6, 2, 4, 4, '#b5743a');
  c.hline(6, 9, 4, '#8a5228');
  for (let y = 12; y <= 15; y += 1) c.hline(8 - (15 - y), 7 + (15 - y), y, '#f2c14e');
  c.rect(12, 3, 2, 2, '#ff4d4d');
  c.outline(OUTLINE);
  return c;
}

function drawLift() {
  const c = new PixelCanvas(16, 16);
  c.rect(0, 0, 16, 6, '#7f8aa0');
  c.hline(0, 15, 0, '#c4cddc');
  for (let x = 0; x < 16; x += 1) c.set(x, 5, (x % 4 < 2) ? '#f2c14e' : '#1b1d24');
  c.rect(0, 6, 16, 2, '#3b4252');
  [[2, 2], [13, 2]].forEach(([x, y]) => c.set(x, y, '#e0e6ef'));
  return c;
}

function drawDoor() {
  const c = new PixelCanvas(16, 16);
  c.rect(0, 0, 16, 16, '#566074');
  c.vline(0, 0, 15, '#2b2f3a');
  c.vline(15, 0, 15, '#2b2f3a');
  for (let y = 1; y < 16; y += 4) {
    c.hline(1, 14, y, '#7a849a');
    c.hline(1, 14, y + 1, '#3f4758');
  }
  c.rect(6, 6, 4, 4, '#3f4758');
  c.rect(7, 7, 2, 2, '#f2c14e');
  return c;
}

function drawSign() {
  const c = new PixelCanvas(16, 16);
  c.rect(7, 9, 2, 7, '#4b5263');
  c.rect(1, 1, 14, 9, '#2c3446');
  c.rect(2, 2, 12, 7, '#3d4a63');
  c.hline(3, 12, 4, '#c9d3e3');
  c.hline(3, 9, 6, '#c9d3e3');
  c.outline(OUTLINE);
  return c;
}

function drawLight(on) {
  const c = new PixelCanvas(16, 16);
  if (on) c.circle(8, 8, 5, '#5df28a33');
  c.rect(5, 5, 6, 6, '#2b2f3a');
  c.rect(6, 6, 4, 4, on ? '#5df28a' : '#ff4d4d');
  c.set(6, 6, on ? '#c8ffd9' : '#ffb3b3');
  return c;
}

function drawSpark(frame) {
  const c = new PixelCanvas(16, 16);
  const pts = frame === 0 ? [[8, 4], [7, 6], [9, 8], [8, 10], [6, 12]] : [[5, 5], [8, 7], [11, 6], [9, 10], [10, 12]];
  pts.forEach(([x, y]) => { c.set(x, y, '#ffffff'); c.set(x + 1, y, '#9df0ff'); });
  return c;
}

/* 16×32 */
function drawCoil(frame) {
  const c = new PixelCanvas(16, 32);
  c.rect(3, 27, 10, 5, '#3b4252');
  c.hline(3, 12, 27, '#6b7385');
  c.rect(6, 10, 4, 17, '#4b5263');
  for (let y = 12; y < 27; y += 2) c.hline(5, 10, y, '#c9773a');
  const on = frame !== 'coil_off';
  c.circle(8, 6, 4, on ? '#9df0ff' : '#6b7385');
  c.circle(8, 6, 2, on ? '#ffffff' : '#8a92a3');
  if (on) {
    const random = seeded(frame === 'coil_on0' ? 5 : 9);
    for (let i = 0; i < 3; i += 1) {
      let x = 8;
      let y = 6;
      const dir = random() < 0.5 ? -1 : 1;
      for (let s = 0; s < 6; s += 1) {
        x += dir;
        y += random() < 0.5 ? -1 : 1;
        c.set(x, y, '#c9f7ff');
      }
    }
  }
  c.outline(OUTLINE);
  return c;
}

function drawRelay(on) {
  const c = new PixelCanvas(16, 32);
  c.rect(1, 8, 14, 24, '#3b4252');
  c.rect(2, 9, 12, 22, '#4a5163');
  c.rect(4, 12, 8, 6, '#1d212b');
  c.rect(5, 13, 6, 4, on ? '#5df28a' : '#ff4d4d');
  c.set(5, 13, on ? '#c8ffd9' : '#ffb3b3');
  for (let y = 21; y < 29; y += 3) c.hline(4, 11, y, '#2b2f3a');
  c.rect(6, 2, 4, 6, '#6b7385');
  c.vline(8, 0, 2, on ? '#9df0ff' : '#59606f');
  if (on) c.circle(8, 15, 6, '#5df28a22');
  c.outline(OUTLINE);
  return c;
}

/* 32×48 */
function drawExit(open) {
  const c = new PixelCanvas(32, 48);
  c.rect(1, 8, 30, 40, '#3b4252');
  c.rect(2, 9, 28, 39, '#566074');
  c.rect(6, 14, 20, 34, open ? '#0f2a1c' : '#2b2f3a');
  if (open) {
    for (let y = 14; y < 48; y += 1) {
      const t = (y - 14) / 34;
      c.hline(7, 24, y, [Math.round(30 + 60 * t), Math.round(120 + 90 * t), Math.round(80 + 40 * t), 255]);
    }
    c.rect(10, 40, 12, 8, '#c8ffd9');
  } else {
    for (let y = 15; y < 48; y += 3) c.hline(7, 24, y, '#4a5163');
    for (let x = 7; x <= 24; x += 1) c.set(x, 44, (x % 4 < 2) ? '#f2c14e' : '#1b1d24');
  }
  // Placa por cima: seta e luz de estado.
  c.rect(8, 0, 16, 7, '#1d212b');
  const color = open ? '#5df28a' : '#ff4d4d';
  c.hline(11, 18, 3, color);
  c.line(18, 1, 20, 3, color);
  c.line(18, 5, 20, 3, color);
  c.rect(3, 10, 2, 3, color);
  c.rect(27, 10, 2, 3, color);
  c.outline(OUTLINE);
  return c;
}

/* ------------------------------------------------------------------ */
/* Tiles e fundos                                                      */
/* ------------------------------------------------------------------ */

function drawTile(kind) {
  const c = new PixelCanvas(16, 16);
  c.rect(0, 0, 16, 16, '#3c4456');
  c.hline(0, 15, 8, '#343b4b');
  c.vline(0, 0, 15, '#323848');
  c.vline(15, 0, 15, '#465068');
  [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([x, y]) => c.set(x, y, '#56607a'));
  if (kind === 'innerAlt') {
    c.rect(5, 4, 6, 8, '#323848');
    for (let y = 5; y < 12; y += 2) c.hline(6, 9, y, '#252b38');
  }
  if (kind === 'top' || kind === 'single') {
    c.rect(0, 0, 16, 4, '#7f8aa0');
    c.hline(0, 15, 0, '#b8c2d4');
    c.hline(0, 15, 4, '#262c38');
    [[3, 2], [12, 2]].forEach(([x, y]) => c.set(x, y, '#d8dfeb'));
  }
  if (kind === 'bottom' || kind === 'single') {
    c.hline(0, 15, 15, '#1d212b');
    c.hline(0, 15, 14, '#2c3242');
  }
  if (kind === 'girder') {
    c.rect(0, 0, 16, 16, '#00000000');
    for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) c.clear(x, y);
    c.rect(0, 0, 16, 3, '#4b5263');
    c.rect(0, 13, 16, 3, '#4b5263');
    c.line(0, 13, 7, 3, '#3b4252', 2);
    c.line(8, 3, 15, 13, '#3b4252', 2);
  }
  return c;
}

function drawBackWall() {
  const c = new PixelCanvas(64, 64);
  c.rect(0, 0, 64, 64, '#1a1f2b');
  for (let y = 0; y < 64; y += 16) c.hline(0, 63, y, '#222837');
  for (let x = 0; x < 64; x += 32) c.vline(x, 0, 63, '#151924');
  [[4, 4], [28, 4], [36, 4], [60, 4], [4, 36], [28, 36], [36, 36], [60, 36]].forEach(([x, y]) => c.set(x, y, '#2c3446'));
  // Cano vertical com braçadeiras.
  c.rect(46, 0, 6, 64, '#232a39');
  c.vline(47, 0, 63, '#2e3749');
  for (let y = 6; y < 64; y += 20) c.rect(45, y, 8, 3, '#2b3343');
  // Grelha de ventilação.
  c.rect(8, 40, 14, 10, '#161a24');
  for (let y = 41; y < 50; y += 2) c.hline(9, 20, y, '#202634');
  return c;
}

function drawBackFar() {
  const c = new PixelCanvas(256, 128);
  c.rect(0, 0, 256, 128, '#10131c');
  // Janelas altas com luz difusa.
  for (let i = 0; i < 4; i += 1) {
    const x = 14 + i * 64;
    c.rect(x, 14, 30, 58, '#1b2333');
    for (let y = 16; y < 70; y += 1) {
      const t = (y - 16) / 54;
      c.hline(x + 2, x + 27, y, [Math.round(30 + 10 * t), Math.round(44 + 12 * t), Math.round(70 + 18 * t), 255]);
    }
    c.vline(x + 15, 14, 71, '#141a26');
    c.hline(x, x + 29, 43, '#141a26');
  }
  // Silhuetas de máquinas e chaminés.
  const random = seeded(42);
  let x = 0;
  while (x < 256) {
    const w = 18 + Math.floor(random() * 30);
    const h = 30 + Math.floor(random() * 40);
    c.rect(x, 128 - h, w, h, '#0b0e15');
    if (random() < 0.5) c.rect(x + 4, 128 - h - 16, 5, 16, '#0b0e15');
    if (random() < 0.6) c.set(x + 2 + Math.floor(random() * (w - 4)), 128 - h + 6, '#f2c14e55');
    x += w + Math.floor(random() * 8);
  }
  // Viga horizontal.
  c.rect(0, 6, 256, 4, '#151a25');
  for (let gx = 0; gx < 256; gx += 16) c.line(gx, 6, gx + 8, 9, '#1c2231');
  return c;
}

/* ------------------------------------------------------------------ */
/* Logótipo (fonte bitmap própria 5×7)                                */
/* ------------------------------------------------------------------ */

const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  Á: ['00010', '00100', '01110', '10001', '11111', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function drawText(c, text, x0, y0, scale, colorAt) {
  let x = x0;
  for (const ch of text) {
    const glyph = GLYPHS[ch];
    glyph.forEach((row, gy) => {
      [...row].forEach((bit, gx) => {
        if (bit === '1') c.rect(x + gx * scale, y0 + gy * scale, scale, scale, colorAt(gy));
      });
    });
    x += (ch === ' ' ? 4 : 6) * scale;
  }
}

function drawLogo() {
  const scale = 3;
  const lines = ['A FÁBRICA', 'DOS ECOS'];
  const width = 9 * 6 * scale + 16;
  const c = new PixelCanvas(width, 2 * 9 * scale + 18);
  const gradient = ['#ffe38a', '#ffd166', '#f5c542', '#f2a33a', '#f28c38', '#e0702a', '#c4601f'];
  lines.forEach((line, i) => {
    // Alinhado à esquerda: o logótipo vive no canto do menu, por cima da lista.
    const x = 6;
    const y = 6 + i * 9 * scale + i * 4;
    // O "eco": cópia ciano deslocada por trás das letras.
    drawText(c, line, x + 4, y + 3, scale, () => '#6fe3ff66');
    drawText(c, line, x, y, scale, (gy) => gradient[gy]);
  });
  c.outline(OUTLINE);
  return c;
}

/* ------------------------------------------------------------------ */
/* Montagem das folhas                                                 */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Interface                                                           */
/* ------------------------------------------------------------------ */

/**
 * Placa de metal rebitada para os painéis do HUD e da pausa. O CSS usa-a
 * como border-image: os cantos (6 px, com o rebite) ficam fixos e o meio
 * estica, por isso o centro tem de ser liso.
 */
function drawPanel() {
  const c = new PixelCanvas(24, 24);
  c.rect(0, 0, 24, 24, '#1b202c');
  c.rect(1, 1, 22, 22, '#232a38');
  c.hline(1, 22, 1, '#3c4456'); // luz por cima
  c.vline(1, 1, 22, '#323a4c');
  c.hline(1, 22, 22, '#151922'); // sombra por baixo
  c.vline(22, 1, 22, '#181c26');
  for (const [x, y] of [[3, 3], [19, 3], [3, 19], [19, 19]]) {
    c.rect(x, y, 2, 2, '#56607a');
    c.set(x, y, '#8a94ab');
    c.set(x + 1, y + 1, '#2c3242');
  }
  c.rect(6, 6, 12, 12, '#232a38');
  return c;
}

/** Faixa de aviso amarela e preta (repete na horizontal). */
function drawStripe() {
  const c = new PixelCanvas(8, 4);
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 8; x += 1) c.set(x, y, (x + y) % 8 < 4 ? '#f5c542' : '#1b1d24');
  }
  return c;
}

/** Prancheta com uma ordem de trabalho: o ícone do objetivo. */
function drawObjectiveIcon() {
  const c = new PixelCanvas(10, 12);
  c.rect(1, 1, 8, 11, '#c9d3e3');
  c.rect(2, 2, 6, 9, '#e9ecf4');
  c.rect(3, 0, 4, 2, '#f08a3c');
  c.hline(3, 6, 4, '#56607a');
  c.hline(3, 6, 6, '#56607a');
  c.hline(3, 5, 8, '#56607a');
  c.outline(OUTLINE);
  return c;
}

/* Bandeiras das línguas, simplificadas para 16×11 px. */
function drawFlagPt() {
  const c = new PixelCanvas(16, 11);
  c.rect(0, 0, 6, 11, '#1f7a3a');
  c.rect(6, 0, 10, 11, '#d52b1e');
  c.circle(6, 5, 3, '#f5c542');
  c.rect(5, 4, 3, 3, '#d52b1e');
  c.set(6, 5, '#ffffff');
  return c;
}

function drawFlagGb() {
  const c = new PixelCanvas(16, 11);
  c.rect(0, 0, 16, 11, '#1d3f8c');
  c.line(0, 0, 15, 10, '#ffffff', 2);
  c.line(0, 10, 15, 0, '#ffffff', 2);
  c.line(0, 0, 15, 10, '#c8102e');
  c.line(0, 10, 15, 0, '#c8102e');
  c.rect(6, 0, 4, 11, '#ffffff');
  c.rect(0, 4, 16, 3, '#ffffff');
  c.rect(7, 0, 2, 11, '#c8102e');
  c.rect(0, 5, 16, 1, '#c8102e');
  return c;
}

function drawFlagEs() {
  const c = new PixelCanvas(16, 11);
  c.rect(0, 0, 16, 11, '#c60b1e');
  c.rect(0, 3, 16, 5, '#ffc400');
  c.rect(4, 4, 2, 3, '#ad1519');
  c.set(4, 4, '#c9952a');
  return c;
}

const generated = [];

function sheet(name, drawFrame) {
  const layout = SHEETS[name];
  const c = new PixelCanvas(layout.frameWidth * layout.frames.length, layout.frameHeight);
  layout.frames.forEach((frame, i) => c.blit(drawFrame(frame), i * layout.frameWidth, 0));
  c.save(join(OUT, layout.file));
  generated.push(c);
  return c;
}

const irisFrames = {};
sheet('iris', (frame) => (irisFrames[frame] = drawIris(IRIS_POSES[frame])));
sheet('echo', (frame) => toEcho(irisFrames[frame]));
sheet('guardian', drawGuardian);
sheet('props', (frame) => {
  switch (frame) {
    case 'crate': return drawCrate();
    case 'plate_off': return drawPlate(false);
    case 'plate_on': return drawPlate(true);
    case 'hazard0': return drawHazard(0);
    case 'hazard1': return drawHazard(1);
    case 'hazard2': return drawHazard(2);
    case 'terminal0': return drawTerminal('idle');
    case 'terminal1': return drawTerminal('blink');
    case 'terminal_rec': return drawTerminal('rec');
    case 'checkpoint_off': return drawCheckpoint(false);
    case 'checkpoint_on': return drawCheckpoint(true);
    case 'dispenser': return drawDispenser();
    case 'lift': return drawLift();
    case 'door': return drawDoor();
    case 'sign': return drawSign();
    case 'light_off': return drawLight(false);
    case 'light_on': return drawLight(true);
    case 'spark0': return drawSpark(0);
    case 'spark1': return drawSpark(1);
    default: throw new Error(frame);
  }
});
sheet('tall', (frame) => (frame.startsWith('coil') ? drawCoil(frame) : drawRelay(frame === 'relay_on')));
sheet('exit', (frame) => drawExit(frame === 'open'));
sheet('tiles', drawTile);

drawBackWall().save(join(OUT, IMAGES.backWall));
drawBackFar().save(join(OUT, IMAGES.backFar));
drawLogo().save(join(OUT, IMAGES.logo));
drawPanel().save(join(OUT, IMAGES.uiPanel));
drawStripe().save(join(OUT, IMAGES.uiStripe));
drawObjectiveIcon().save(join(OUT, IMAGES.uiObjective));
drawFlagPt().save(join(OUT, IMAGES.flagPt));
drawFlagGb().save(join(OUT, IMAGES.flagGb));
drawFlagEs().save(join(OUT, IMAGES.flagEs));

// Favicon: o capacete de Íris, ampliado.
const favicon = new PixelCanvas(32, 32);
const head = drawIris(IRIS_POSES.idle0);
for (let y = 0; y < 12; y += 1) {
  for (let x = 1; x < 15; x += 1) {
    const pixel = head.get(x, y + 1);
    if (pixel[3] > 0) favicon.rect((x - 1) * 2 + 2, y * 2 + 4, 2, 2, pixel);
  }
}
favicon.save(join(OUT, '..', '..', '..', 'public', 'favicon.png'));

/*
 * Pré-visualização opcional (ASSET_PREVIEW=caminho.png): todas as folhas
 * ampliadas 4× numa só imagem, sobre fundo escuro, para rever a arte.
 */
if (process.env.ASSET_PREVIEW) {
  const scale = 4;
  const all = [...generated, drawLogo(), drawBackWall(), drawBackFar()];
  const width = Math.max(...all.map((c) => c.width)) * scale + 16;
  const height = all.reduce((sum, c) => sum + c.height * scale + 8, 8);
  const preview = new PixelCanvas(width, height);
  preview.rect(0, 0, width, height, '#2a2f3a');
  let y = 8;
  all.forEach((c) => {
    for (let py = 0; py < c.height; py += 1) {
      for (let px = 0; px < c.width; px += 1) {
        const pixel = c.get(px, py);
        if (pixel[3] > 0) preview.rect(8 + px * scale, y + py * scale, scale, scale, pixel);
      }
    }
    y += c.height * scale + 8;
  });
  preview.save(process.env.ASSET_PREVIEW);
}

console.log(`Assets gerados em ${OUT}`);
