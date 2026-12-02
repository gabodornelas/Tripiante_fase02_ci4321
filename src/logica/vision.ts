// Línea de vista: ¿ve el tanque a un blanco sin que un muro se interponga?
import { DISTANCIA_AVISTAMIENTO, OBSTACULOS } from '../constantes/elementosEscena';
import type { Obstaculo, State } from '../tipos';

/**
 * Segmento contra caja vista desde arriba (método de las "losas"). Para cada eje calculamos el tramo
 * del segmento, entre t = 0 y t = 1, en que está dentro de la franja de la caja. Si los tramos de X y de Z
 * no se solapan, el segmento nunca está dentro de la caja a la vez en los dos ejes: no la cruza.
 */
function segmentoCruzaObstaculo(x0: number, z0: number, x1: number, z1: number, o: Obstaculo): boolean {
  let entra = 0;
  let sale = 1;
  const ejes: [number, number, number, number][] = [
    // [origen, desplazamiento, mínimo de la caja, máximo de la caja]
    [x0, x1 - x0, o.x - o.tamano[0] / 2, o.x + o.tamano[0] / 2],
    [z0, z1 - z0, o.z - o.tamano[2] / 2, o.z + o.tamano[2] / 2],
  ];

  for (const [p, d, min, max] of ejes) {
    if (Math.abs(d) < 1e-9) {
      if (p < min || p > max) return false; // paralelo al eje y fuera de la franja
    } else {
      let ta = (min - p) / d;
      let tb = (max - p) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      entra = Math.max(entra, ta);
      sale = Math.min(sale, tb);
      if (entra > sale) return false;
    }
  }
  return true;
}

/** Verdadero si ningún muro ni caja se interpone entre (x0, z0) y (x1, z1). */
export function hayLineaDeVista(x0: number, z0: number, x1: number, z1: number): boolean {
  return !OBSTACULOS.some((o) => segmentoCruzaObstaculo(x0, z0, x1, z1, o));
}

// Qué blancos veíamos en el frame anterior: así detectamos el instante en que uno aparece.
const avistados: boolean[] = [];

/** Devuelve true si en este frame algún blanco acaba de entrar en nuestro campo de visión. */
export function revisarAvistamientos(state: State): boolean {
  let hayNuevo = false;
  state.targets.forEach((t, i) => {
    const visible =
      t.activo &&
      Math.hypot(t.posicion[0] - state.tanqueX, t.posicion[2] - state.tanqueZ) < DISTANCIA_AVISTAMIENTO &&
      hayLineaDeVista(state.tanqueX, state.tanqueZ, t.posicion[0], t.posicion[2]);

    if (visible && !avistados[i]) hayNuevo = true;
    avistados[i] = visible;
  });
  return hayNuevo;
}
