// El tanque como jerarquía de nodos. Cada hijo hereda la matriz de su padre:
//   tanque (posición * rumbo)
//    ├─ chasis
//    ├─ 6 ruedas (posición * giro de su lado * eje)
//    └─ torreta (altura * giro)
//        └─ cañón (pivote * elevación)
//            └─ bala acoplada
// Al mover el tanque se mueve todo; al girar la torreta, el cañón y la bala acoplada giran con ella.
import { mat4 } from 'gl-matrix';
import { COLOR_BALA, COLOR_BLANCO, COLORES_TANQUE } from '../constantes/visuales';
import { BALA_DISTANCIA_CANON, ESCALA_BALA } from '../constantes/elementosEscena';
import { SUELO_Y } from '../constantes/elementosEscena';
import {
  CANON_Y, CHASIS_TAMANO, CHASIS_Y, RUEDA_ANCHO, RUEDA_RADIO, RUEDA_VIA, RUEDAS_Z, TORRETA_Y,
} from '../constantes/elementosEscena';
import type { Dibujante } from '../gl/dibujante';
import type { Recursos } from '../gl/recursos';
import { nuevoNodo } from '../logica/arbol';
import { state } from '../estado';
import type { Nodo } from '../tipos';

const colorTanque = () => COLORES_TANQUE[state.colorIndex];

function crearChasis(dib: Dibujante, r: Recursos): Nodo {
  return nuevoNodo({
    actualizar: (l) => {
      mat4.translate(l, l, [0, CHASIS_Y, 0]);
      mat4.scale(l, l, CHASIS_TAMANO); // el cubo unitario se vuelve una caja alargada
    },
    dibujar: (m) => dib.iluminado(r.caja, m, colorTanque(), { textura: r.camo }),
  });
}

/** 3 ruedas por lado. Izquierda = -X, derecha = +X. Cada lado gira con su propio ángulo acumulado. */
function crearRuedas(dib: Dibujante, r: Recursos): Nodo[] {
  return [-1, 1].flatMap((lado) => RUEDAS_Z.map((z) => nuevoNodo({
    actualizar: (l, s) => {
      mat4.translate(l, l, [lado * RUEDA_VIA, RUEDA_RADIO, z]);
      mat4.rotateX(l, l, lado < 0 ? s.giroRuedaIzq : s.giroRuedaDer); // rodadura
      mat4.rotateZ(l, l, Math.PI / 2);               // el cilindro es vertical (eje Y): lo acostamos para que su eje sea X
      mat4.translate(l, l, [0, -RUEDA_ANCHO / 2, 0]); // lo centramos sobre su eje
    },
    dibujar: (m) => dib.iluminado(r.rueda, m, COLOR_BLANCO, { textura: r.caucho }),
  })));
}

/** La bala en reposo: viaja pegada a la punta del cañón porque es su hija. */
function crearBalaAcoplada(dib: Dibujante, r: Recursos): Nodo {
  return nuevoNodo({
    visible: () => !state.bala.activo,
    actualizar: (l) => {
      mat4.translate(l, l, [0, BALA_DISTANCIA_CANON, 0]);
      mat4.scale(l, l, [ESCALA_BALA, ESCALA_BALA, ESCALA_BALA]);
    },
    dibujar: (m) => dib.iluminado(r.esfera, m, COLOR_BALA),
  });
}

/** El cañón se levanta alrededor de X desde su pivote. Su matriz de mundo es la que usan el disparo y la cámara en primera persona. */
function crearCanon(dib: Dibujante, r: Recursos): Nodo {
  return nuevoNodo({
    actualizar: (l, s) => {
      mat4.translate(l, l, [0, CANON_Y, 0]);
      // anguloCanon se mide desde la vertical, por eso (90 - ángulo) es la inclinación respecto de ella
      mat4.rotateX(l, l, -((90 - s.anguloCanon) * Math.PI) / 180);
    },
    dibujar: (m) => dib.iluminado(r.canon, m, colorTanque(), { textura: r.camo }),
  }, [crearBalaAcoplada(dib, r)]);
}

/** Devuelve el tanque entero y, aparte, el nodo del cañón (lo necesitan el disparo y la cámara). */
export function crearTanque(dib: Dibujante, r: Recursos): { tanque: Nodo; canon: Nodo } {
  const canon = crearCanon(dib, r);

  const torreta = nuevoNodo({
    actualizar: (l, s) => {
      mat4.translate(l, l, [0, TORRETA_Y, 0]);
      mat4.rotateY(l, l, s.anguloTorreta);
    },
    dibujar: (m) => dib.iluminado(r.esfera, m, colorTanque(), { textura: r.camo }),
  }, [canon]);

  const tanque = nuevoNodo({
    actualizar: (l, s) => {
      mat4.translate(l, l, [s.tanqueX, SUELO_Y, s.tanqueZ]);
      mat4.rotateY(l, l, s.rumbo);
    },
  }, [crearChasis(dib, r), ...crearRuedas(dib, r), torreta]);

  return { tanque, canon };
}
