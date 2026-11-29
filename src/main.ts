import './style.css';
import { mat3, mat4 } from 'gl-matrix';
import { ATTRIB, createFixedFunction, LIGHTING, TEXTURE_2D, TEXTURE_UNIT } from './vendor/ff/ff';
import type { Color } from './vendor/ff/ff';
import woodUrl from './textures/Wood_07-512x512.png';
import metalUrl from './textures/metal.png';
import camoUrl from './textures/camo.png';
import bushUrl from './textures/bush.png';
import grassUrl from './textures/grass.png';
import skyUrl from './textures/sky.png';
import rubberUrl from './textures/caucho.png';
import {
  Arbusto,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CLEAR_COLOR,
  COLORS,
  COLORES_TANQUE,
  INDICES,
  PLANO_VERTICES,
  CAJA_VERTICES,
  QUAD_VERTICES,
  QUAD_INDICES,
  BUSH_ASPECT,
  Esfera,
  Cilindro,
  State,
  Nodo,
  NORMAL_OFFSET_BYTES,
  STRIDE_BYTES,
  UV_OFFSET_BYTES,
  TANQUE_INICIO_X,
  TANQUE_INICIO_Z,
  TANQUE_RUMBO_INICIO,
  VEL_TORRETA,
  CHASIS_TAMANO,
  CHASIS_Y,
  TORRETA_Y,
  CANON_Y,
  CANON_RADIO,
  CANON_ALTURA,
  RUEDA_RADIO,
  RUEDA_ANCHO,
  RUEDA_VIA,
  RUEDAS_Z,
  CAMARA_PRIMERA,
  CAMARA_TERCERA,
  CANTIDAD_CAMARAS,
  OBSTACULOS,
  ARBUSTOS,
  CANTIDAD_GRAMA,
  UI_ANCHO,
  UI_ALTO,
  CAMARA_CENITAL,
} from './constants';

import {
  generarTargets,
  generarParedes,
  generarGrama,
  actualizarFisica,
  disparar,
  reiniciar,
  moverTanque,
  calcularCamara,
  actualizarArbol,
  nuevoNodo,
  hayLineaDeVista,
} from './funciones';

import {
  iniciarAudio,
  sonidoDisparo,
  sonidoExplosion,
  sonidoRodaje,
  sonidoChoque,
  sonidoAlerta,
  sonidoZoom,
  sonidoLaser,
} from './sonido';

import { PAREDES, TARGETS, ALTO_PAREDES, GROSOR_PAREDES } from './niveles/nivel1';

type FF = ReturnType<typeof createFixedFunction>;

const CYLINDER_SPEED = 60;
const MAX_DT = 0.1; // seconds
const TAMANO_SKYBOX = 40; // arista del cubo del cielo, centrado en el ojo

// Una malla es un VAO más la cantidad de índices que hay que dibujar.
interface Malla {
  vao: WebGLVertexArrayObject;
  n: number;
}

interface Recursos {
  plano: Malla;
  caja: Malla;
  esfera: Malla;
  canon: Malla;
  rueda: Malla;
  quad: Malla;
  madera: WebGLTexture;
  metal: WebGLTexture;
  camo: WebGLTexture;
  arbusto: WebGLTexture;
  cesped: WebGLTexture;
  cielo: WebGLTexture;
  caucho: WebGLTexture;
  emojis: WebGLTexture[]; // 0 = regular, 1 = top, 2 = target
  circulo: WebGLTexture;
}

// Tres árboles n-arios: el mundo opaco, los arbustos transparentes y la interfaz.
interface Escena {
  recursos: Recursos;
  raiz: Nodo;
  canon: Nodo;
  transp: Nodo;
  ui: Nodo;
  vista: mat4;
}

// Step 1. Get the WebGL2 context.
function getContext(canvas: HTMLCanvasElement): WebGL2RenderingContext {
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL2 is not available.');
  return gl;
}

// Step 2. Shaders and program: FF creates and owns them.
// Step 3. Vertex specification: copy the vertex and index data to the GPU.
// Each vertex is x, y, z, nx, ny, nz, s, t. The pair (s, t) is the texture coordinate.
function createVertexBuffer(gl: WebGL2RenderingContext, data: Float32Array): WebGLBuffer {
  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return buffer;
}

function createIndexBuffer(gl: WebGL2RenderingContext, data: Uint16Array): WebGLBuffer {
  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return buffer;
}

// Step 4. Describe how the vertex data is laid out, using FF's attribute slots.
// No ATTRIB.COLOR: lit colors come from the material, unlit colors from ff.setColor.
function createVAO(gl: WebGL2RenderingContext, vertices: WebGLBuffer, indices: WebGLBuffer): WebGLVertexArrayObject {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.enableVertexAttribArray(ATTRIB.POSITION);
  gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
  gl.enableVertexAttribArray(ATTRIB.NORMAL);
  gl.vertexAttribPointer(ATTRIB.NORMAL, 3, gl.FLOAT, false, STRIDE_BYTES, NORMAL_OFFSET_BYTES);
  gl.enableVertexAttribArray(ATTRIB.UV);
  gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, STRIDE_BYTES, UV_OFFSET_BYTES);
  // The VAO remembers the ELEMENT_ARRAY_BUFFER bound while it is bound.
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bindVertexArray(null);
  return vao;
}

function createMalla(gl: WebGL2RenderingContext, vertices: Float32Array, indices: Uint16Array): Malla {
  const vao = createVAO(gl, createVertexBuffer(gl, vertices), createIndexBuffer(gl, indices));
  return { vao, n: indices.length };
}

// Step 5. Texture: load the image, then copy it to the GPU on FF's texture unit.
// wrap: REPEAT tiles the image when s or t go beyond [0, 1]; CLAMP_TO_EDGE uses the nearest edge texel.
async function createTexture(gl: WebGL2RenderingContext, url: string, filter: number, wrap: number): Promise<WebGLTexture> {
  const image = new Image();
  image.src = url;
  await image.decode(); // wait until the image is fully loaded

  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT); // FF samples this unit
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  // Image rows start at the top, but t = 0 is the bottom in GL. Flip the rows while uploading.
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  // The default MIN_FILTER needs mipmaps. Without them the texture samples as black, so set it.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return texture;
}

function createCanvasTexture(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): WebGLTexture {
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function crearTexturaEmoji(gl: WebGL2RenderingContext, emoji: string): WebGLTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.font = '96px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 64, 70);
  return createCanvasTexture(gl, c);
}

function crearTexturaCirculo(gl: WebGL2RenderingContext): WebGLTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  return createCanvasTexture(gl, c);
}

// Step 6. Pipeline state: canvas size, viewport, clear color, depth test, face culling, blending.
function setupState(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): void {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...CLEAR_COLOR);
  gl.enable(gl.DEPTH_TEST); // nearer faces must hide farther ones
  gl.enable(gl.CULL_FACE); // skip back faces; front faces are counter-clockwise (the default)
  // Blending is pipeline state, so the app sets it. Result = src * alpha + dst * (1 - alpha).
  // Opaque draws have alpha 1: unchanged.
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

// Step 7. Scene: lighting, one directional light, texturing. The camera is set every frame in render.
const proyeccion = mat4.perspective(mat4.create(), Math.PI / 4, CANVAS_WIDTH / CANVAS_HEIGHT, 0.05, 100);
// Cámara ortográfica de la interfaz: el rectángulo (0, 0) a (16, 9), con Y hacia arriba.
const proyeccionUI = mat4.ortho(mat4.create(), 0, UI_ANCHO, 0, UI_ALTO, -1, 1);
const vistaUI = mat4.create(); // identidad

function setupScene(ff: FF): void {
  ff.enable(LIGHTING);
  ff.setGlobalAmbient([0.2, 0.2, 0.2, 1]); // the FF default, set explicitly to make it visible

  // The light TRAVELS in direction (-1, -1, -0.5). FF's position (w = 0) points TOWARD the light, so (1, 1, 0.5, 0).
  ff.setLight(0, { position: [1, 1, 0.5, 0], diffuse: [1, 1, 1, 1] });
  ff.enableLight(0);

  ff.enable(TEXTURE_2D); // FF samples the texture bound to TEXTURE_UNIT
}

// ---------------------------------------------------------------------------
// Game loop. Every frame does three separate phases:
//   1. processInput: read what the user did.
//   2. update(dt): advance the simulation by the elapsed time dt.
//   3. render: draw the current state.
// Keep the phases apart: render never changes the state, and update never calls WebGL.
// ---------------------------------------------------------------------------

// Nivel 1: las paredes del laberinto se cargan como obstáculos antes de crear nada que los use.
OBSTACULOS.push(...generarParedes(PAREDES, ALTO_PAREDES, GROSOR_PAREDES));

// Game state: everything the simulation needs, nothing about WebGL.
const state: State = {
  tanqueX: TANQUE_INICIO_X,
  tanqueZ: TANQUE_INICIO_Z,
  rumbo: TANQUE_RUMBO_INICIO,
  anguloTorreta: 0,
  anguloCanon: 45,
  giroRuedaIzq: 0,
  giroRuedaDer: 0,
  colorIndex: 0,
  camara: CAMARA_TERCERA,
  targets: generarTargets(TARGETS), // los blancos vienen del nivel, ya no son aleatorios
  poder: 0,
  puntaje: 0,
  bala: {
    activo: false,
    posicion: [0, 0, 0] as [number, number, number],
    velocidad: [0, 0, 0] as [number, number, number],
  },
  ojo: [0, 0, 0],
  rozando: false,
};

// Input: the keydown listener only records presses. processInput handles them later, once per frame.
const mantenidas = new Set<string>(); // teclas que están abajo ahora (W, S, A, D, flechas)
const pulsadas = new Set<string>();   // teclas que se pulsaron desde el último frame (una vez cada una)

function setupInput(): void {
  window.addEventListener('keydown', (e) => {
    iniciarAudio();
    // Evita que la página haga scroll con espacio y flechas
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) pulsadas.add(e.code); // holding a key counts as one press
    mantenidas.add(e.code);
  });
  window.addEventListener('keyup', (e) => mantenidas.delete(e.code));
  window.addEventListener('blur', () => mantenidas.clear()); // evita teclas "pegadas" al cambiar de ventana
}

// Loop phase 1. Acciones de una sola vez: C cámara, V color, R reinicio, 1/2/3/F potencia, Espacio disparo.
function processInput(esc: Escena): void {
  if (pulsadas.has('KeyV')) state.colorIndex = (state.colorIndex + 1) % COLORES_TANQUE.length;
  if (pulsadas.has('KeyC')) { state.camara = (state.camara + 1) % CANTIDAD_CAMARAS; sonidoZoom(); }
  if (pulsadas.has('Digit1')) { state.poder = 0; sonidoLaser(); }
  if (pulsadas.has('Digit2')) { state.poder = 1; sonidoLaser(); }
  if (pulsadas.has('Digit3')) { state.poder = 2; sonidoLaser(); }
  if (pulsadas.has('KeyF')) { state.poder = (state.poder + 1) % 3; sonidoLaser(); }

  if (pulsadas.has('KeyR')) {
    reiniciar(state);
  } else if (pulsadas.has('Space')) {
    const habiaBala = state.bala.activo;
    disparar(esc.canon.mundo, CANON_ALTURA + 0.015, state);
    if (!habiaBala && state.bala.activo) sonidoDisparo(); // solo suena si realmente salió una bala
  }
  pulsadas.clear();
}

// Loop phase 2.
function update(dt: number, esc: Escena): void {
  const avance = (mantenidas.has('KeyW') ? 1 : 0) - (mantenidas.has('KeyS') ? 1 : 0);
  const giro = (mantenidas.has('KeyA') ? 1 : 0) - (mantenidas.has('KeyD') ? 1 : 0);
  moverTanque(dt, avance, giro, state);

  if (mantenidas.has('ArrowLeft')) state.anguloTorreta += VEL_TORRETA * dt;
  if (mantenidas.has('ArrowRight')) state.anguloTorreta -= VEL_TORRETA * dt;
  if (mantenidas.has('ArrowUp') && state.anguloCanon - CYLINDER_SPEED * dt > 5) state.anguloCanon -= CYLINDER_SPEED * dt;
  if (mantenidas.has('ArrowDown') && state.anguloCanon + CYLINDER_SPEED * dt < 90) state.anguloCanon += CYLINDER_SPEED * dt;

  // Explosión: el puntaje solo sube cuando la bala destruye un target
  const puntajeAntes = state.puntaje;
  actualizarFisica(dt, state);
  if (state.puntaje > puntajeAntes) sonidoExplosion();

  // Sonidos continuos del tanque
  const enMovimiento = avance !== 0 || giro !== 0;
  sonidoRodaje(enMovimiento);
  sonidoChoque(enMovimiento && state.rozando);

  revisarAvistamientos();
  actualizarEscena(esc);
}

// Un target es visible si está cerca y no hay ningún muro entre él y el tanque.
const DISTANCIA_AVISTAMIENTO = 3; // en unidades del mundo: ajústala
const avistados: boolean[] = [];

function revisarAvistamientos(): void {
  state.targets.forEach((t, i) => {
    const visible =
      t.activo &&
      Math.hypot(t.posicion[0] - state.tanqueX, t.posicion[2] - state.tanqueZ) < DISTANCIA_AVISTAMIENTO &&
      hayLineaDeVista(state.tanqueX, state.tanqueZ, t.posicion[0], t.posicion[2]);
    if (visible && !avistados[i] && state.camara !== CAMARA_CENITAL) sonidoAlerta();
    avistados[i] = visible;
  });
}

// Recalcula las matrices de los tres árboles a partir del estado. No toca WebGL.
function actualizarEscena(esc: Escena): void {
  actualizarArbol(esc.raiz, state);                 // 1. tanque, cajas, targets: sus matrices de mundo
  calcularCamara(state, esc.canon.mundo, esc.vista); // 2. la cámara depende de la pose del cañón
  actualizarArbol(esc.transp, state);               // 3. los billboards dependen del ojo
  // Transparentes: de atrás hacia adelante (el más lejano primero), para que se mezclen bien
  esc.transp.hijos.sort((a, b) => (b.orden ?? 0) - (a.orden ?? 0));
  actualizarArbol(esc.ui, state);
}

// ---------------------------------------------------------------------------
// Dibujo
// ---------------------------------------------------------------------------
const normalMatrix = mat3.create();
const texMatrix = mat3.create();
const modeloSky = mat4.create();

// Si hay textura, la enlaza y activa el texturizado; si no, lo apaga. rep repite la textura (matriz de textura).
function usarTextura(gl: WebGL2RenderingContext, ff: FF, textura: WebGLTexture | null, rep: readonly [number, number]): void {
  if (textura) {
    gl.bindTexture(gl.TEXTURE_2D, textura); // acts on the active unit, still TEXTURE_UNIT
    ff.enable(TEXTURE_2D);
  } else {
    ff.disable(TEXTURE_2D);
  }
  ff.setTextureMatrix(mat3.fromScaling(texMatrix, rep));
}

function dibujarMalla(gl: WebGL2RenderingContext, ff: FF, malla: Malla): void {
  gl.bindVertexArray(malla.vao);
  ff.drawElements(gl.TRIANGLES, malla.n, gl.UNSIGNED_SHORT, 0);
}

// Dibujo con iluminación: el color sale del material (tinte) multiplicado por la textura, si hay.
function dibujarIluminado(
  gl: WebGL2RenderingContext, ff: FF, malla: Malla, mundo: mat4, tinte: Color,
  textura: WebGLTexture | null = null, rep: readonly [number, number] = [1, 1], emisivo: Color = [0, 0, 0, 1],
): void {
  ff.setMaterial({ ambient: tinte, diffuse: tinte, emissive: emisivo });
  usarTextura(gl, ff, textura, rep);
  ff.setModelMatrix(mundo);
  // FF needs the normal matrix for lit normals: setModelMatrix does not update it.
  ff.setNormalMatrix(mat3.normalFromMat4(normalMatrix, mundo));
  dibujarMalla(gl, ff, malla);
}

// Dibujo sin iluminación (cielo e interfaz): el color es ff.setColor multiplicado por la textura.
function dibujarSinLuz(gl: WebGL2RenderingContext, ff: FF, malla: Malla, mundo: mat4, tinte: Color, textura: WebGLTexture): void {
  ff.setColor(tinte);
  usarTextura(gl, ff, textura, [1, 1]);
  ff.setModelMatrix(mundo);
  dibujarMalla(gl, ff, malla);
}

// Recorre un árbol y dibuja cada nodo con la matriz de mundo que calculó actualizarArbol.
function dibujarArbol(nodo: Nodo): void {
  if (nodo.visible && !nodo.visible()) return; // un nodo oculto oculta también a sus hijos
  nodo.dibujar?.(nodo.mundo);
  for (const hijo of nodo.hijos) dibujarArbol(hijo);
}

// Árbol del mundo. Jerarquía del tanque:
//   tanque (posición * rumbo)
//    ├─ chasis
//    ├─ 6 ruedas (cada una: posición * giro del lado * eje)
//    └─ torreta (altura * giro)
//        └─ cañón (pivote * elevación)
//            └─ bala acoplada
// Cada hijo hereda la matriz del padre: al mover el tanque, todo se mueve; al girar la torreta, el cañón gira con ella.
function crearEscena(gl: WebGL2RenderingContext, ff: FF, r: Recursos): Escena {
  const colorTanque = (): Color => COLORES_TANQUE[state.colorIndex];

  const suelo = nuevoNodo({
    dibujar: (m) => dibujarIluminado(gl, ff, r.plano, m, [1, 1, 1, 1], r.cesped),
  });

  // Cajas (madera) y muros (camo): un cubo unitario escalado a su tamaño
  const obstaculos = OBSTACULOS.map((o) => {
    const [sx, sy, sz] = o.tamano;
    const esMuro = o.tipo === 'muro';
    // En un muro largo la textura se repite a lo largo para no estirarse
    const rep: [number, number] = esMuro ? [Math.max(sx, sz) / sy, 1] : [1, 1];
    return nuevoNodo({
      actualizar: (l) => {
        mat4.translate(l, l, [o.x, 0.5 + sy / 2, o.z]);
        mat4.scale(l, l, [sx, sy, sz]);
      },
      dibujar: (m) => dibujarIluminado(gl, ff, r.caja, m,
        esMuro ? [0.75, 0.75, 0.75, 1] : [1, 0.85, 0.6, 1], esMuro ? r.metal : r.madera, rep),
    });
  });

  const objetivos = state.targets.map((t) => nuevoNodo({
    visible: () => t.activo,
    actualizar: (l) => mat4.translate(l, l, t.posicion),
    dibujar: (m) => dibujarIluminado(gl, ff, r.esfera, m, COLORS[2]),
  }));

  // --- Tanque ---
  const chasis = nuevoNodo({
    actualizar: (l) => {
      mat4.translate(l, l, [0, CHASIS_Y, 0]);
      mat4.scale(l, l, CHASIS_TAMANO);
    },
    dibujar: (m) => dibujarIluminado(gl, ff, r.caja, m, colorTanque(), r.camo),
  });

  // 3 ruedas por lado. Izquierda = -X, derecha = +X. Cada lado gira con su propio ángulo.
  const ruedas = [-1, 1].flatMap((lado) => RUEDAS_Z.map((z) => nuevoNodo({
    actualizar: (l, s) => {
      mat4.translate(l, l, [lado * RUEDA_VIA, RUEDA_RADIO, z]);
      mat4.rotateX(l, l, lado < 0 ? s.giroRuedaIzq : s.giroRuedaDer); // giro de rodadura
      mat4.rotateZ(l, l, Math.PI / 2);                                // el cilindro (eje Y) pasa a tener eje X
      mat4.translate(l, l, [0, -RUEDA_ANCHO / 2, 0]);                  // centrado sobre su eje
    },
    dibujar: (m) => dibujarIluminado(gl, ff, r.rueda, m, [1, 1, 1, 1], r.caucho),
  })));

  const balaAcoplada = nuevoNodo({
    visible: () => !state.bala.activo,
    actualizar: (l) => {
      mat4.translate(l, l, [0, CANON_ALTURA + 0.015, 0]);
      mat4.scale(l, l, [0.4, 0.4, 0.4]);
    },
    dibujar: (m) => dibujarIluminado(gl, ff, r.esfera, m, COLORS[3]),
  });

  const canon = nuevoNodo({
    actualizar: (l, s) => {
      mat4.translate(l, l, [0, CANON_Y, 0]);
      mat4.rotateX(l, l, -((90 - s.anguloCanon) * Math.PI) / 180);
    },
    dibujar: (m) => dibujarIluminado(gl, ff, r.canon, m, colorTanque(), r.camo),
  }, [balaAcoplada]);

  const torreta = nuevoNodo({
    actualizar: (l, s) => {
      mat4.translate(l, l, [0, TORRETA_Y, 0]);
      mat4.rotateY(l, l, s.anguloTorreta);
    },
    dibujar: (m) => dibujarIluminado(gl, ff, r.esfera, m, colorTanque(), r.camo),
  }, [canon]);

  const tanque = nuevoNodo({
    actualizar: (l, s) => {
      mat4.translate(l, l, [s.tanqueX, 0.5, s.tanqueZ]);
      mat4.rotateY(l, l, s.rumbo);
    },
  }, [chasis, ...ruedas, torreta]);

  // La bala en vuelo usa coordenadas absolutas del mundo, así que cuelga directo de la raíz
  const balaVuelo = nuevoNodo({
    visible: () => state.bala.activo,
    actualizar: (l, s) => {
      mat4.translate(l, l, s.bala.posicion);
      mat4.scale(l, l, [0.4, 0.4, 0.4]);
    },
    dibujar: (m) => dibujarIluminado(gl, ff, r.esfera, m, COLORS[3]),
  });

  const raiz = nuevoNodo({}, [suelo, ...obstaculos, ...objetivos, tanque, balaVuelo]);

  // --- Arbustos y grama: billboards cilíndricos (sólo giran alrededor de Y para mirar al ojo) ---
  // La grama son los mismos arbustos pero diminutos y con brillo variable.
  const crearBillboard = (a: Arbusto): Nodo => {
    const n: Nodo = nuevoNodo({
      actualizar: (l, s) => {
        const dx = s.ojo[0] - a.x;
        const dz = s.ojo[2] - a.z;
        n.orden = dx * dx + dz * dz;
        mat4.translate(l, l, [a.x, 0.5 + a.alto / 2, a.z]); // apoyado sobre el suelo
        mat4.rotateY(l, l, Math.atan2(dx, dz));              // el frente (+Z) del quad apunta al ojo
        mat4.scale(l, l, [a.alto * BUSH_ASPECT, a.alto, 1]);
      },
      // Emisivo: la textura muestra sus propios colores sin importar la luz.
      // Con tono, el brillo se controla sólo con el emisivo (el material queda en negro).
      dibujar: (m) => {
        const t = a.tono;
        if (t === undefined) dibujarIluminado(gl, ff, r.quad, m, [1, 1, 1, 1], r.arbusto, [1, 1], [1, 1, 1, 1]);
        else dibujarIluminado(gl, ff, r.quad, m, [0, 0, 0, 1], r.arbusto, [1, 1], [t, t, t, 1]);
      },
    });
    return n;
  };
  const arbustos = [...ARBUSTOS, ...generarGrama(CANTIDAD_GRAMA)].map(crearBillboard);
  const transp = nuevoNodo({}, arbustos);

  return { recursos: r, raiz, canon, transp, ui: crearInterfaz(gl, ff, r), vista: mat4.create() };
}

// Árbol de la interfaz (cámara ortográfica de 16 x 9).
// raíz
// ├─ panel cámara (arriba izquierda): fondo, 3 emojis, 3 barras
// ├─ panel puntaje (arriba centro): fondo, un círculo por target
// ├─ panel fuerza (arriba derecha): fondo, 3 barras
// └─ mira (centro, sólo en primera persona): 2 barras
function crearInterfaz(gl: WebGL2RenderingContext, ff: FF, r: Recursos): Nodo {
  const ENCENDIDO: Color = [1.0, 0.9, 0.3, 1];
  const APAGADO: Color = [0.18, 0.18, 0.18, 1];
  const GRIS: Color = [0.75, 0.75, 0.75, 1];
  const ROJO: Color = [1, 0.1, 0.1, 1];

  // Hoja: un quad con su posición y tamaño relativos al padre
  const rect = (x: number, y: number, w: number, h: number, tinte: () => Color, textura: WebGLTexture): Nodo =>
    nuevoNodo({
      actualizar: (l) => {
        mat4.translate(l, l, [x, y, 0]);
        mat4.scale(l, l, [w, h, 1]);
      },
      dibujar: (m) => dibujarSinLuz(gl, ff, r.quad, m, tinte(), textura),
    });

  const fondo = (w: number, h: number): Nodo => rect(0, 0, w, h, () => [0.35, 0.3, 0.3, 0.75], r.madera);

  const panel = (x: number, y: number, hijos: Nodo[]): Nodo =>
    nuevoNodo({ actualizar: (l) => mat4.translate(l, l, [x, y, 0]) }, hijos);

  // Cámara: 3 columnas (emoji arriba, barra abajo). El índice coincide con state.camara:
  // 0 = tercera persona (regular), 1 = cenital (top), 2 = primera persona (target).
  const columnasCamara = [0, 1, 2].flatMap((i) => {
    const x = (i - 1) * 1.1;
    return [
      rect(x, 0.25, 0.5, 0.5, () => (state.camara === i ? [1, 1, 1, 1] : [1, 1, 1, 0.35]), r.emojis[i]),
      rect(x, -0.35, 0.9, 0.2, () => (state.camara === i ? ENCENDIDO : APAGADO), r.camo),
    ];
  });
  const panelCamara = panel(2.0, UI_ALTO - 0.8, [fondo(3.6, 1.4), ...columnasCamara]);

  // Puntaje: un círculo por target, rojo cuando ese target fue destruido
  const n = state.targets.length;
  const circulos = state.targets.map((t, i) =>
    rect((i - (n - 1) / 2) * 0.8, 0, 0.6, 0.6, () => (t.activo ? GRIS : ROJO), r.circulo));
  const panelPuntaje = panel(UI_ANCHO / 2, UI_ALTO - 0.8, [fondo(n * 0.8 + 0.4, 1.2), ...circulos]);

  // Fuerza: tres barras de altura creciente (sin cambios)
  const barras = [0, 1, 2].map((i) => {
    const h = 0.4 + 0.2 * i;
    return rect((i - 1) * 0.8, -0.45 + h / 2, 0.5, h, () => (i <= state.poder ? COLORS[4] : COLORS[5]), r.camo);
  });
  const panelFuerza = panel(UI_ANCHO - 1.8, UI_ALTO - 0.8, [fondo(2.8, 1.2), ...barras]);

  // Mira (sin cambios)
  const mira = nuevoNodo({
    visible: () => state.camara === CAMARA_PRIMERA,
    actualizar: (l) => mat4.translate(l, l, [UI_ANCHO / 2, UI_ALTO / 2, 0]),
  }, [
    rect(0, 0, 0.5, 0.06, () => [1, 1, 1, 1], r.camo),
    rect(0, 0, 0.06, 0.5, () => [1, 1, 1, 1], r.camo),
  ]);

  return nuevoNodo({}, [panelCamara, panelPuntaje, panelFuerza, mira]);
}

// Loop phase 3. Draw the current state. render reads the state and never changes it.
function render(gl: WebGL2RenderingContext, ff: FF, esc: Escena): void {
  const r = esc.recursos;
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // Cámara de la escena 3D
  ff.setProjectionMatrix(proyeccion);
  ff.setViewMatrix(esc.vista);

  // 1. Skybox: un cubo grande centrado en el ojo, sin luz, sin escribir profundidad.
  //    Se ve desde adentro, así que se descartan las caras frontales en lugar de las traseras.
  ff.disable(LIGHTING);
  gl.depthMask(false);
  gl.cullFace(gl.FRONT);
  mat4.fromTranslation(modeloSky, state.ojo);
  mat4.scale(modeloSky, modeloSky, [TAMANO_SKYBOX, TAMANO_SKYBOX, TAMANO_SKYBOX]);
  dibujarSinLuz(gl, ff, r.caja, modeloSky, [1, 1, 1, 1], r.cielo);
  gl.cullFace(gl.BACK);
  gl.depthMask(true);
  ff.enable(LIGHTING);

  // 2. Mundo opaco y luego los arbustos transparentes (ya ordenados de atrás hacia adelante)
  dibujarArbol(esc.raiz);
  dibujarArbol(esc.transp);

  // 3. Interfaz: cámara ortográfica encima. No se borra nada, así que la escena 3D se ve detrás.
  gl.disable(gl.DEPTH_TEST); // se dibuja en orden, sin comparar profundidad
  ff.disable(LIGHTING);
  ff.setProjectionMatrix(proyeccionUI);
  ff.setViewMatrix(vistaUI);
  dibujarArbol(esc.ui);
  ff.enable(LIGHTING);
  gl.enable(gl.DEPTH_TEST);
}

async function run(canvas: HTMLCanvasElement): Promise<void> {
  const gl = getContext(canvas);
  const ff = createFixedFunction(gl, { debug: true });

  const dEsfera = Esfera(0.06, 16, 16);
  const dCanon = Cilindro(CANON_RADIO, CANON_ALTURA, 16);
  const dRueda = Cilindro(RUEDA_RADIO, RUEDA_ANCHO, 16);

  // The loop starts only after all textures are ready.
  const recursos: Recursos = {
    plano: createMalla(gl, PLANO_VERTICES, INDICES),
    caja: createMalla(gl, CAJA_VERTICES, INDICES),
    esfera: createMalla(gl, dEsfera.vertices, dEsfera.indices),
    canon: createMalla(gl, dCanon.vertices, dCanon.indices),
    rueda: createMalla(gl, dRueda.vertices, dRueda.indices),
    quad: createMalla(gl, QUAD_VERTICES, QUAD_INDICES),
    madera: await createTexture(gl, woodUrl, gl.LINEAR, gl.REPEAT),
    metal: await createTexture(gl, metalUrl, gl.LINEAR, gl.REPEAT),
    camo: await createTexture(gl, camoUrl, gl.LINEAR, gl.REPEAT),
    arbusto: await createTexture(gl, bushUrl, gl.NEAREST, gl.CLAMP_TO_EDGE), // pixel art: keep the texels sharp
    cesped: await createTexture(gl, grassUrl, gl.LINEAR, gl.REPEAT),
    caucho: await createTexture(gl, rubberUrl, gl.LINEAR, gl.REPEAT),
    cielo: await createTexture(gl, skyUrl, gl.LINEAR, gl.CLAMP_TO_EDGE), // CLAMP evita costuras en los bordes de cada cara
    emojis: ['🎥', '🛰️', '🎯'].map((e) => crearTexturaEmoji(gl, e)),
    circulo: crearTexturaCirculo(gl),
  };

  setupState(gl, canvas);
  setupScene(ff);
  setupInput();

  const esc = crearEscena(gl, ff, recursos);
  actualizarEscena(esc); // deja listas las matrices antes del primer frame

  let last: number | null = null; // set by the first frame, so dt starts at 0
  function frame(now: number): void {
    if (last === null) last = now;
    // rAF pauses in hidden tabs. On return, (now - last) would be huge, so cap dt.
    const dt = Math.min((now - last) / 1000, MAX_DT);
    last = now;

    processInput(esc);
    update(dt, esc);
    render(gl, ff, esc);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Page scaffolding: create the canvas and start the game.
const canvas = document.createElement('canvas');
document.getElementById('stage')!.append(canvas);
run(canvas).catch(console.error);
