// Disparo: convertimos la pose del cañón en la posición y la velocidad iniciales de la bala.
import { vec3 } from 'gl-matrix';
import type { mat4 } from 'gl-matrix';
import { BALA_DISTANCIA_CANON, POTENCIAS } from '../constantes/elementosEscena';
import type { State } from '../tipos';

/** Devuelve true si salió una bala (no podemos disparar si ya hay una en vuelo). */
export function disparar(canonMundo: mat4, state: State): boolean {
  if (state.bala.activo) return false;

  // La matriz de mundo del cañón ya incluye el tanque, la torreta y la elevación.
  // Su origen es el pivote del tubo y su eje Y es la dirección en que apunta.
  const origen = vec3.transformMat4(vec3.create(), [0, BALA_DISTANCIA_CANON, 0], canonMundo); // donde nace la bala
  const pivote = vec3.transformMat4(vec3.create(), [0, 0, 0], canonMundo);

  // Dirección = de la base del tubo hacia su punta, normalizada
  const direccion = vec3.subtract(vec3.create(), origen, pivote);
  vec3.normalize(direccion, direccion);

  // Velocidad inicial = dirección * rapidez del nivel de potencia elegido
  const velocidad = vec3.scale(vec3.create(), direccion, POTENCIAS[state.poder]);

  state.bala.posicion = [origen[0], origen[1], origen[2]];
  state.bala.velocidad = [velocidad[0], velocidad[1], velocidad[2]];
  state.bala.activo = true;
  return true;
}
