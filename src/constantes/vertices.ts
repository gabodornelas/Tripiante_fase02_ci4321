// Mallas hechas a mano: el suelo, el cubo unitario y el quad.
//
// Usamos 24 vértices (4 por cara) y no 8 esquinas. Una esquina la comparten 3 caras, pero un vértice
// guarda una sola normal: para tener iluminación plana cada cara necesita su propia normal, y por lo
// tanto sus propios 4 vértices. Lo mismo pasa con las coordenadas de textura: una esquina tiene un (s, t)
// distinto en cada cara que toca.
import { SUELO_MITAD, SUELO_Y } from './elementosEscena';

/** Dos triángulos por cara, 36 índices. Cada cara: (0, 1, 2) y (0, 2, 3), ambos antihorarios vistos desde afuera. */
export const INDICES = new Uint16Array([
   0,  1,  2,   0,  2,  3, // +Z
   4,  5,  6,   4,  6,  7, // -Z
   8,  9, 10,   8, 10, 11, // +X
  12, 13, 14,  12, 14, 15, // -X
  16, 17, 18,  16, 18, 19, // +Y
  20, 21, 22,  20, 22, 23, // -Y
]);

const M = SUELO_MITAD;
const H = SUELO_Y;
/** Repetimos la textura una vez cada 1.5 unidades. Requiere gl.REPEAT. */
const REP = (2 * M) / 1.5;
/** En las paredes laterales del suelo la textura se repite menos en t, porque son bajas. */
const T_LADO = 0.67;

/** Paralelepípedo del suelo: 2M x H x 2M. */
export const PLANO_VERTICES = new Float32Array([
  //  x   y   z    nx  ny  nz    s    t
  // +Z (frente)
  -M,  0,  M,    0,  0,  1,   0,   0,
   M,  0,  M,    0,  0,  1,   REP, 0,
   M,  H,  M,    0,  0,  1,   REP, T_LADO,
  -M,  H,  M,    0,  0,  1,   0,   T_LADO,
  // -Z (atrás)
   M,  0, -M,    0,  0, -1,   0,   0,
  -M,  0, -M,    0,  0, -1,   REP, 0,
  -M,  H, -M,    0,  0, -1,   REP, T_LADO,
   M,  H, -M,    0,  0, -1,   0,   T_LADO,
  // +X (derecha)
   M,  0,  M,    1,  0,  0,   0,   0,
   M,  0, -M,    1,  0,  0,   REP, 0,
   M,  H, -M,    1,  0,  0,   REP, T_LADO,
   M,  H,  M,    1,  0,  0,   0,   T_LADO,
  // -X (izquierda)
  -M,  0, -M,   -1,  0,  0,   0,   0,
  -M,  0,  M,   -1,  0,  0,   REP, 0,
  -M,  H,  M,   -1,  0,  0,   REP, T_LADO,
  -M,  H, -M,   -1,  0,  0,   0,   T_LADO,
  // +Y (arriba: es la cara donde se ve el césped)
  -M,  H,  M,    0,  1,  0,   0,   0,
   M,  H,  M,    0,  1,  0,   REP, 0,
   M,  H, -M,    0,  1,  0,   REP, REP,
  -M,  H, -M,    0,  1,  0,   0,   REP,
  // -Y (abajo)
  -M,  0, -M,    0, -1,  0,   0,   0,
   M,  0, -M,    0, -1,  0,   REP, 0,
   M,  0,  M,    0, -1,  0,   REP, REP,
  -M,  0,  M,    0, -1,  0,   0,   REP,
]);

/**
 * Cubo unitario centrado en el origen (de -0.5 a 0.5). Con la matriz de modelo lo escalamos para obtener
 * el chasis del tanque, las cajas, los muros y el skybox. Usa los mismos INDICES.
 */
export const CAJA_VERTICES = new Float32Array([
  //   x     y     z     nx  ny  nz   s  t
  // +Z (frente)
  -0.5, -0.5,  0.5,    0,  0,  1,   0, 0,
   0.5, -0.5,  0.5,    0,  0,  1,   1, 0,
   0.5,  0.5,  0.5,    0,  0,  1,   1, 1,
  -0.5,  0.5,  0.5,    0,  0,  1,   0, 1,
  // -Z (atrás)
   0.5, -0.5, -0.5,    0,  0, -1,   0, 0,
  -0.5, -0.5, -0.5,    0,  0, -1,   1, 0,
  -0.5,  0.5, -0.5,    0,  0, -1,   1, 1,
   0.5,  0.5, -0.5,    0,  0, -1,   0, 1,
  // +X (derecha)
   0.5, -0.5,  0.5,    1,  0,  0,   0, 0,
   0.5, -0.5, -0.5,    1,  0,  0,   1, 0,
   0.5,  0.5, -0.5,    1,  0,  0,   1, 1,
   0.5,  0.5,  0.5,    1,  0,  0,   0, 1,
  // -X (izquierda)
  -0.5, -0.5, -0.5,   -1,  0,  0,   0, 0,
  -0.5, -0.5,  0.5,   -1,  0,  0,   1, 0,
  -0.5,  0.5,  0.5,   -1,  0,  0,   1, 1,
  -0.5,  0.5, -0.5,   -1,  0,  0,   0, 1,
  // +Y (arriba)
  -0.5,  0.5,  0.5,    0,  1,  0,   0, 0,
   0.5,  0.5,  0.5,    0,  1,  0,   1, 0,
   0.5,  0.5, -0.5,    0,  1,  0,   1, 1,
  -0.5,  0.5, -0.5,    0,  1,  0,   0, 1,
  // -Y (abajo)
  -0.5, -0.5, -0.5,    0, -1,  0,   0, 0,
   0.5, -0.5, -0.5,    0, -1,  0,   1, 0,
   0.5, -0.5,  0.5,    0, -1,  0,   1, 1,
  -0.5, -0.5,  0.5,    0, -1,  0,   0, 1,
]);

/**
 * Quad de 1 x 1 en el plano XY (z = 0), con la normal hacia +Z. Lo usamos para los arbustos
 * (billboards) y para todos los elementos de la interfaz.
 */
export const QUAD_VERTICES = new Float32Array([
  //   x     y    z    nx  ny  nz   s  t
  -0.5, -0.5,  0,    0,  0,  1,   0, 0,
   0.5, -0.5,  0,    0,  0,  1,   1, 0,
   0.5,  0.5,  0,    0,  0,  1,   1, 1,
  -0.5,  0.5,  0,    0,  0,  1,   0, 1,
]);

/** Dos triángulos antihorarios: (0, 1, 2) y (0, 2, 3). */
export const QUAD_INDICES = new Uint16Array([0, 1, 2, 0, 2, 3]);