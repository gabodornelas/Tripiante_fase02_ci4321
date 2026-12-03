// Texturas: imágenes de archivo y texturas que dibujamos nosotros en un canvas 2D (emojis y círculo).
import { TEXTURE_UNIT } from '../vendor/ff/ff';

/** Copia la imagen o el canvas a la GPU, en la unidad de textura que FF muestrea. */
function subirTextura(gl: WebGL2RenderingContext, fuente: TexImageSource, filtro: number, envoltura: number): WebGLTexture {
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
  const textura = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, textura);

  // Las filas de una imagen empiezan arriba, pero en GL t = 0 es abajo: invertimos las filas al subirla
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);

  // El filtro por defecto necesita mipmaps; sin ellos la textura se muestrea en negro. Por eso lo fijamos.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
  // REPEAT repite la imagen cuando s o t salen de [0, 1]; CLAMP_TO_EDGE usa el texel del borde
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, envoltura);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, envoltura);
  return textura;
}

export async function cargarTextura(
  gl: WebGL2RenderingContext, url: string, filtro: number, envoltura: number,
): Promise<WebGLTexture> {
  const imagen = new Image();
  imagen.src = url;
  await imagen.decode(); // esperamos a que la imagen esté completa antes de subirla
  return subirTextura(gl, imagen, filtro, envoltura);
}

/** Canvas cuadrado de 128 px sobre el que dibujamos antes de convertirlo en textura. */
function crearCanvas128(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  return { canvas, ctx: canvas.getContext('2d')! };
}

/** Textura de un emoji: usamos el texto del sistema para no depender de imágenes. */
export function crearTexturaEmoji(gl: WebGL2RenderingContext, emoji: string): WebGLTexture {
  const { canvas, ctx } = crearCanvas128();
  ctx.font = '96px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 64, 70);
  return subirTextura(gl, canvas, gl.LINEAR, gl.CLAMP_TO_EDGE);
}

/** Círculo blanco: al multiplicarlo por un color de la interfaz obtenemos un círculo de ese color. */
export function crearTexturaCirculo(gl: WebGL2RenderingContext): WebGLTexture {
  const { canvas, ctx } = crearCanvas128();
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  return subirTextura(gl, canvas, gl.LINEAR, gl.CLAMP_TO_EDGE);
}

export const ATLAS_COLS = 16;
export const ATLAS_FILAS = 6;
const CELDA = 32;
const PRIMER_CODIGO = 32; // espacio

/** Atlas de fuente: los caracteres ASCII 32..126 en una cuadrícula, dibujados en un canvas 2D. */
export function crearTexturaFuente(gl: WebGL2RenderingContext): WebGLTexture {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * CELDA;
  canvas.height = ATLAS_FILAS * CELDA;
  const ctx = canvas.getContext('2d')!;
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff'; // blanco: el tinte de la interfaz lo colorea

  for (let i = 0; i < ATLAS_COLS * ATLAS_FILAS; i++) {
    const col = i % ATLAS_COLS;
    const fila = Math.floor(i / ATLAS_COLS);
    ctx.fillText(String.fromCharCode(PRIMER_CODIGO + i), col * CELDA + CELDA / 2, fila * CELDA + CELDA / 2 + 2);
  }
  return subirTextura(gl, canvas, gl.LINEAR, gl.CLAMP_TO_EDGE);
}

/** Desplazamiento (s, t) de la celda de un carácter. La escala de cada celda es 1/ATLAS_COLS × 1/ATLAS_FILAS. */
export function uvCaracter(codigo: number): [number, number] {
  const valido = codigo >= PRIMER_CODIGO && codigo < PRIMER_CODIGO + ATLAS_COLS * ATLAS_FILAS;
  const i = (valido ? codigo : 63) - PRIMER_CODIGO; // fuera de rango: '?'
  const col = i % ATLAS_COLS;
  const fila = Math.floor(i / ATLAS_COLS);
  // La textura se sube con FLIP_Y: la fila 0 del canvas (arriba) queda en t cercano a 1
  return [col / ATLAS_COLS, 1 - (fila + 1) / ATLAS_FILAS];
}