/*
 * Mini-biblioteca de pixel art para o gerador de assets do jogo.
 * Desenha em memória (RGBA) e grava PNG sem dependências externas
 * (zlib e CRC32 do próprio Node).
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

/** '#rrggbb' ou '#rrggbbaa' → [r, g, b, a]. */
export function hex(color) {
  const value = color.replace('#', '');
  const alpha = value.length === 8 ? parseInt(value.slice(6, 8), 16) : 255;
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
    alpha,
  ];
}

export class PixelCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x, y) {
    if (!this.inside(x, y)) return [0, 0, 0, 0];
    const i = (y * this.width + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }

  /** Pinta um pixel (cores com alfa são misturadas por cima). */
  set(x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (!this.inside(x, y) || !color) return;
    const [r, g, b, a] = typeof color === 'string' ? hex(color) : color;
    const i = (y * this.width + x) * 4;
    if (a === 255 || this.data[i + 3] === 0) {
      this.data.set([r, g, b, a], i);
      return;
    }
    const t = a / 255;
    this.data[i] = this.data[i] * (1 - t) + r * t;
    this.data[i + 1] = this.data[i + 1] * (1 - t) + g * t;
    this.data[i + 2] = this.data[i + 2] * (1 - t) + b * t;
    this.data[i + 3] = Math.max(this.data[i + 3], a);
  }

  clear(x, y) {
    if (!this.inside(x, y)) return;
    this.data.fill(0, (y * this.width + x) * 4, (y * this.width + x) * 4 + 4);
  }

  rect(x, y, w, h, color) {
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.set(x + i, y + j, color);
  }

  hline(x1, x2, y, color) {
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x += 1) this.set(x, y, color);
  }

  vline(x, y1, y2, color) {
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y += 1) this.set(x, y, color);
  }

  /** Linha de Bresenham com espessura opcional (quadrado de lado `size`). */
  line(x0, y0, x1, y1, color, size = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.rect(x0, y0, size, size, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  circle(cx, cy, radius, color) {
    for (let y = -radius; y <= radius; y += 1) {
      for (let x = -radius; x <= radius; x += 1) {
        if (x * x + y * y <= radius * radius + radius * 0.6) this.set(cx + x, cy + y, color);
      }
    }
  }

  /** Contorno de 1 px à volta dos pixels opacos (vizinhança de 4). */
  outline(color, { dashed = false, alphaThreshold = 1 } = {}) {
    const mask = [];
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        if (this.get(x, y)[3] >= alphaThreshold) continue;
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]]
          .some(([ox, oy]) => this.get(x + ox, y + oy)[3] >= alphaThreshold);
        if (near && (!dashed || (x + y) % 3 !== 0)) mask.push([x, y]);
      }
    }
    mask.forEach(([x, y]) => this.set(x, y, color));
  }

  /** Substitui cores segundo uma função (r,g,b,a) → cor|null. */
  map(fn) {
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        const pixel = this.get(x, y);
        if (pixel[3] === 0) continue;
        const next = fn(pixel, x, y);
        if (next === null) this.clear(x, y);
        else if (next) {
          const i = (y * this.width + x) * 4;
          this.data.set(typeof next === 'string' ? hex(next) : next, i);
        }
      }
    }
  }

  /** Copia outra tela para (dx, dy), com espelho horizontal opcional. */
  blit(source, dx, dy, { flipX = false } = {}) {
    for (let y = 0; y < source.height; y += 1) {
      for (let x = 0; x < source.width; x += 1) {
        const pixel = source.get(flipX ? source.width - 1 - x : x, y);
        if (pixel[3] > 0) this.set(dx + x, dy + y, pixel);
      }
    }
  }

  toPNG() {
    const raw = Buffer.alloc((this.width * 4 + 1) * this.height);
    for (let y = 0; y < this.height; y += 1) {
      raw[y * (this.width * 4 + 1)] = 0; // filtro "None"
      Buffer.from(this.data.buffer, y * this.width * 4, this.width * 4)
        .copy(raw, y * (this.width * 4 + 1) + 1);
    }
    const header = Buffer.alloc(13);
    header.writeUInt32BE(this.width, 0);
    header.writeUInt32BE(this.height, 4);
    header[8] = 8; // bits por canal
    header[9] = 6; // RGBA
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]);
  }

  save(path) {
    writeFileSync(path, this.toPNG());
  }
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Gerador pseudoaleatório determinístico (para detalhes repetíveis). */
export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
