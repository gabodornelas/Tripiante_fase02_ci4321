// Scene constants: geometry, colors and canvas settings. main.ts holds the WebGL code and the game loop.
import type { mat4 } from 'gl-matrix';

/** Background color #506ff9 as linear floats in [0, 1]. */
export const CLEAR_COLOR: readonly [number, number, number, number] = [0x50 / 255, 0x6f / 255, 0xf9 / 255, 1];

/** Drawing buffer size in pixels, 16:9. CSS scales the canvas to fit the window; the buffer stays fixed. */
export const CANVAS_WIDTH = window.innerWidth;
export const CANVAS_HEIGHT = window.innerWidth * (9/16);

/** Colors, RGBA. */
export const COLORS: readonly (readonly [number, number, number, number])[] = [
  [0.36, 0.24, 0.14, 1], // Marrón
  [0.3, 0.3, 0.3, 1],    // gris oscuro
  [1, 0.27, 0, 1],       // anaranjado rojizo
  [0, 0, 0, 1],          // Negro puro
  [0.1, 1.0, 0.1, 1],    // Verde claro
  [0.0, 0.6, 0.1, 1],    // Verde oscuro
];

/** Colores del vehículo. La tecla V los recorre en orden. Se multiplican con la textura camo. */
export const COLORES_TANQUE: readonly (readonly [number, number, number, number])[] = [
  [0.80, 0.70, 0.45, 1], // arena
  [0.45, 0.55, 0.80, 1], // azul acero
  [0.85, 0.30, 0.25, 1], // rojo
];

// ---------------------------------------------------------------------------
// Geometría. Todos los vértices son: x, y, z, nx, ny, nz, s, t (8 floats).
// 24 vertices (4 per face), not 8 corners. A corner is shared by 3 faces, but a vertex holds
// only one normal. Each face needs its own normal for flat lighting, so each face gets its own 4 vertices.
// The same reason applies to texture coordinates: a corner has a different (s, t) on each face it touches.
// ---------------------------------------------------------------------------

/** Mitad del lado del suelo: el suelo va de -SUELO_MITAD a SUELO_MITAD en X y en Z. */
export const SUELO_MITAD = 5;
/** Distancia del tanque al borde del suelo en su esquina de arranque. */
export const MARGEN_INICIO = 1;

// Repeticiones de la textura sobre el suelo: 1 cada 1.5 unidades (la misma densidad de antes).
const M = SUELO_MITAD;
const REP = (2 * M) / 1.5;

/** Paralelepípedo base (el suelo): 2M x 0.5 x 2M. La textura se repite REP veces (requiere gl.REPEAT). */
export const PLANO_VERTICES = new Float32Array([
  //  x    y    z    nx  ny  nz    s    t
  // +Z face (front)
  -M,  0,   M,   0,  0,  1,   0,   0,
   M,  0,   M,   0,  0,  1,   REP, 0,
   M, 0.5,  M,   0,  0,  1,   REP, 0.67,
  -M, 0.5,  M,   0,  0,  1,   0,   0.67,
  // -Z face (back)
   M,  0,  -M,   0,  0, -1,   0,   0,
  -M,  0,  -M,   0,  0, -1,   REP, 0,
  -M, 0.5, -M,   0,  0, -1,   REP, 0.67,
   M, 0.5, -M,   0,  0, -1,   0,   0.67,
  // +X face (right)
   M,  0,   M,   1,  0,  0,   0,   0,
   M,  0,  -M,   1,  0,  0,   REP, 0,
   M, 0.5, -M,   1,  0,  0,   REP, 0.67,
   M, 0.5,  M,   1,  0,  0,   0,   0.67,
  // -X face (left)
  -M,  0,  -M,  -1,  0,  0,   0,   0,
  -M,  0,   M,  -1,  0,  0,   REP, 0,
  -M, 0.5,  M,  -1,  0,  0,   REP, 0.67,
  -M, 0.5, -M,  -1,  0,  0,   0,   0.67,
  // +Y face (top)
  -M, 0.5,  M,   0,  1,  0,   0,   0,
   M, 0.5,  M,   0,  1,  0,   REP, 0,
   M, 0.5, -M,   0,  1,  0,   REP, REP,
  -M, 0.5, -M,   0,  1,  0,   0,   REP,
  // -Y face (bottom)
  -M,  0,  -M,   0, -1,  0,   0,   0,
   M,  0,  -M,   0, -1,  0,   REP, 0,
   M,  0,   M,   0, -1,  0,   REP, REP,
  -M,  0,   M,   0, -1,  0,   0,   REP,
]);

/** Two triangles per face, 36 indices. Each face: (0, 1, 2) and (0, 2, 3), both counter-clockwise. */
export const INDICES = new Uint16Array([
   0,  1,  2,   0,  2,  3, // +Z
   4,  5,  6,   4,  6,  7, // -Z
   8,  9, 10,   8, 10, 11, // +X
  12, 13, 14,  12, 14, 15, // -X
  16, 17, 18,  16, 18, 19, // +Y
  20, 21, 22,  20, 22, 23, // -Y
]);

/**
 * Cubo unitario centrado en el origen (half-size 0.5). Se escala con la matriz de modelo para obtener
 * el chasis del tanque, las cajas, los muros y el skybox. Usa los mismos INDICES.
 */
export const CAJA_VERTICES = new Float32Array([
  //   x      y      z    nx  ny  nz    s  t
  // +Z face (front)
  -0.5, -0.5,  0.5,   0,  0,  1,   0, 0, // bottom left
   0.5, -0.5,  0.5,   0,  0,  1,   1, 0, // bottom right
   0.5,  0.5,  0.5,   0,  0,  1,   1, 1, // top right
  -0.5,  0.5,  0.5,   0,  0,  1,   0, 1, // top left
  // -Z face (back)
   0.5, -0.5, -0.5,   0,  0, -1,   0, 0,
  -0.5, -0.5, -0.5,   0,  0, -1,   1, 0,
  -0.5,  0.5, -0.5,   0,  0, -1,   1, 1,
   0.5,  0.5, -0.5,   0,  0, -1,   0, 1,
  // +X face (right)
   0.5, -0.5,  0.5,   1,  0,  0,   0, 0,
   0.5, -0.5, -0.5,   1,  0,  0,   1, 0,
   0.5,  0.5, -0.5,   1,  0,  0,   1, 1,
   0.5,  0.5,  0.5,   1,  0,  0,   0, 1,
  // -X face (left)
  -0.5, -0.5, -0.5,  -1,  0,  0,   0, 0,
  -0.5, -0.5,  0.5,  -1,  0,  0,   1, 0,
  -0.5,  0.5,  0.5,  -1,  0,  0,   1, 1,
  -0.5,  0.5, -0.5,  -1,  0,  0,   0, 1,
  // +Y face (top)
  -0.5,  0.5,  0.5,   0,  1,  0,   0, 0,
   0.5,  0.5,  0.5,   0,  1,  0,   1, 0,
   0.5,  0.5, -0.5,   0,  1,  0,   1, 1,
  -0.5,  0.5, -0.5,   0,  1,  0,   0, 1,
  // -Y face (bottom)
  -0.5, -0.5, -0.5,   0, -1,  0,   0, 0,
   0.5, -0.5, -0.5,   0, -1,  0,   1, 0,
   0.5, -0.5,  0.5,   0, -1,  0,   1, 1,
  -0.5, -0.5,  0.5,   0, -1,  0,   0, 1,
]);

/**
 * Quad de 1 x 1 en el plano XY (z = 0), normal +Z. Se usa para los arbustos (billboards) y para
 * todos los elementos de la interfaz.
 */
export const QUAD_VERTICES = new Float32Array([
  //   x      y     z    nx  ny  nz    s  t
  -0.5, -0.5,  0,    0,  0,  1,   0, 0, // bottom left
   0.5, -0.5,  0,    0,  0,  1,   1, 0, // bottom right
   0.5,  0.5,  0,    0,  0,  1,   1, 1, // top right
  -0.5,  0.5,  0,    0,  0,  1,   0, 1, // top left
]);

/** Two counter-clockwise triangles: (0, 1, 2) and (0, 2, 3). */
export const QUAD_INDICES = new Uint16Array([0, 1, 2, 0, 2, 3]);

/** Bush image width / height in pixels (53 x 42). The bush quad is scaled by this in X, so the image is not squashed. */
export const BUSH_ASPECT = 53 / 42;

export const STRIDE_BYTES = 8 * 4; // 4 bytes per float (Float32)
export const NORMAL_OFFSET_BYTES = 3 * 4;
export const UV_OFFSET_BYTES = 6 * 4;

export function Esfera(radio: number, latitudes: number, longitudes: number) {
  // Límites 
  if (latitudes > 64) latitudes = 64;
  if (latitudes < 3) latitudes = 3;
  if (longitudes > 64) longitudes = 64;
  if (longitudes < 3) longitudes = 3;

  const vertices = [];
  const indices = [];

  // Calcular vértices, normales y coordenadas de textura
  for (let lat = 0; lat <= latitudes; lat++) {
    const theta = (lat * Math.PI) / latitudes; 
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);

    for (let lon = 0; lon <= longitudes; lon++) {
      // El ángulo horizontal va de 0 a 2*PI (giro completo)
      const phi = (lon * 2 * Math.PI) / longitudes;
      
      // Coordenadas normalizadas (esto sirve como la normal para la luz)
      const nx = Math.cos(phi) * sinTheta;
      const ny = cosTheta;
      const nz = Math.sin(phi) * sinTheta;

      // Posición final (multiplicando por el radio)
      const x = radio * nx;
      const y = radio * ny;
      const z = radio * nz;

      // s recorre la longitud (0..1); t va de 1 en el polo norte a 0 en el sur
      vertices.push(x, y, z, nx, ny, nz, lon / longitudes, 1 - lat / latitudes);
    }
  }
  // Crear los triángulos conectando los puntos
  for (let lat = 0; lat < latitudes; lat++) {
    for (let lon = 0; lon < longitudes; lon++) {
      const primero = (lat * (longitudes + 1)) + lon;
      const segundo = primero + longitudes + 1;

      // Sentido antihorario para los dos triángulos de cada "pixel"
      indices.push(primero, primero + 1, segundo);
      indices.push(segundo, primero + 1, segundo + 1);
    }
  }
  return {
    vertices: new Float32Array(vertices), 
    indices: new Uint16Array(indices), 
    cantidadIndices: indices.length
  };
}

export function Cilindro(radio: number, altura: number, segmentos: number = 16) {
  if (segmentos < 3) segmentos = 3;

  const vertices: number[] = [];
  const indices: number[] = [];

  // 1. Cuerpo lateral (normales horizontales hacia afuera). s recorre el perímetro, t va de la base a la punta.
  for (let i = 0; i <= segmentos; i++) {
    const phi = (i * 2 * Math.PI) / segmentos;
    const nx = Math.cos(phi);
    const nz = Math.sin(phi);
    const x = radio * nx;
    const z = radio * nz;
    const s = i / segmentos;

    // Vértice base (Y = 0)
    vertices.push(x, 0, z, nx, 0, nz, s, 0);
    // Vértice punta (Y = altura)
    vertices.push(x, altura, z, nx, 0, nz, s, 1);
  }

  // Índices del cuerpo lateral (Winding Order CCW)
  for (let i = 0; i < segmentos; i++) {
    const vBase1 = i * 2;
    const vTope1 = i * 2 + 1;
    const vBase2 = (i + 1) * 2;
    const vTope2 = (i + 1) * 2 + 1;

    indices.push(vBase1, vTope1, vBase2);
    indices.push(vTope1, vTope2, vBase2);
  }

  // 2. Tapa superior (Y = altura, normal = [0, 1, 0]). Las tapas mapean la textura como un disco inscrito.
  const centroTopeIdx = vertices.length / 8;
  vertices.push(0, altura, 0, 0, 1, 0, 0.5, 0.5);

  const inicioTopeIdx = centroTopeIdx + 1;
  for (let i = 0; i <= segmentos; i++) {
    const phi = (i * 2 * Math.PI) / segmentos;
    vertices.push(radio * Math.cos(phi), altura, radio * Math.sin(phi), 0, 1, 0,
      0.5 + 0.5 * Math.cos(phi), 0.5 + 0.5 * Math.sin(phi));
  }

  for (let i = 0; i < segmentos; i++) {
    indices.push(centroTopeIdx, inicioTopeIdx + i + 1, inicioTopeIdx + i);
  }

  // 3. Tapa inferior (Y = 0, normal = [0, -1, 0])
  const centroBaseIdx = vertices.length / 8;
  vertices.push(0, 0, 0, 0, -1, 0, 0.5, 0.5);

  const inicioBaseIdx = centroBaseIdx + 1;
  for (let i = 0; i <= segmentos; i++) {
    const phi = (i * 2 * Math.PI) / segmentos;
    vertices.push(radio * Math.cos(phi), 0, radio * Math.sin(phi), 0, -1, 0,
      0.5 + 0.5 * Math.cos(phi), 0.5 + 0.5 * Math.sin(phi));
  }

  for (let i = 0; i < segmentos; i++) {
    indices.push(centroBaseIdx, inicioBaseIdx + i, inicioBaseIdx + i + 1);
  }

  return {
    vertices: new Float32Array(vertices),
    indices: new Uint16Array(indices),
    cantidadIndices: indices.length,
  };
}

// ---------------------------------------------------------------------------
// Dimensiones del tanque. Su marco local tiene el origen sobre el suelo (y = 0.5 del mundo)
// y su frente apunta hacia -Z. La derecha es +X y la izquierda -X.
// ---------------------------------------------------------------------------
export const TANQUE_INICIO_X = -(SUELO_MITAD - MARGEN_INICIO); // esquina inferior izquierda, a MARGEN_INICIO de los bordes
export const TANQUE_INICIO_Z = SUELO_MITAD - MARGEN_INICIO;
/** Rumbo inicial: 45 grados a la derecha. rotateY negativo es horario visto desde arriba, y el frente queda hacia (+X, -Z). */
export const TANQUE_RUMBO_INICIO = -Math.PI / 4;
export const TANQUE_RADIO = 0.2;      // radio del círculo de colisión contra cajas y muros
export const TANQUE_LIMITE_X = SUELO_MITAD - 0.2; // el tanque no se acerca más de 0.2 al borde del suelo
export const TANQUE_LIMITE_Z = SUELO_MITAD - 0.2;
export const VEL_TANQUE = 1.0;        // unidades por segundo (el suelo ahora es 1.5 veces más grande)
export const VEL_GIRO = 1.8;          // rad/s al girar la base con A/D
export const VEL_TORRETA = 1.5;       // rad/s al girar la torreta con las flechas

export const CHASIS_TAMANO: readonly [number, number, number] = [0.18, 0.06, 0.34];
export const CHASIS_Y = 0.075;
export const TORRETA_Y = 0.11;        // centro de la esfera de la torreta (0.61 - 0.5 en el diseño original)
export const CANON_Y = 0.025;         // pivote del tubo respecto de la esfera
export const CANON_RADIO = 0.02;
export const CANON_ALTURA = 0.15;

export const RUEDA_RADIO = 0.04;
export const RUEDA_ANCHO = 0.04;
export const RUEDA_VIA = 0.11;        // distancia del centro del tanque al centro de cada set de ruedas
export const RUEDAS_Z: readonly number[] = [-0.11, 0, 0.11]; // 3 ruedas por lado

// ---------------------------------------------------------------------------
// Cámaras
// ---------------------------------------------------------------------------
export const CAMARA_TERCERA = 0;
export const CAMARA_CENITAL = 1;
export const CAMARA_PRIMERA = 2;
export const CANTIDAD_CAMARAS = 3;

// ---------------------------------------------------------------------------
// Elementos del escenario
// ---------------------------------------------------------------------------
/** Caja o muro texturizado. (x, z) es el centro sobre el suelo; el tamaño es ancho, alto y profundo. */
export interface Obstaculo {
  x: number;
  z: number;
  tamano: [number, number, number];
  tipo: 'caja' | 'muro';
}

/**
 * Cajas y muros del nivel cargado. Empieza vacío: main.ts lo llena con generarParedes(...) a partir de nivel1.ts.
 * Lo leen la colisión del tanque, la colisión de la bala y el dibujo.
 */
export const OBSTACULOS: Obstaculo[] = [];

/** Pared de un nivel: [x1, z1, x2, z2], los dos extremos del segmento (horizontal o vertical). */
export type Pared = readonly [number, number, number, number];

/** Posición de un blanco de un nivel: [x, y, z]. */
export type CoordTarget = readonly [number, number, number];

/** Arbusto: billboard cilíndrico. Es sólo estético: no colisiona con el tanque ni con la bala. */
export interface Arbusto {
  x: number;
  z: number;
  alto: number;
  /** Brillo del arbusto en [0, 1]. Sin indicarlo se dibuja con sus colores originales. */
  tono?: number;
}

/** Cantidad de mechones de grama (arbustos diminutos) repartidos sobre el suelo. */
export const CANTIDAD_GRAMA = 10;

export const ARBUSTOS: Arbusto[] = [
  
];

// ---------------------------------------------------------------------------
// Interfaz (cámara ortográfica de 16 x 9 unidades, origen abajo a la izquierda)
// ---------------------------------------------------------------------------
export const UI_ANCHO = 16;
export const UI_ALTO = 9;

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------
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

export interface State {
  // Tanque: posición sobre el suelo, rumbo de la base y giro de la torreta (radianes)
  tanqueX: number;
  tanqueZ: number;
  rumbo: number;
  anguloTorreta: number;
  // Elevación del cañón en grados (5 a 90)
  anguloCanon: number;
  // Ángulo acumulado de cada set de ruedas (radianes)
  giroRuedaIzq: number;
  giroRuedaDer: number;
  colorIndex: number;
  camara: number;
  targets: Target[];
  poder: number;
  puntaje: number;
  bala: EstadoBala;
  // Posición del ojo de la cámara actual (la usan los billboards y el skybox)
  ojo: [number, number, number];
  rozando: boolean;
}

/**
 * Nodo del árbol de escena (árbol n-ario). local se arma desde el estado, mundo = mundo del padre * local.
 * actualizar rellena local (llega como identidad). dibujar recibe la matriz de mundo.
 */
export interface Nodo {
  local: mat4;
  mundo: mat4;
  hijos: Nodo[];
  actualizar?: (local: mat4, state: State) => void;
  visible?: () => boolean;
  dibujar?: (mundo: mat4) => void;
  /** Distancia al ojo al cuadrado. Sirve para ordenar los transparentes de atrás hacia adelante. */
  orden?: number;
}
