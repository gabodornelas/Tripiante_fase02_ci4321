// Nivel 1: el laberinto y los blancos. Todo son coordenadas del mundo (el suelo va de -4.5 a 4.5 en X y en Z).

/** Alto de las paredes. Con 0.8 una bala disparada desde dentro del pasillo no las salta: hay que recorrer el laberinto. */
export const ALTO_PAREDES = 0.8;
/** Grosor de las paredes. Los pasillos miden 1.0, así que quedan 0.9 libres para el tanque (diámetro de colisión 0.4). */
export const GROSOR_PAREDES = 0.1;

/**
 * Paredes: [x1, z1, x2, z2], los dos extremos del segmento. Sólo horizontales (z1 = z2) o verticales (x1 = x2).
 */
export const PAREDES: readonly (readonly [number, number, number, number])[] = [
  // Horizontales
  [-4.5, -4.5, -2.5, -4.5],
  [-1.5, -4.5,  4.5, -4.5],
  [-1.5, -3.5,  3.5, -3.5],
  [-2.5, -2.5,  2.5, -2.5],
  [ 3.5, -2.5,  4.5, -2.5],
  [-3.5, -1.5,  2.5, -1.5],
  [-2.5, -0.5,  3.5, -0.5],
  [-2.5,  0.5,  1.5,  0.5],
  [ 2.5,  0.5,  3.5,  0.5],
  [-3.5,  1.5,  1.5,  1.5],
  [-4.5,  2.5,  1.5,  2.5],
  [ 2.5,  2.5,  4.5,  2.5],
  // Verticales
  [-4.5, -4.5, -4.5,  2.5],
  [-3.5, -3.5, -3.5,  1.5],
  [-2.5, -4.5, -2.5, -2.5],
  [-2.5, -0.5, -2.5,  0.5],
  [ 1.5,  1.5,  1.5,  2.5],
  [ 2.5,  0.5,  2.5,  2.5],
  [ 3.5, -3.5,  3.5, -0.5],
  [ 3.5,  0.5,  3.5,  1.5],
  [ 4.5, -4.5,  4.5,  2.5],
];

/**
 * Blancos: [x, y, z]. Flotan entre 0.2 y 0.3 sobre el suelo (que está en y = 0.5), en el centro de un pasillo.
 * Van de lo más cercano a la entrada a lo más lejano.
 */
export const TARGETS: readonly (readonly [number, number, number])[] = [
  [ 3.0, 0.72,  1.0], // callejón junto a la entrada
  [-4.0, 0.70, -2.0], // pasillo exterior izquierdo
  [ 4.0, 0.80, -3.0], // callejón sin salida de la derecha
];
