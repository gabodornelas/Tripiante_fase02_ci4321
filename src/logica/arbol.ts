// Árbol de escena: cada nodo guarda su transformación respecto de su padre. Así, al mover el tanque
// se mueve todo lo que cuelga de él, y al girar la torreta el cañón gira con ella.
import { mat4 } from 'gl-matrix';
import type { Nodo, State } from '../tipos';

/** Crea un nodo con sus matrices vacías. Los hijos se dibujan después del padre. */
export function nuevoNodo(
  opciones: Pick<Nodo, 'actualizar' | 'visible' | 'dibujar'>,
  hijos: Nodo[] = [],
): Nodo {
  return { local: mat4.create(), mundo: mat4.create(), hijos, ...opciones };
}

// Pila de matrices de mundo: el tope es la matriz del padre del nodo que estamos visitando.
const pila: mat4[] = [];

/**
 * Recorremos el árbol en profundidad y calculamos la matriz de mundo de cada nodo:
 * mundo = mundo del padre * local. El orden importa: la matriz del padre va a la izquierda,
 * porque primero se aplica la transformación del nodo y después la de sus ancestros.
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

  pila.push(nodo.mundo); // este nodo es el padre de sus hijos
  for (const hijo of nodo.hijos) visitar(hijo, state);
  pila.pop();            // al terminar con los hijos volvemos al padre
}

/** Dibujamos cada nodo con la matriz de mundo que calculó actualizarArbol. */
export function dibujarArbol(nodo: Nodo): void {
  if (nodo.visible && !nodo.visible()) return; // un nodo oculto oculta también a sus hijos
  nodo.dibujar?.(nodo.mundo);
  for (const hijo of nodo.hijos) dibujarArbol(hijo);
}
