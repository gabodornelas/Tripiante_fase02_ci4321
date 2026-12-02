// Cámaras: calculamos la matriz de vista, que lleva el mundo al sistema de coordenadas del ojo.
// mat4.lookAt la construye con tres datos: dónde está el ojo, a qué punto mira y hacia dónde es "arriba".
import { mat4, vec3 } from 'gl-matrix';
import {
  ALTURA_CENITAL, CAMARA_CENITAL, CAMARA_TERCERA, MIRA_TERCERA, OJO_TERCERA, SEPARACION_OJO_CANON,
} from '../constantes/visuales';
import { SUELO_Y, CANON_ALTURA } from '../constantes/elementosEscena';
import type { State } from '../tipos';

// Vectores reutilizados en cada frame para no crear basura
const marcoTanque = mat4.create();
const ojo = vec3.create();
const centro = vec3.create();
const arriba = vec3.create();

/**
 * Calcula la matriz de vista de la cámara activa y guarda la posición del ojo en el estado
 * (la necesitan el skybox y los billboards).
 * canonMundo es la matriz de mundo del cañón: la primera persona sale de su punta.
 */
export function calcularCamara(state: State, canonMundo: mat4, vista: mat4): void {
  if (state.camara === CAMARA_TERCERA) camaraTercera(state);
  else if (state.camara === CAMARA_CENITAL) camaraCenital(state);
  else camaraPrimera(canonMundo);

  mat4.lookAt(vista, ojo, centro, arriba);
  state.ojo = [ojo[0], ojo[1], ojo[2]];
}

/** Sigue al tanque. Su marco es traslación * rumbo (sin la torreta), así que la cámara no gira con el cañón. */
function camaraTercera(state: State): void {
  mat4.fromTranslation(marcoTanque, [state.tanqueX, SUELO_Y, state.tanqueZ]);
  mat4.rotateY(marcoTanque, marcoTanque, state.rumbo);
  vec3.transformMat4(ojo, OJO_TERCERA, marcoTanque);
  vec3.transformMat4(centro, MIRA_TERCERA, marcoTanque);
  vec3.set(arriba, 0, 1, 0);
}

/** Desde arriba, con el norte (-Z) hacia la parte superior de la pantalla. */
function camaraCenital(state: State): void {
  vec3.set(ojo, state.tanqueX, SUELO_Y + ALTURA_CENITAL, state.tanqueZ);
  vec3.set(centro, state.tanqueX, SUELO_Y, state.tanqueZ);
  vec3.set(arriba, 0, 0, -1);
}

/**
 * Desde la punta del cañón, mirando a lo largo del tubo. Leemos las columnas de la matriz de mundo del cañón:
 * columna 1 (índices 4..6) = eje Y del cañón, o sea la dirección del tubo;
 * columna 2 (índices 8..10) = eje Z del cañón, perpendicular al tubo, que sirve como "arriba";
 * columna 3 (índices 12..14) = posición del pivote.
 */
function camaraPrimera(canonMundo: mat4): void {
  const m = canonMundo;
  const direccionTubo = vec3.fromValues(m[4], m[5], m[6]);
  const pivote = vec3.fromValues(m[12], m[13], m[14]);

  vec3.scaleAndAdd(ojo, pivote, direccionTubo, CANON_ALTURA + SEPARACION_OJO_CANON);
  vec3.add(centro, ojo, direccionTubo);
  vec3.set(arriba, m[8], m[9], m[10]);
}
