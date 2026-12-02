// Colores RGBA. Se multiplican con la textura (si la hay) y con la luz.
import type { Color } from '../vendor/ff/ff';

export const COLOR_BLANCO: Color = [1, 1, 1, 1];
export const COLOR_NEGRO: Color = [0, 0, 0, 1];
export const COLOR_OBJETIVO: Color = [1, 0.27, 0, 1];
export const COLOR_BALA: Color = COLOR_NEGRO;

/** Colores del vehículo. La tecla V los recorre en orden. */
export const COLORES_TANQUE: readonly Color[] = [
  [0.80, 0.70, 0.45, 1], // arena
  [0.45, 0.55, 0.80, 1], // azul acero
  [0.85, 0.30, 0.25, 1], // rojo
];

// Tintes de los materiales del escenario
export const TINTE_MURO: Color = [0.75, 0.75, 0.75, 1];
export const TINTE_CAJA: Color = [1, 0.85, 0.6, 1];

// Interfaz
export const UI_ENCENDIDO: Color = [1.0, 0.9, 0.3, 1];
export const UI_APAGADO: Color = [0.18, 0.18, 0.18, 1];
export const UI_GRIS: Color = [0.75, 0.75, 0.75, 1];
export const UI_ROJO: Color = [1, 0.1, 0.1, 1];
export const UI_FONDO: Color = [0.35, 0.3, 0.3, 0.75];
export const UI_FUERZA_ON: Color = [0.1, 1.0, 0.1, 1];
export const UI_FUERZA_OFF: Color = [0.0, 0.6, 0.1, 1];

// Tamaño del lienzo, color de fondo y espacio de la interfaz.---------------------------------------------------------------------

/** Color de fondo #506ff9 como flotantes en [0, 1]. */
export const CLEAR_COLOR: readonly [number, number, number, number] = [0x50 / 255, 0x6f / 255, 0xf9 / 255, 1];

/** Tamaño del buffer de dibujo en píxeles, en proporción 16:9. CSS lo ajusta a la ventana. */
export const CANVAS_WIDTH = window.innerWidth;
export const CANVAS_HEIGHT = window.innerWidth * (9 / 16);

/** La interfaz se dibuja en un rectángulo de 16 x 9 unidades con el origen abajo a la izquierda. */
export const UI_ANCHO = 16;
export const UI_ALTO = 9;

// Las tres cámaras y dónde colocamos el ojo en cada una.---------------------------------------------------------------------------

export const CAMARA_TERCERA = 0;
export const CAMARA_CENITAL = 1;
export const CAMARA_PRIMERA = 2;
export const CANTIDAD_CAMARAS = 3;

/** Tercera persona: detrás y arriba del tanque, en el marco local del tanque. */
export const OJO_TERCERA: readonly [number, number, number] = [0, 0.5, 1.2];
/** Tercera persona: el punto que mira, delante del tanque. */
export const MIRA_TERCERA: readonly [number, number, number] = [0, 0.3, -0.8];

/** Cenital: altura del ojo sobre el tanque. */
export const ALTURA_CENITAL = 2.2;

/** Primera persona: cuánto adelantamos el ojo respecto de la punta del cañón para no verle el borde. */
export const SEPARACION_OJO_CANON = 0.01;