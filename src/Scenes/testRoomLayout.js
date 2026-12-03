/**
 * Dados da sala de teste (sem lógica). Unidades em metros; posições são centros.
 * Topo do chão em y = 0. O salto atinge ≈ 2,4 m.
 */
export const TEST_ROOM_LAYOUT = {
  bounds: { minX: -1, maxX: 33, minY: -1, maxY: 14 },
  spawn: { x: 2, y: 1 },
  platforms: [
    { x: 16, y: -0.5, halfWidth: 17, halfHeight: 0.5, color: 0x3a4152 }, // chão
    { x: -0.5, y: 7, halfWidth: 0.5, halfHeight: 7, color: 0x3a4152 }, // parede esquerda
    { x: 32.5, y: 7, halfWidth: 0.5, halfHeight: 7, color: 0x3a4152 }, // parede direita
    { x: 6, y: 1.75, halfWidth: 1.5, halfHeight: 0.25 }, // plataforma baixa (topo 2,0)
    { x: 10.5, y: 3.35, halfWidth: 1.5, halfHeight: 0.25 }, // plataforma alta (topo 3,6)
    { x: 15, y: 1.75, halfWidth: 1.5, halfHeight: 0.25 }, // plataforma baixa (topo 2,0)
    { x: 21, y: 1, halfWidth: 1, halfHeight: 1 }, // bloco/degrau: obriga a saltar (topo 2,0)
    { x: 28, y: 2.75, halfWidth: 3, halfHeight: 0.25 }, // varanda da saída (topo 3,0)
  ],
  crates: [{ x: 10.5, y: 6 }], // cai sobre a plataforma alta (topo 3,6)
  exit: { x: 30, y: 4, halfWidth: 0.8, halfHeight: 1 }, // assente na varanda
};
