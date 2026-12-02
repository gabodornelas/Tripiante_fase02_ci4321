// Fase 3 del bucle: dibujamos el estado actual. Aquí leemos el estado pero nunca lo modificamos.
import { mat4 } from 'gl-matrix';
import { COLOR_BLANCO } from './constantes/visuales';
import { TAMANO_SKYBOX } from './constantes/elementosEscena';
import { LIGHTING } from './vendor/ff/ff';
import type { Escena } from './escena/escena';
import { state } from './estado';
import type { Dibujante } from './gl/dibujante';
import { PROYECCION, PROYECCION_UI, VISTA_UI } from './gl/pipeline';
import type { Recursos } from './gl/recursos';
import { dibujarArbol } from './logica/arbol';

const modeloCielo = mat4.create();

/**
 * El cielo es un cubo grande centrado en el ojo: lo acompaña siempre, así nunca nos acercamos a él.
 * Se dibuja primero, sin luz y sin escribir profundidad, para que todo lo demás lo tape.
 * Lo vemos desde adentro, así que descartamos las caras frontales en lugar de las traseras.
 */
function dibujarCielo({ gl, ff, sinLuz }: Dibujante, r: Recursos): void {
  ff.disable(LIGHTING);
  gl.depthMask(false);
  gl.cullFace(gl.FRONT);

  mat4.fromTranslation(modeloCielo, state.ojo);
  mat4.scale(modeloCielo, modeloCielo, [TAMANO_SKYBOX, TAMANO_SKYBOX, TAMANO_SKYBOX]);
  sinLuz(r.caja, modeloCielo, COLOR_BLANCO, r.cielo);

  gl.cullFace(gl.BACK);
  gl.depthMask(true);
  ff.enable(LIGHTING);
}

/**
 * La interfaz se dibuja encima de la escena 3D con otra cámara (ortográfica). No borramos nada, así que
 * el mundo se ve detrás. Sin prueba de profundidad: los elementos se pintan en el orden del árbol.
 */
function dibujarInterfaz({ gl, ff }: Dibujante, esc: Escena): void {
  gl.disable(gl.DEPTH_TEST);
  ff.disable(LIGHTING);
  ff.setProjectionMatrix(PROYECCION_UI);
  ff.setViewMatrix(VISTA_UI);

  dibujarArbol(esc.ui);

  ff.enable(LIGHTING);
  gl.enable(gl.DEPTH_TEST);
}

export function render(dib: Dibujante, esc: Escena): void {
  const { gl, ff } = dib;
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // Cámara de la escena 3D
  ff.setProjectionMatrix(PROYECCION);
  ff.setViewMatrix(esc.vista);

  dibujarCielo(dib, esc.recursos);
  dibujarArbol(esc.raiz);    // mundo opaco
  dibujarArbol(esc.transp);  // arbustos transparentes, ya ordenados de atrás hacia adelante
  dibujarInterfaz(dib, esc);
}
