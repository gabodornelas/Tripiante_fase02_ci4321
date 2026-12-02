import {
  OBSTACULOS, SUELO_Y, GRAVEDAD, RADIO_BALA,
  RUEDA_RADIO, RUEDA_VIA, TANQUE_LIMITE, TANQUE_RADIO, VEL_GIRO, VEL_TANQUE, limitar
} from '../constantes/elementosEscena';
import type { EstadoBala, State, Obstaculo } from '../tipos';
import { ALTO_FUEGO, ESPERA_FUEGO, MAX_FUEGOS, SEPARACION_FUEGO, FUEGO_DISTANCIA, FUEGO_FILA, FUEGO_LATERAL } from '../constantes/elementosEscena';

// Física de la bala: movimiento parabólico y colisiones con el suelo, los obstáculos y los blancos.
export function actualizarFisica(dt: number, state: State): void {
  const bala = state.bala;
  if (!bala.activo) return;

  moverBala(bala, dt);

  if (balaTocaSuelo(bala) || balaTocaObstaculo(bala)) {
    bala.activo = false; // la bala desaparece al chocar
    return;
  }
  detectarColisiones(state);
}

/**
 * Integración del movimiento con aceleración constante (la gravedad sólo afecta a Y):
 *   posición += v * dt + 1/2 * a * dt²,   velocidad += a * dt
 */
function moverBala(bala: EstadoBala, dt: number): void {
  bala.posicion[0] += bala.velocidad[0] * dt;
  bala.posicion[1] += bala.velocidad[1] * dt - 0.5 * GRAVEDAD * dt * dt;
  bala.posicion[2] += bala.velocidad[2] * dt;
  bala.velocidad[1] -= GRAVEDAD * dt;
}

function balaTocaSuelo(bala: EstadoBala): boolean {
  return bala.posicion[1] - RADIO_BALA <= SUELO_Y;
}

/** Esfera contra caja alineada a los ejes: comparamos la distancia en X y en Z contra la mitad de la caja más el radio. */
function balaTocaObstaculo(bala: EstadoBala): boolean {
  const [bx, by, bz] = bala.posicion;
  return OBSTACULOS.some(
    (o) =>
      Math.abs(bx - o.x) < o.tamano[0] / 2 + RADIO_BALA &&
      Math.abs(bz - o.z) < o.tamano[2] / 2 + RADIO_BALA &&
      by - RADIO_BALA < SUELO_Y + o.tamano[1],
  );
}

/** Esfera contra esfera: chocan si la distancia entre centros es menor que la suma de los radios. */
export function detectarColisiones(state: State): void {
  if (!state.bala.activo) return;

  for (const target of state.targets) {
    if (!target.activo) continue; // ignoramos los blancos ya destruidos

    const dx = state.bala.posicion[0] - target.posicion[0];
    const dy = state.bala.posicion[1] - target.posicion[1];
    const dz = state.bala.posicion[2] - target.posicion[2];

    // Comparamos distancias al cuadrado para evitar la raíz cuadrada
    const distanciaCuadrada = dx * dx + dy * dy + dz * dz;
    const sumaRadios = RADIO_BALA + target.radio;

    if (distanciaCuadrada < sumaRadios * sumaRadios) {
      target.activo = false;
      state.bala.activo = false;
      state.puntaje++;
      break; // una misma bala no destruye dos blancos a la vez
    }
  }
}

// Movimiento del tanque: avance, giro, límites del suelo, colisión con obstáculos y giro de las ruedas.------------------------------

/**
 * avance: +1 adelante (W), -1 atrás (S). giro: +1 a la izquierda (A), -1 a la derecha (D).
 */
export function moverTanque(dt: number, avance: number, giro: number, state: State): void {
  const xAntes = state.tanqueX;
  const zAntes = state.tanqueZ;

  // rotateY positivo es antihorario visto desde arriba, es decir, hacia la izquierda
  const dAngulo = giro * VEL_GIRO * dt;
  state.rumbo += dAngulo;

  // El frente local es -Z. Después de rotar por el rumbo, la dirección de avance en el mundo es (-sin, -cos).
  const fx = -Math.sin(state.rumbo);
  const fz = -Math.cos(state.rumbo);
  state.tanqueX += fx * avance * VEL_TANQUE * dt;
  state.tanqueZ += fz * avance * VEL_TANQUE * dt;

  state.tanqueX = limitar(state.tanqueX, -TANQUE_LIMITE, TANQUE_LIMITE);
  state.tanqueZ = limitar(state.tanqueZ, -TANQUE_LIMITE, TANQUE_LIMITE);
  state.rozando = resolverColisionTanque(state);

  // Distancia realmente avanzada en la dirección del frente (si chocó contra algo, es menor)
  const distancia = (state.tanqueX - xAntes) * fx + (state.tanqueZ - zAntes) * fz;
  girarRuedas(state, distancia, dAngulo);
}

/**
 * Cada lado rueda lo que avanzó ese lado: ángulo = arco / radio. Al girar a la izquierda (dAngulo > 0),
 * el lado izquierdo retrocede y el derecho avanza, como en un tanque real. Una rueda que avanza gira
 * hacia -Z, es decir, con ángulo decreciente alrededor de X.
 */
function girarRuedas(state: State, distancia: number, dAngulo: number): void {
  state.giroRuedaIzq -= (distancia - dAngulo * RUEDA_VIA) / RUEDA_RADIO;
  state.giroRuedaDer -= (distancia + dAngulo * RUEDA_VIA) / RUEDA_RADIO;
}

/** Círculo (el tanque) contra rectángulos (cajas y muros vistos desde arriba). Empuja al tanque hacia afuera. */
export function resolverColisionTanque(state: State): boolean {
  let choco = false;
  for (const o of OBSTACULOS) {
    if (empujarFuera(o, state)) choco = true;
  }
  return choco;
}

function empujarFuera(o: Obstaculo, state: State): boolean {
  const hx = o.tamano[0] / 2;
  const hz = o.tamano[2] / 2;

  // Punto del rectángulo más cercano al centro del tanque: el centro "recortado" a los límites del rectángulo
  const cx = limitar(state.tanqueX, o.x - hx, o.x + hx);
  const cz = limitar(state.tanqueZ, o.z - hz, o.z + hz);
  const dx = state.tanqueX - cx;
  const dz = state.tanqueZ - cz;
  const d2 = dx * dx + dz * dz;

  if (d2 >= TANQUE_RADIO * TANQUE_RADIO) return false; // no se tocan

  if (d2 > 1e-9) {
    // El centro está afuera: lo empujamos a lo largo de la línea que lo une con el punto más cercano
    const d = Math.sqrt(d2);
    state.tanqueX += (dx / d) * (TANQUE_RADIO - d);
    state.tanqueZ += (dz / d) * (TANQUE_RADIO - d);
  } else {
    salirPorLadoMasCercano(o, state);
  }
  return true;
}

/** Si el centro quedó dentro del rectángulo, no hay línea que seguir: salimos por el lado más cercano. */
function salirPorLadoMasCercano(o: Obstaculo, state: State): void {
  const hx = o.tamano[0] / 2;
  const hz = o.tamano[2] / 2;
  const izq = state.tanqueX - (o.x - hx);
  const der = o.x + hx - state.tanqueX;
  const atras = state.tanqueZ - (o.z - hz);
  const frente = o.z + hz - state.tanqueZ;
  const menor = Math.min(izq, der, atras, frente);

  if (menor === izq) state.tanqueX = o.x - hx - TANQUE_RADIO;
  else if (menor === der) state.tanqueX = o.x + hx + TANQUE_RADIO;
  else if (menor === atras) state.tanqueZ = o.z - hz - TANQUE_RADIO;
  else state.tanqueZ = o.z + hz + TANQUE_RADIO;
}

// Logica del fuego que deja la estela----------------------------------------------------------------------------

/** Las 6 llamas: [fila hacia atrás, posición lateral en múltiplos de FUEGO_LATERAL]. */
const PIRAMIDE: readonly (readonly [number, number])[] = [
  [0, -1], [0, 0], [0, 1], // fila 0: tres lado a lado
  [1, -0.5], [1, 0.5],     // fila 1: dos, en los huecos de la fila 0
  [2, 0],                  // fila 2: la punta
];

// Dónde estaba el tanque cuando dejó la última pirámide
let hayUltima = false;
let ultimaX = 0;
let ultimaZ = 0;

function agregar(state: State, x: number, z: number): void {
  if (state.fuegos.length >= MAX_FUEGOS) state.fuegos.shift(); // se apaga la llama más vieja
  state.fuegos.push({ x, z, alto: ALTO_FUEGO });
}

/** Se llama una sola vez, al destruir el último blanco. */
export function encenderVictoria(state: State): void {
  state.victoria = true;
  state.tiempoVictoria = 0;
  hayUltima = false;
}

/** Cada frame: pasados ESPERA_FUEGO segundos de victoria, deja una pirámide de 6 llamas detrás del tanque. */
export function dejarFuego(dt: number, state: State): void {
  if (!state.victoria) return;
  state.tiempoVictoria += dt;
  if (state.tiempoVictoria < ESPERA_FUEGO) return;

  // Sólo dejamos una pirámide nueva cuando el tanque se alejó lo suficiente de la anterior
  if (hayUltima && Math.hypot(state.tanqueX - ultimaX, state.tanqueZ - ultimaZ) < SEPARACION_FUEGO) return;
  hayUltima = true;
  ultimaX = state.tanqueX;
  ultimaZ = state.tanqueZ;

  // Ejes del tanque en el mundo: el frente es (-sin, -cos), así que "atrás" es (sin, cos)
  // y "derecha" es (cos, -sin).
  const atrasX = Math.sin(state.rumbo);
  const atrasZ = Math.cos(state.rumbo);
  const derX = Math.cos(state.rumbo);
  const derZ = -Math.sin(state.rumbo);

  for (const [fila, lado] of PIRAMIDE) {
    const atras = FUEGO_DISTANCIA + fila * FUEGO_FILA;
    const lateral = lado * FUEGO_LATERAL;
    agregar(state, state.tanqueX + atrasX * atras + derX * lateral, state.tanqueZ + atrasZ * atras + derZ * lateral);
  }
}