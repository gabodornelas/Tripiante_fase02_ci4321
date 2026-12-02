// Construcción de un nivel a partir de sus datos (niveles/nivel1.ts).
import { ALTO_GRAMA, OBSTACULOS, SUELO_MITAD } from '../constantes/elementosEscena';
import { RADIO_TARGET } from '../constantes/elementosEscena';
import type { Arbusto, CoordTarget, Obstaculo, Pared, Target } from '../tipos';

export function generarTargets(coordenadas: readonly CoordTarget[]): Target[] {
  return coordenadas.map(([x, y, z]) => ({ posicion: [x, y, z], activo: true, radio: RADIO_TARGET }));
}

/**
 * Convierte los segmentos del nivel en cajas que colisionan y se dibujan.
 * Cada segmento es horizontal o vertical. Lo alargamos por el grosor para que en las esquinas no quede un hueco.
 */
export function generarParedes(paredes: readonly Pared[], alto: number, grosor: number): Obstaculo[] {
  return paredes.map(([x1, z1, x2, z2]): Obstaculo => {
    const horizontal = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
    return {
      x: (x1 + x2) / 2,
      z: (z1 + z2) / 2,
      tamano: horizontal
        ? [Math.abs(x2 - x1) + grosor, alto, grosor]
        : [grosor, alto, Math.abs(z2 - z1) + grosor],
      tipo: 'muro',
    };
  });
}

/** Mechones de grama sobre el suelo: arbustos diminutos de brillo variable que no colisionan con nada. */
export function generarGrama(cantidad: number): Arbusto[] {
  const MARGEN_OBSTACULO = 0.03; // para que la grama no asome por el borde de una caja
  const lado = SUELO_MITAD - 0.05; // cubre todo el suelo sin salirse por el borde
  const grama: Arbusto[] = [];

  while (grama.length < cantidad) {
    const x = (Math.random() * 2 - 1) * lado;
    const z = (Math.random() * 2 - 1) * lado;

    const dentroDeObstaculo = OBSTACULOS.some(
      (o) => Math.abs(x - o.x) < o.tamano[0] / 2 + MARGEN_OBSTACULO &&
             Math.abs(z - o.z) < o.tamano[2] / 2 + MARGEN_OBSTACULO,
    );
    if (dentroDeObstaculo) continue;

    grama.push({ x, z, alto: ALTO_GRAMA, tono: 0.7 + Math.random() * 0.3 });
  }
  return grama;
}
