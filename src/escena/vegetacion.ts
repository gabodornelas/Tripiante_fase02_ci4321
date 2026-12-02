// Arbustos y grama: billboards cilíndricos. Son quads con textura transparente que sólo giran alrededor
// de Y para mirar siempre al ojo, así parecen volúmenes aunque sean planos.
import { mat4 } from 'gl-matrix';
import { COLOR_BLANCO, COLOR_NEGRO } from '../constantes/visuales';
import { ARBUSTO_ASPECTO, ARBUSTOS, CANTIDAD_GRAMA,FUEGO_ASPECTO, MAX_FUEGOS, SUELO_Y } from '../constantes/elementosEscena';
import type { Dibujante } from '../gl/dibujante';
import type { Recursos } from '../gl/recursos';
import { nuevoNodo } from '../logica/arbol';
import { generarGrama } from '../logica/nivel';
import type { Arbusto, Nodo } from '../tipos';
import { state } from '../estado';

function crearBillboard(dib: Dibujante, r: Recursos, a: Arbusto): Nodo {
  const nodo: Nodo = nuevoNodo({
    actualizar: (l, s) => {
      const dx = s.ojo[0] - a.x;
      const dz = s.ojo[2] - a.z;
      nodo.orden = dx * dx + dz * dz; // distancia al ojo al cuadrado, para ordenar los transparentes

      mat4.translate(l, l, [a.x, SUELO_Y + a.alto / 2, a.z]);       // apoyado sobre el suelo
      mat4.rotateY(l, l, Math.atan2(dx, dz));                        // el frente (+Z) del quad apunta al ojo
      mat4.scale(l, l, [a.alto * ARBUSTO_ASPECTO, a.alto, 1]);       // proporción de la imagen original
    },
    // Usamos emisivo para que la textura muestre sus propios colores sin importar la luz.
    // Con tono, el brillo lo controla sólo el emisivo y el material queda en negro.
    dibujar: (m) => {
      const tono = a.tono;
      if (tono === undefined) {
        dib.iluminado(r.quad, m, COLOR_BLANCO, { textura: r.arbusto, emisivo: COLOR_BLANCO });
      } else {
        dib.iluminado(r.quad, m, COLOR_NEGRO, { textura: r.arbusto, emisivo: [tono, tono, tono, 1] });
      }
    },
  });
  return nodo;
}

/** Nodo del fuego número i: se dibuja sólo si existe state.fuegos[i] (igual que la bala y los blancos). */
function crearFuego(dib: Dibujante, r: Recursos, i: number): Nodo {
  const nodo: Nodo = nuevoNodo({
    visible: () => i < state.fuegos.length,
    actualizar: (l, s) => {
      const f = s.fuegos[i];
      if (!f) { nodo.orden = -1; return; }
      const dx = s.ojo[0] - f.x;
      const dz = s.ojo[2] - f.z;
      nodo.orden = dx * dx + dz * dz;

      mat4.translate(l, l, [f.x, SUELO_Y + f.alto / 2, f.z]);
      mat4.rotateY(l, l, Math.atan2(dx, dz));
      mat4.scale(l, l, [f.alto * FUEGO_ASPECTO, f.alto, 1]);
    },
    dibujar: (m) => dib.iluminado(r.quad, m, COLOR_BLANCO, { textura: r.fuego, emisivo: COLOR_BLANCO }),
  });
  return nodo;
}

/** Los arbustos del nivel más la grama aleatoria, todos bajo un mismo nodo que luego se ordena por distancia. */
export function crearVegetacion(dib: Dibujante, r: Recursos): Nodo {
  const plantas = [...ARBUSTOS, ...generarGrama(CANTIDAD_GRAMA)];
  const fuegos = Array.from({ length: MAX_FUEGOS }, (_, i) => crearFuego(dib, r, i));
  return nuevoNodo({}, [...plantas.map((a) => crearBillboard(dib, r, a)), ...fuegos]);
}
