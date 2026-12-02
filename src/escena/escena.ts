// La escena son tres árboles: el mundo opaco, los billboards transparentes y la interfaz.
import { mat4 } from 'gl-matrix';
import { state } from '../estado';
import type { Dibujante } from '../gl/dibujante';
import type { Recursos } from '../gl/recursos';
import { actualizarArbol, nuevoNodo } from '../logica/arbol';
import { calcularCamara } from '../logica/camara';
import type { Nodo } from '../tipos';
import { crearInterfaz } from './interfaz';
import { crearBalaEnVuelo, crearObjetivos, crearObstaculos, crearSuelo } from './mundo';
import { crearTanque } from './tanque';
import { crearVegetacion } from './vegetacion';

export interface Escena {
  recursos: Recursos;
  /** Mundo opaco: suelo, obstáculos, blancos, tanque y bala. */
  raiz: Nodo;
  /** El cañón también cuelga de `raiz`: lo guardamos aparte porque su matriz de mundo la usan el disparo y la cámara. */
  canon: Nodo;
  /** Billboards: se dibujan después de lo opaco y ordenados de atrás hacia adelante. */
  transp: Nodo;
  ui: Nodo;
  /** Matriz de vista de la cámara activa. */
  vista: mat4;
}

export function crearEscena(dib: Dibujante, recursos: Recursos): Escena {
  const { tanque, canon } = crearTanque(dib, recursos);

  const raiz = nuevoNodo({}, [
    crearSuelo(dib, recursos),
    ...crearObstaculos(dib, recursos),
    ...crearObjetivos(dib, recursos),
    tanque,
    crearBalaEnVuelo(dib, recursos),
  ]);

  return {
    recursos,
    raiz,
    canon,
    transp: crearVegetacion(dib, recursos),
    ui: crearInterfaz(dib, recursos),
    vista: mat4.create(),
  };
}

/** Recalculamos las matrices de los tres árboles a partir del estado. No toca WebGL. */
export function actualizarEscena(esc: Escena): void {
  actualizarArbol(esc.raiz, state);                    // 1. tanque, cajas y blancos: sus matrices de mundo
  calcularCamara(state, esc.canon.mundo, esc.vista);   // 2. la cámara depende de la pose del cañón
  actualizarArbol(esc.transp, state);                  // 3. los billboards dependen de la posición del ojo
  // Los transparentes se mezclan con lo que hay detrás, así que se dibujan del más lejano al más cercano
  esc.transp.hijos.sort((a, b) => (b.orden ?? 0) - (a.orden ?? 0));
  actualizarArbol(esc.ui, state);
}
