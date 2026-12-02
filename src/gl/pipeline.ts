// Configuración global de WebGL y de la escena: contexto, estado del pipeline, luz y proyecciones.
import { mat4 } from 'gl-matrix';
import { createFixedFunction, LIGHTING, TEXTURE_2D } from '../vendor/ff/ff';
import { CANVAS_HEIGHT, CANVAS_WIDTH, CLEAR_COLOR, UI_ALTO, UI_ANCHO } from '../constantes/visuales';

export type FF = ReturnType<typeof createFixedFunction>;

/**
 * Proyección en perspectiva de la escena 3D: convierte lo que ve la cámara (un tronco de pirámide)
 * al cubo de recorte. La relación de aspecto debe ser ancho / alto del buffer, o la imagen se estira.
 */
export const PROYECCION = mat4.perspective(mat4.create(), Math.PI / 4, CANVAS_WIDTH / CANVAS_HEIGHT, 0.05, 100);

/** Proyección ortográfica de la interfaz: el rectángulo (0, 0) a (16, 9), con Y hacia arriba y sin perspectiva. */
export const PROYECCION_UI = mat4.ortho(mat4.create(), 0, UI_ANCHO, 0, UI_ALTO, -1, 1);

/** La interfaz no tiene cámara que se mueva: su vista es la identidad. */
export const VISTA_UI = mat4.create();

export function obtenerContexto(canvas: HTMLCanvasElement): WebGL2RenderingContext {
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL2 no está disponible.');
  return gl;
}

/** Estado del pipeline: tamaño del lienzo, viewport, color de fondo, profundidad, descarte de caras y mezcla. */
export function configurarEstado(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): void {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...CLEAR_COLOR);
  gl.enable(gl.DEPTH_TEST); // las caras cercanas tienen que tapar a las lejanas
  gl.enable(gl.CULL_FACE);  // no dibujamos las caras traseras (las frontales son las antihorarias)
  // Mezcla para los transparentes: resultado = fuente * alfa + fondo * (1 - alfa). Con alfa 1 no cambia nada.
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

/** Una luz direccional, luz ambiente y texturizado. La cámara se fija en cada frame, no aquí. */
export function configurarLuces(ff: FF): void {
  ff.enable(LIGHTING);
  ff.setGlobalAmbient([0.2, 0.2, 0.2, 1]);

  // La luz VIAJA en la dirección (-1, -1, -0.5). FF espera la dirección HACIA la luz (w = 0),
  // así que invertimos el signo. Si pasáramos la dirección de viaje, se iluminarían las caras opuestas.
  ff.setLight(0, { position: [1, 1, 0.5, 0], diffuse: [1, 1, 1, 1] });
  ff.enableLight(0);

  ff.enable(TEXTURE_2D);
}
