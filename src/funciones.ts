import {
  Target, State, Nodo, Arbusto, Obstaculo, Pared, CoordTarget, OBSTACULOS, SUELO_MITAD,
  TANQUE_INICIO_X, TANQUE_INICIO_Z, TANQUE_RUMBO_INICIO, TANQUE_RADIO, TANQUE_LIMITE_X, TANQUE_LIMITE_Z,
  VEL_TANQUE, VEL_GIRO, RUEDA_RADIO, RUEDA_VIA, CANON_ALTURA,
  CAMARA_TERCERA, CAMARA_CENITAL,
} from './constants'
import { vec3, mat4 } from 'gl-matrix';

// Tres niveles de velocidad inicial (v0)
export const POTENCIAS = [1.8, 2.3, 2.75]; // Nivel 1 (suave), Nivel 2 (medio), Nivel 3 (fuerte)

const RADIO_BALA = 0.024;

// ---------------------------------------------------------------------------
// Árbol de escena
// ---------------------------------------------------------------------------

/** Crea un nodo con sus matrices vacías. Los hijos se dibujan después del padre. */
export function nuevoNodo(
  opciones: Pick<Nodo, 'actualizar' | 'visible' | 'dibujar'>,
  hijos: Nodo[] = [],
): Nodo {
  return { local: mat4.create(), mundo: mat4.create(), hijos, ...opciones };
}

// Pila de matrices de mundo: el tope es la matriz del padre del nodo que se está visitando.
const pila: mat4[] = [];

/**
 * Recorre el árbol en profundidad y calcula la matriz de mundo de cada nodo.
 * mundo = mundo del padre * local. El orden importa: la matriz del padre va a la izquierda.
 */
export function actualizarArbol(raiz: Nodo, state: State): void {
  pila.length = 0;
  pila.push(mat4.create()); // identidad: el padre de la raíz es el mundo
  visitar(raiz, state);
}

function visitar(nodo: Nodo, state: State): void {
  mat4.identity(nodo.local);
  nodo.actualizar?.(nodo.local, state);
  mat4.multiply(nodo.mundo, pila[pila.length - 1], nodo.local);
  pila.push(nodo.mundo);                          // este nodo es el padre de sus hijos
  for (const hijo of nodo.hijos) visitar(hijo, state);
  pila.pop();                                     // al terminar con los hijos, se vuelve al padre
}

// ---------------------------------------------------------------------------
// Disparo y objetivos
// ---------------------------------------------------------------------------

export function disparar(modelCilindro: mat4, alturaCilindro: number, state: State) {
  // Evitar disparar si ya hay una bala en vuelo
  if (state.bala.activo) return;

  // 1. Posición del extremo del cañón en coordenadas del mundo
  const origenLocal = vec3.fromValues(0, alturaCilindro, 0);
  const origenMundo = vec3.create();
  vec3.transformMat4(origenMundo, origenLocal, modelCilindro);

  // 2. Vector dirección hacia donde apunta el cañón
  const baseLocal = vec3.fromValues(0, 0, 0);
  const baseMundo = vec3.create();
  vec3.transformMat4(baseMundo, baseLocal, modelCilindro);

  const direccion = vec3.create();
  vec3.subtract(direccion, origenMundo, baseMundo);
  vec3.normalize(direccion, direccion);

  // 3. Multiplicar la dirección por la velocidad del nivel de potencia activo
  const v0 = POTENCIAS[state.poder];
  const velocidadInicial = vec3.create();
  vec3.scale(velocidadInicial, direccion, v0);

  // 4. Activar el proyectil
  state.bala.posicion = [origenMundo[0], origenMundo[1], origenMundo[2]];
  state.bala.velocidad = [velocidadInicial[0], velocidadInicial[1], velocidadInicial[2]];
  state.bala.activo = true;
}

/**
 * Convierte las coordenadas de un nivel (TARGETS de nivel1.ts) en objetivos. Ya no hay nada aleatorio.
 */
export function generarTargets(coordenadas: readonly CoordTarget[]): Target[] {
  return coordenadas.map(([x, y, z]) => ({ posicion: [x, y, z], activo: true, radio: 0.06 }));
}

/**
 * Convierte los segmentos de un nivel (PAREDES de nivel1.ts) en cajas que colisionan y se dibujan.
 * Cada segmento es horizontal o vertical. Se alarga por el grosor para que en las esquinas no quede un hueco.
 */
export function generarParedes(paredes: readonly Pared[], alto: number, grosor: number): Obstaculo[] {
  return paredes.map(([x1, z1, x2, z2]) => {
    const horizontal = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
    return {
      x: (x1 + x2) / 2,
      z: (z1 + z2) / 2,
      tamano: horizontal
        ? [Math.abs(x2 - x1) + grosor, alto, grosor]
        : [grosor, alto, Math.abs(z2 - z1) + grosor],
      tipo: 'muro',
    } as Obstaculo;
  });
}

/**
 * Reparte mechones de grama sobre el suelo: arbustos muy pequeños y de brillo variable.
 * Evita el interior de cajas y muros. Son sólo estéticos: no colisionan con nada.
 */
export function generarGrama(cantidad: number): Arbusto[] {
  const grama: Arbusto[] = [];
  const lado = SUELO_MITAD - 0.05; // cubre todo el suelo, sin salirse por el borde
  while (grama.length < cantidad) {
    const x = (Math.random() * 2 - 1) * lado;
    const z = (Math.random() * 2 - 1) * lado;
    const dentro = OBSTACULOS.some(
      (o) => Math.abs(x - o.x) < o.tamano[0] / 2 + 0.03 && Math.abs(z - o.z) < o.tamano[2] / 2 + 0.03
    );
    if (dentro) continue;
    grama.push({ x, z, alto: 0.05 , tono: 0.7 + Math.random() * 0.3 });
  }
  return grama;
}

// ---------------------------------------------------------------------------
// Movimiento del tanque
// ---------------------------------------------------------------------------

/**
 * avance: +1 adelante (W), -1 atrás (S). giro: +1 a la izquierda (A), -1 a la derecha (D).
 * Mueve la base, la mantiene dentro del suelo, la saca de cajas y muros, y gira las ruedas
 * según lo que cada lado recorrió.
 */
export function moverTanque(dt: number, avance: number, giro: number, state: State): void {
  const xAntes = state.tanqueX;
  const zAntes = state.tanqueZ;

  // Girar sobre el eje: rotateY positivo es antihorario visto desde arriba (izquierda)
  const dAngulo = giro * VEL_GIRO * dt;
  state.rumbo += dAngulo;

  // El frente local es -Z. Rotado por el rumbo queda (-sin, -cos).
  const fx = -Math.sin(state.rumbo);
  const fz = -Math.cos(state.rumbo);
  state.tanqueX += fx * avance * VEL_TANQUE * dt;
  state.tanqueZ += fz * avance * VEL_TANQUE * dt;

  state.tanqueX = Math.min(TANQUE_LIMITE_X, Math.max(-TANQUE_LIMITE_X, state.tanqueX));
  state.tanqueZ = Math.min(TANQUE_LIMITE_Z, Math.max(-TANQUE_LIMITE_Z, state.tanqueZ));
  state.rozando = resolverColisionTanque(state);

  // Distancia realmente avanzada (si choca contra algo, es menor)
  const distancia = (state.tanqueX - xAntes) * fx + (state.tanqueZ - zAntes) * fz;

  // Al girar a la izquierda (dAngulo > 0) el set izquierdo retrocede y el derecho avanza.
  // Una rueda que avanza rueda hacia -Z, es decir, con ángulo decreciente alrededor de X.
  state.giroRuedaIzq -= (distancia - dAngulo * RUEDA_VIA) / RUEDA_RADIO;
  state.giroRuedaDer -= (distancia + dAngulo * RUEDA_VIA) / RUEDA_RADIO;
}

/** Círculo (el tanque) contra rectángulos (cajas y muros, vistos desde arriba). Empuja al tanque hacia afuera. */
export function resolverColisionTanque(state: State): boolean {
  let choco = false;
  for (const o of OBSTACULOS) {
    const hx = o.tamano[0] / 2;
    const hz = o.tamano[2] / 2;
    // Punto del rectángulo más cercano al centro del tanque
    const cx = Math.min(o.x + hx, Math.max(o.x - hx, state.tanqueX));
    const cz = Math.min(o.z + hz, Math.max(o.z - hz, state.tanqueZ));
    const dx = state.tanqueX - cx;
    const dz = state.tanqueZ - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= TANQUE_RADIO * TANQUE_RADIO) continue;
    choco = true;

    if (d2 > 1e-9) {
      const d = Math.sqrt(d2);
      state.tanqueX += (dx / d) * (TANQUE_RADIO - d);
      state.tanqueZ += (dz / d) * (TANQUE_RADIO - d);
    } else {
      // El centro quedó dentro del rectángulo: salir por el lado más cercano
      const izq = state.tanqueX - (o.x - hx);
      const der = (o.x + hx) - state.tanqueX;
      const atras = state.tanqueZ - (o.z - hz);
      const frente = (o.z + hz) - state.tanqueZ;
      const m = Math.min(izq, der, atras, frente);
      if (m === izq) state.tanqueX = o.x - hx - TANQUE_RADIO;
      else if (m === der) state.tanqueX = o.x + hx + TANQUE_RADIO;
      else if (m === atras) state.tanqueZ = o.z - hz - TANQUE_RADIO;
      else state.tanqueZ = o.z + hz + TANQUE_RADIO;
    }
  }
  return choco;
}

// ---------------------------------------------------------------------------
// Cámaras
// ---------------------------------------------------------------------------
const marcoTanque = mat4.create();
const ojoTmp = vec3.create();
const centroTmp = vec3.create();
const arribaTmp = vec3.create();
const OJO_TERCERA = vec3.fromValues(0, 0.42, 0.85);   // detrás y arriba del tanque (en su marco local)
const MIRA_TERCERA = vec3.fromValues(0, 0.3, -0.8);   // punto delante del tanque
const ALTURA_CENITAL = 2.2;

/**
 * Calcula la matriz de vista de la cámara activa y guarda la posición del ojo en el estado.
 * canonMundo es la matriz de mundo del cañón: la primera persona sale de su punta.
 */
export function calcularCamara(state: State, canonMundo: mat4, vista: mat4): void {
  if (state.camara === CAMARA_TERCERA) {
    // Sigue al tanque: el marco es traslación * rumbo (no incluye la torreta)
    mat4.fromTranslation(marcoTanque, [state.tanqueX, 0.5, state.tanqueZ]);
    mat4.rotateY(marcoTanque, marcoTanque, state.rumbo);
    vec3.transformMat4(ojoTmp, OJO_TERCERA, marcoTanque);
    vec3.transformMat4(centroTmp, MIRA_TERCERA, marcoTanque);
    vec3.set(arribaTmp, 0, 1, 0);
  } else if (state.camara === CAMARA_CENITAL) {
    // Desde arriba, con el norte (-Z) hacia arriba de la pantalla
    vec3.set(ojoTmp, state.tanqueX, 0.5 + ALTURA_CENITAL, state.tanqueZ);
    vec3.set(centroTmp, state.tanqueX, 0.5, state.tanqueZ);
    vec3.set(arribaTmp, 0, 0, -1);
  } else {
    // Primera persona: desde la punta del cañón, mirando a lo largo del tubo.
    // Columnas de la matriz: 4..6 = eje Y del cañón (el tubo), 8..10 = eje Z (perpendicular, sirve de "arriba").
    const m = canonMundo;
    const dy = vec3.fromValues(m[4], m[5], m[6]);
    vec3.set(ojoTmp, m[12] + dy[0] * (CANON_ALTURA + 0.01), m[13] + dy[1] * (CANON_ALTURA + 0.01), m[14] + dy[2] * (CANON_ALTURA + 0.01));
    vec3.add(centroTmp, ojoTmp, dy);
    vec3.set(arribaTmp, m[8], m[9], m[10]);
  }
  mat4.lookAt(vista, ojoTmp, centroTmp, arribaTmp);
  state.ojo = [ojoTmp[0], ojoTmp[1], ojoTmp[2]];
}

// ---------------------------------------------------------------------------
// Física de la bala y colisiones
// ---------------------------------------------------------------------------

export function actualizarFisica(deltaTime: number, state: State) {
  if (!state.bala.activo) return;

  const b = state.bala;

  // 1. Integración de movimiento parabólico
  b.posicion[0] += b.velocidad[0] * deltaTime;
  b.posicion[1] += b.velocidad[1] * deltaTime - 0.5 * 4.5 * deltaTime * deltaTime;
  b.posicion[2] += b.velocidad[2] * deltaTime;
  b.velocidad[1] -= 4.5 * deltaTime;

  // 2. Colisión con el Piso / Base (Y <= 0.5)
  if (b.posicion[1] - RADIO_BALA <= 0.5) {
    b.activo = false; // Desaparece la bala al tocar el suelo
    return;
  }

  // 3. Colisión con cajas y muros (los arbustos no cuentan: son sólo estéticos)
  for (const o of OBSTACULOS) {
    if (
      Math.abs(b.posicion[0] - o.x) < o.tamano[0] / 2 + RADIO_BALA &&
      Math.abs(b.posicion[2] - o.z) < o.tamano[2] / 2 + RADIO_BALA &&
      b.posicion[1] - RADIO_BALA < 0.5 + o.tamano[1]
    ) {
      b.activo = false;
      return;
    }
  }

  // 4. Colisión con los Targets (Distancia entre centros)
  detectarColisiones(state);
}

export function detectarColisiones(state: State): void {
  // Si la bala no está en vuelo, no hay nada que calcular
  if (!state.bala.activo) return;

  for (let i = 0; i < state.targets.length; i++) {
    const target = state.targets[i];
    
    // Ignorar blancos ya destruidos
    if (!target.activo) continue;

    // 1. Restar los vectores de posición (dx, dy, dz)
    const dx = state.bala.posicion[0] - target.posicion[0];
    const dy = state.bala.posicion[1] - target.posicion[1];
    const dz = state.bala.posicion[2] - target.posicion[2];

    // 2. Magnitud al cuadrado
    const distanciaCuadrada = dx * dx + dy * dy + dz * dz;

    // 3. Suma de los radios al cuadrado
    const sumaRadios = RADIO_BALA + target.radio;

    // 4. Comprobar superposición
    if (distanciaCuadrada < sumaRadios * sumaRadios) {
      // ¡Colisión detectada!
      target.activo = false;     // Desactivar el objetivo
      state.bala.activo = false; // Ocultar la bala
      state.puntaje++;
      // Salir del bucle para que una misma bala no destruya dos objetivos a la vez
      break; 
    }
  }
}

// ---------------------------------------------------------------------------
// Reinicio
// ---------------------------------------------------------------------------

/** Devuelve todo al estado inicial de golpe: el tanque, los blancos, el puntaje, el color y la cámara. */
export function reiniciar(state: State): void {
  state.tanqueX = TANQUE_INICIO_X;
  state.tanqueZ = TANQUE_INICIO_Z;
  state.rumbo = TANQUE_RUMBO_INICIO;
  state.anguloTorreta = 0;
  state.anguloCanon = 45;
  state.giroRuedaIzq = 0;
  state.giroRuedaDer = 0;
  state.poder = 0;
  state.puntaje = 0;
  state.colorIndex = 0;
  state.camara = CAMARA_TERCERA;
  state.bala.activo = false;
  state.bala.posicion = [0, 0, 0];
  state.bala.velocidad = [0, 0, 0];
  for (const t of state.targets) t.activo = true;
}

function segmentoCruzaObstaculo(x0: number, z0: number, x1: number, z1: number, o: Obstaculo): boolean {
  let t0 = 0;
  let t1 = 1;
  const ejes: [number, number, number, number][] = [
    [x0, x1 - x0, o.x - o.tamano[0] / 2, o.x + o.tamano[0] / 2],
    [z0, z1 - z0, o.z - o.tamano[2] / 2, o.z + o.tamano[2] / 2],
  ];
  for (const [p, d, min, max] of ejes) {
    if (Math.abs(d) < 1e-9) {
      if (p < min || p > max) return false; // paralelo y fuera de la caja
    } else {
      let ta = (min - p) / d;
      let tb = (max - p) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 > t1) return false;
    }
  }
  return true;
}

/** Verdadero si ningún muro ni caja se interpone entre (x0, z0) y (x1, z1). */
export function hayLineaDeVista(x0: number, z0: number, x1: number, z1: number): boolean {
  return !OBSTACULOS.some((o) => segmentoCruzaObstaculo(x0, z0, x1, z1, o));
}