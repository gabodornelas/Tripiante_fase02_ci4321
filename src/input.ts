// Fase 1: Procesamiento de la entrada de teclado
import { ELEVACION_MAX, ELEVACION_MIN, VEL_ELEVACION, VEL_TORRETA, limitar } from './constantes/elementosEscena';
import type { mat4 } from 'gl-matrix';
import { CANTIDAD_CAMARAS } from './constantes/visuales';
import { COLORES_TANQUE } from './constantes/visuales';
import { POTENCIAS } from './constantes/elementosEscena';
import { disparar } from './logica/disparo';
import { reiniciar } from './logica/reinicio';
import { iniciarAudio, sonidoDisparo, sonidoLaser, sonidoZoom } from './sonido';
import type { State } from './tipos';

// Teclado: el listener sólo registra qué pasó. Lo que hacemos con cada tecla se decide después, una vez por frame.

const mantenidas = new Set<string>(); // teclas que están abajo ahora (movimiento continuo)
const pulsadas = new Set<string>();   // teclas pulsadas desde el último frame (acciones de una sola vez)

/**
 * alPulsarTecla se llama en cada pulsación: los navegadores bloquean el audio hasta que
 * el usuario interactúa, así que es el momento de intentar iniciarlo.
 */
export function iniciarTeclado(alPulsarTecla: () => void): void {
  window.addEventListener('keydown', (e) => {
    alPulsarTecla();
    // Evitamos que la página haga scroll con espacio y flechas
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) pulsadas.add(e.code); // mantener una tecla cuenta como una sola pulsación
    mantenidas.add(e.code);
  });
  window.addEventListener('keyup', (e) => mantenidas.delete(e.code));
  // Al cambiar de ventana no llega el keyup: vaciamos para evitar teclas "pegadas"
  window.addEventListener('blur', () => mantenidas.clear());
}

export const estaAbajo = (codigo: string): boolean => mantenidas.has(codigo);
export const fuePulsada = (codigo: string): boolean => pulsadas.has(codigo);
export const limpiarPulsadas = (): void => pulsadas.clear();

// Controles continuos: mientras la tecla está abajo, el efecto se aplica en cada frame.------------------------------------------------

/** Convierte un par de teclas en un eje: +1 si sólo está la positiva, -1 si sólo la negativa, 0 si ninguna o ambas. */
function eje(positiva: string, negativa: string): number {
  return (estaAbajo(positiva) ? 1 : 0) - (estaAbajo(negativa) ? 1 : 0);
}

/** W/S avanzan y retroceden; A/D giran la base a la izquierda y a la derecha. */
export function leerMovimiento(): { avance: number; giro: number } {
  return { avance: eje('KeyW', 'KeyS'), giro: eje('KeyA', 'KeyD') };
}

/** Flechas izquierda/derecha giran la torreta; arriba/abajo suben y bajan el cañón. */
export function apuntar(dt: number, state: State): void {
  state.anguloTorreta += eje('ArrowLeft', 'ArrowRight') * VEL_TORRETA * dt;

  // El ángulo de elevación se mide desde la vertical: bajarlo levanta el cañón respecto del horizonte
  const cambio = eje('ArrowDown', 'ArrowUp') * VEL_ELEVACION * dt;
  state.anguloCanon = limitar(state.anguloCanon + cambio, ELEVACION_MIN, ELEVACION_MAX);
}

// Acciones de una sola vez: C cámara, V color, R reinicio, 1/2/3/F potencia, Espacio disparo.----------------------------------------
// Cada tecla numérica elige directamente un nivel de potencia.
const TECLAS_POTENCIA: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2 };

function elegirPotencia(state: State, nivel: number): void {
  state.poder = nivel;
  sonidoLaser();
}

/** canonMundo es la matriz de mundo del cañón: de ahí sale la bala. */
export function procesarAcciones(state: State, canonMundo: mat4): void {
  if (fuePulsada('KeyV')) state.colorIndex = (state.colorIndex + 1) % COLORES_TANQUE.length;

  if (fuePulsada('KeyC')) {
    state.camara = (state.camara + 1) % CANTIDAD_CAMARAS;
    sonidoZoom();
  }

  for (const [tecla, nivel] of Object.entries(TECLAS_POTENCIA)) {
    if (fuePulsada(tecla)) elegirPotencia(state, nivel);
  }
  if (fuePulsada('KeyF')) elegirPotencia(state, (state.poder + 1) % POTENCIAS.length);

  if (fuePulsada('KeyR')) {
    reiniciar(state);
    iniciarTeclado(iniciarAudio);
  } else if (fuePulsada('Space')) {
    if (disparar(canonMundo, state)) sonidoDisparo(); // sólo suena si realmente salió una bala
  }

  limpiarPulsadas();
}
