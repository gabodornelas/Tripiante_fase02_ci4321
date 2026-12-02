// Todo lo que se carga una sola vez en la GPU: mallas y texturas.
import woodUrl from '../textures/Wood_07-512x512.png';
import metalUrl from '../textures/metal.png';
import camoUrl from '../textures/camo.png';
import bushUrl from '../textures/bush.png';
import grassUrl from '../textures/grass.png';
import skyUrl from '../textures/sky.png';
import rubberUrl from '../textures/caucho.png';
import fireUrl from '../textures/fire.png';
import { INDICES, PLANO_VERTICES, CAJA_VERTICES, QUAD_VERTICES, QUAD_INDICES } from '../constantes/vertices';
import { crearEsfera, crearCilindro } from '../constantes/figuras';
import { CANON_ALTURA, CANON_RADIO, RUEDA_ANCHO, RUEDA_RADIO } from '../constantes/elementosEscena';
import { RADIO_ESFERA } from '../constantes/elementosEscena';
import { crearMalla } from './mallas';
import type { Malla } from './mallas';
import { cargarTextura, crearTexturaCirculo, crearTexturaEmoji } from './texturas';

export interface Recursos {
  // Mallas
  plano: Malla;
  caja: Malla;
  esfera: Malla;
  canon: Malla;
  rueda: Malla;
  quad: Malla;
  // Texturas
  madera: WebGLTexture;
  metal: WebGLTexture;
  camo: WebGLTexture;
  arbusto: WebGLTexture;
  fuego: WebGLTexture;
  cesped: WebGLTexture;
  cielo: WebGLTexture;
  caucho: WebGLTexture;
  emojis: WebGLTexture[]; // 0 = tercera persona, 1 = cenital, 2 = primera persona (el índice coincide con la cámara)
  circulo: WebGLTexture;
}

const SEGMENTOS = 16;

/** El bucle del juego sólo arranca cuando esta función termina: así ninguna textura falta en el primer frame. */
export async function cargarRecursos(gl: WebGL2RenderingContext): Promise<Recursos> {
  const esfera = crearEsfera(RADIO_ESFERA, SEGMENTOS, SEGMENTOS);
  const canon = crearCilindro(CANON_RADIO, CANON_ALTURA, SEGMENTOS);
  const rueda = crearCilindro(RUEDA_RADIO, RUEDA_ANCHO, SEGMENTOS);

  // Las imágenes se decodifican en paralelo; la subida a la GPU de cada una es inmediata
  const [madera, metal, camo, arbusto, cesped, caucho, cielo, fuego] = await Promise.all([
    cargarTextura(gl, woodUrl, gl.LINEAR, gl.REPEAT),
    cargarTextura(gl, metalUrl, gl.LINEAR, gl.REPEAT),
    cargarTextura(gl, camoUrl, gl.LINEAR, gl.REPEAT),
    cargarTextura(gl, bushUrl, gl.NEAREST, gl.CLAMP_TO_EDGE),  // pixel art: mantenemos los texels nítidos
    cargarTextura(gl, grassUrl, gl.LINEAR, gl.REPEAT),
    cargarTextura(gl, rubberUrl, gl.LINEAR, gl.REPEAT),
    cargarTextura(gl, skyUrl, gl.LINEAR, gl.CLAMP_TO_EDGE),    // CLAMP evita costuras en los bordes de cada cara
    cargarTextura(gl, fireUrl, gl.NEAREST, gl.CLAMP_TO_EDGE), // usa gl.LINEAR si no es pixel art
  ]);

  return {
    plano: crearMalla(gl, PLANO_VERTICES, INDICES),
    caja: crearMalla(gl, CAJA_VERTICES, INDICES),
    esfera: crearMalla(gl, esfera.vertices, esfera.indices),
    canon: crearMalla(gl, canon.vertices, canon.indices),
    rueda: crearMalla(gl, rueda.vertices, rueda.indices),
    quad: crearMalla(gl, QUAD_VERTICES, QUAD_INDICES),
    madera, metal, camo, arbusto, cesped, caucho, cielo, fuego,
    emojis: ['🎥', '🛰️', '🎯'].map((e) => crearTexturaEmoji(gl, e)),
    circulo: crearTexturaCirculo(gl),
  };
}
