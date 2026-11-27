// lê os mapas ascii das fases
// cada linha é uma fila de tiles de 1 m e a primeira é a de cima
//   #  bloco de metal         ^  chão elétrico
//   .  vazio                  P  começo da íris
//   C  caixa                  U  repositor de caixas
//   T  terminal do eco        K  checkpoint
//   X  saída (canto de baixo à esquerda ocupa 2×3)
//   S  placa de dica (textos em signs)
//   G  guardião               a-z  placas (o id é a letra)
//   0-9  dispositivos em devices (portas elevadores bobinas relés)
// y = 0 é a fila de baixo
export const MARKER_PATTERN = /^[A-Za-z0-9]$/;

export function parseLevelMap(map) {
  const height = map.length;
  const width = Math.max(...map.map((row) => row.length));
  const solid = Array.from({ length: height }, () => new Array(width).fill(false));
  const hazard = Array.from({ length: height }, () => new Array(width).fill(false));
  const markers = [];

  map.forEach((row, r) => {
    const y = height - 1 - r;
    [...row].forEach((ch, x) => {
      if (ch === '#' || ch === '^') solid[y][x] = true;
      if (ch === '^') hazard[y][x] = true;
      if (MARKER_PATTERN.test(ch)) markers.push({ ch, x, y });
    });
  });

  return { width, height, solid, hazard, markers };
}

// junta células sólidas em retângulos grandes pra ter menos colliders
export function mergeSolidRects(grid) {
  const height = grid.length;
  const width = grid[0]?.length ?? 0;
  const used = Array.from({ length: height }, () => new Array(width).fill(false));
  const rects = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!grid[y][x] || used[y][x]) continue;
      let w = 1;
      while (x + w < width && grid[y][x + w] && !used[y][x + w]) w += 1;
      let h = 1;
      const rowFree = (yy) => {
        for (let i = 0; i < w; i += 1) if (!grid[yy][x + i] || used[yy][x + i]) return false;
        return true;
      };
      while (y + h < height && rowFree(y + h)) h += 1;
      for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) used[y + j][x + i] = true;
      rects.push({ x, y, w, h });
    }
  }
  return rects;
}

// faixas horizontais seguidas (pros sensores de perigo)
export function horizontalRuns(grid) {
  const runs = [];
  grid.forEach((row, y) => {
    let start = -1;
    row.forEach((cell, x) => {
      if (cell && start < 0) start = x;
      if ((!cell || x === row.length - 1) && start >= 0) {
        const end = cell ? x : x - 1;
        runs.push({ x: start, y, w: end - start + 1 });
        start = -1;
      }
    });
  });
  return runs;
}

// construtor de mapa por coordenada (x pra direita e y pra cima)
// no fim sai o mesmo mapa ascii que o parseLevelMap lê
export class MapBuilder {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.cells = Array.from({ length: height }, () => new Array(width).fill('.'));
    this.signs = {};
  }

  fill(x, y, w, h, ch = '#') {
    for (let j = y; j < y + h; j += 1) {
      for (let i = x; i < x + w; i += 1) {
        if (j < 0 || j >= this.height || i < 0 || i >= this.width) throw new Error(`Fora do mapa: ${i},${j}`);
        this.cells[j][i] = ch;
      }
    }
    return this;
  }

  clear(x, y, w = 1, h = 1) {
    return this.fill(x, y, w, h, '.');
  }

  put(x, y, ch) {
    return this.fill(x, y, 1, 1, ch);
  }

  // moldura sólida (chão teto e paredes)
  frame() {
    this.fill(0, 0, this.width, 1);
    this.fill(0, this.height - 1, this.width, 1);
    this.fill(0, 0, 1, this.height);
    this.fill(this.width - 1, 0, 1, this.height);
    return this;
  }

  sign(x, y, text) {
    this.put(x, y, 'S');
    this.signs[`${x},${y}`] = text;
    return this;
  }

  // linhas do mapa de cima pra baixo
  rows() {
    return this.cells.map((row) => row.join('')).reverse();
  }
}
