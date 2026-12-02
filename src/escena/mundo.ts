// Elementos del mundo opaco: suelo, cajas y muros, blancos y bala en vuelo.
import { mat4 } from 'gl-matrix';
import { COLOR_BALA, COLOR_BLANCO, COLOR_OBJETIVO, TINTE_CAJA, TINTE_MURO } from '../constantes/visuales';
import { OBSTACULOS, SUELO_Y } from '../constantes/elementosEscena';
import { ESCALA_BALA } from '../constantes/elementosEscena';
import type { Dibujante } from '../gl/dibujante';
import type { Recursos } from '../gl/recursos';
import { nuevoNodo } from '../logica/arbol';
import { state } from '../estado';
import type { Nodo } from '../tipos';

export function crearSuelo(dib: Dibujante, r: Recursos): Nodo {
  return nuevoNodo({
    dibujar: (m) => dib.iluminado(r.plano, m, COLOR_BLANCO, { textura: r.cesped }),
  });
}

/**
 * Cajas (madera) y muros (camuflaje). Ambos son el mismo cubo unitario: lo escalamos a su tamaño
 * y lo apoyamos sobre el suelo (el centro queda a la mitad de su alto).
 */
export function crearObstaculos(dib: Dibujante, r: Recursos): Nodo[] {
  return OBSTACULOS.map((o) => {
    const [sx, sy, sz] = o.tamano;
    const esMuro = o.tipo === 'muro';
    // En un muro largo repetimos la textura a lo largo para que no se estire
    const rep: [number, number] = esMuro ? [Math.max(sx, sz) / sy, 1] : [1, 1];

    return nuevoNodo({
      actualizar: (l) => {
        mat4.translate(l, l, [o.x, SUELO_Y + sy / 2, o.z]);
        mat4.scale(l, l, [sx, sy, sz]);
      },
      dibujar: (m) => dib.iluminado(r.caja, m, esMuro ? TINTE_MURO : TINTE_CAJA, {
        textura: esMuro ? r.metal : r.madera,
        rep,
      }),
    });
  });
}

/** Cada blanco es una esfera en su posición del mundo. Si fue destruido, no se dibuja. */
export function crearObjetivos(dib: Dibujante, r: Recursos): Nodo[] {
  return state.targets.map((t) => nuevoNodo({
    visible: () => t.activo,
    actualizar: (l) => mat4.translate(l, l, t.posicion),
    dibujar: (m) => dib.iluminado(r.esfera, m, COLOR_OBJETIVO),
  }));
}

/**
 * La bala en vuelo usa coordenadas absolutas del mundo, así que cuelga directo de la raíz.
 * Cuando está en reposo se dibuja la bala acoplada al cañón (ver tanque.ts).
 */
export function crearBalaEnVuelo(dib: Dibujante, r: Recursos): Nodo {
  return nuevoNodo({
    visible: () => state.bala.activo,
    actualizar: (l, s) => {
      mat4.translate(l, l, s.bala.posicion);
      mat4.scale(l, l, [ESCALA_BALA, ESCALA_BALA, ESCALA_BALA]);
    },
    dibujar: (m) => dib.iluminado(r.esfera, m, COLOR_BALA),
  });
}
