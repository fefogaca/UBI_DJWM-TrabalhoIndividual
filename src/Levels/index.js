import { oficina } from './oficina.js';
import { linha } from './linha.js';
import { armazem } from './armazem.js';
import { torre } from './torre.js';
import { nucleo } from './nucleo.js';

/** Fases pela ordem em que se jogam (dificuldade crescente). */
export const LEVELS = [oficina, linha, armazem, torre, nucleo];
