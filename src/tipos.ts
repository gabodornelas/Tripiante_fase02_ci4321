// Tipos compartidos por todo el juego. No dependen de WebGL: describen sólo el estado y el árbol de escena.
import type { mat4 } from 'gl-matrix';

/** Blanco: una esfera que desaparece cuando la bala la toca. */
export interface Target {
  posicion: [number, number, number];
  activo: boolean;
  radio: number;
}

export interface EstadoBala {
  activo: boolean;
  posicion: [number, number, number];
  velocidad: [number, number, number];
}

/** Todo lo que la simulación necesita saber. Dibujar lo lee, pero nunca lo modifica. */
export interface State {
  // Tanque: posición sobre el suelo, rumbo de la base y giro de la torreta (radianes)
  tanqueX: number;
  tanqueZ: number;
  rumbo: number;
  anguloTorreta: number;
  /** Elevación del cañón en grados (entre ELEVACION_MIN y ELEVACION_MAX). */
  anguloCanon: number;
  // Ángulo acumulado de cada set de ruedas (radianes)
  giroRuedaIzq: number;
  giroRuedaDer: number;
  colorIndex: number;
  camara: number;
  targets: Target[];
  /** Nivel de potencia: índice dentro de POTENCIAS. */
  poder: number;
  puntaje: number;
  bala: EstadoBala;
  /** Posición del ojo de la cámara actual: la usan el skybox y los billboards. */
  ojo: [number, number, number];
  /** Verdadero mientras el tanque está empujando contra una caja o un muro. */
  rozando: boolean;
    /** Verdadero cuando se destruyeron todos los blancos. */
  victoria: boolean;
  /** Segundos transcurridos desde la victoria. */
  tiempoVictoria: number;
  /** Llamas que hay en el suelo. */
  fuegos: Arbusto[];
}

/**
 * Nodo del árbol de escena (un árbol n-ario).
 * - local: la transformación del nodo respecto de su padre, la armamos desde el estado.
 * - mundo: la transformación respecto del mundo = mundo del padre * local.
 */
export interface Nodo {
  local: mat4;
  mundo: mat4;
  hijos: Nodo[];
  /** Rellena `local` (llega como identidad). */
  actualizar?: (local: mat4, state: State) => void;
  /** Si devuelve false, no dibujamos el nodo ni a sus hijos. */
  visible?: () => boolean;
  /** Dibuja el nodo con su matriz de mundo ya calculada. */
  dibujar?: (mundo: mat4) => void;
  /** Distancia al ojo al cuadrado: sirve para ordenar los transparentes de atrás hacia adelante. */
  orden?: number;
}

/** Caja o muro. (x, z) es el centro sobre el suelo; el tamaño es ancho, alto y profundo. */
export interface Obstaculo {
  x: number;
  z: number;
  tamano: [number, number, number];
  tipo: 'caja' | 'muro';
}

/** Pared de un nivel: [x1, z1, x2, z2], los dos extremos de un segmento horizontal o vertical. */
export type Pared = readonly [number, number, number, number];

/** Posición de un blanco de un nivel: [x, y, z]. */
export type CoordTarget = readonly [number, number, number];

/** Arbusto: un billboard que sólo adorna. No colisiona con el tanque ni con la bala. */
export interface Arbusto {
  x: number;
  z: number;
  alto: number;
  /** Brillo en [0, 1]. Si no se indica, se dibuja con sus colores originales. */
  tono?: number;
}
