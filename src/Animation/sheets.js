// layout das folhas de sprites
// o gerador de assets usa esse mesmo arquivo
// 16 px de arte = 1 metro no jogo
export const PIXELS_PER_METER = 16;

const CHARACTER_FRAMES = [
  'idle0', 'idle1',
  'run0', 'run1', 'run2', 'run3', 'run4', 'run5',
  'jump', 'fall',
  'push0', 'push1',
  'hurt', 'hold0', 'hold1', 'interact',
];

export const SHEETS = {
  iris: { file: 'iris.png', frameWidth: 16, frameHeight: 24, frames: CHARACTER_FRAMES },
  echo: { file: 'echo.png', frameWidth: 16, frameHeight: 24, frames: CHARACTER_FRAMES },
  guardian: {
    file: 'guardian.png',
    frameWidth: 32,
    frameHeight: 32,
    frames: ['walk0', 'walk1', 'walk2', 'walk3', 'alert0', 'alert1', 'charge0', 'charge1', 'stun0', 'stun1', 'off'],
  },
  props: {
    file: 'props.png',
    frameWidth: 16,
    frameHeight: 16,
    frames: [
      'crate', 'plate_off', 'plate_on', 'hazard0', 'hazard1', 'hazard2',
      'terminal0', 'terminal1', 'terminal_rec', 'checkpoint_off', 'checkpoint_on',
      'dispenser', 'lift', 'door', 'sign', 'light_off', 'light_on', 'spark0', 'spark1',
    ],
  },
  tall: {
    file: 'tall.png',
    frameWidth: 16,
    frameHeight: 32,
    frames: ['coil_off', 'coil_on0', 'coil_on1', 'relay_off', 'relay_on'],
  },
  exit: { file: 'exit.png', frameWidth: 32, frameHeight: 48, frames: ['closed', 'open'] },
  tiles: {
    file: 'tiles.png',
    frameWidth: 16,
    frameHeight: 16,
    frames: ['top', 'inner', 'innerAlt', 'bottom', 'single', 'girder'],
  },
};

// imagens soltas sem frames (fundos e interface)
export const IMAGES = {
  backWall: 'bg-wall.png', // 64×64 repete nos dois eixos
  backFar: 'bg-far.png', // 256×128 repete na horizontal
  logo: 'logo.png',
  // interface > placa de metal 9-slice faixa de aviso e ícone do objetivo
  uiPanel: 'ui-panel.png',
  uiStripe: 'ui-stripe.png',
  uiObjective: 'ui-objective.png',
  // bandeiras dos idiomas 16×11
  flagPt: 'flag-pt.png',
  flagGb: 'flag-gb.png',
  flagEs: 'flag-es.png',
};

export function frameIndex(sheetName, frameName) {
  const index = SHEETS[sheetName].frames.indexOf(frameName);
  if (index < 0) throw new Error(`Frame desconhecido: ${sheetName}/${frameName}`);
  return index;
}
