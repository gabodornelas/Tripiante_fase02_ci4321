// Interfaz: un árbol de rectángulos que se dibuja con cámara ortográfica de 16 x 9 unidades.
// raíz
// ├─ panel de cámara (arriba izquierda): fondo, 3 emojis y 3 barras
// ├─ panel de puntaje (arriba centro): fondo y un círculo por blanco
// ├─ panel de fuerza (arriba derecha): fondo y 3 barras
// └─ mira (centro, sólo en primera persona): 2 barras
import { mat4 } from 'gl-matrix';
import type { Color } from '../vendor/ff/ff';
import { CAMARA_PRIMERA } from '../constantes/visuales';
import {
  COLOR_BLANCO, UI_APAGADO, UI_ENCENDIDO, UI_FONDO, UI_FUERZA_OFF, UI_FUERZA_ON, UI_GRIS, UI_ROJO,
} from '../constantes/visuales';
import { UI_ALTO, UI_ANCHO } from '../constantes/visuales';
import { state } from '../estado';
import type { Dibujante } from '../gl/dibujante';
import type { Recursos } from '../gl/recursos';
import { nuevoNodo } from '../logica/arbol';
import type { Nodo } from '../tipos';

/** Herramientas para armar la interfaz: todo es un quad escalado y trasladado respecto de su padre. */
function crearHerramientas(dib: Dibujante, r: Recursos) {
  /** Hoja del árbol: un quad con posición y tamaño relativos al padre. El tinte se evalúa en cada frame. */
  const rect = (x: number, y: number, ancho: number, alto: number, tinte: () => Color, textura: WebGLTexture): Nodo =>
    nuevoNodo({
      actualizar: (l) => {
        mat4.translate(l, l, [x, y, 0]);
        mat4.scale(l, l, [ancho, alto, 1]);
      },
      dibujar: (m) => dib.sinLuz(r.quad, m, tinte(), textura),
    });

  const fondo = (ancho: number, alto: number): Nodo => rect(0, 0, ancho, alto, () => UI_FONDO, r.madera);

  /** Un panel sólo agrupa y mueve a sus hijos. */
  const panel = (x: number, y: number, hijos: Nodo[]): Nodo =>
    nuevoNodo({ actualizar: (l) => mat4.translate(l, l, [x, y, 0]) }, hijos);

  return { rect, fondo, panel };
}

type Herramientas = ReturnType<typeof crearHerramientas>;

/** Tres columnas (emoji arriba, barra abajo). El índice coincide con state.camara: 0 tercera, 1 cenital, 2 primera. */
function crearPanelCamara({ rect, fondo, panel }: Herramientas, r: Recursos): Nodo {
  const columnas = [0, 1, 2].flatMap((i) => {
    const x = (i - 1) * 1.1;
    const activa = () => state.camara === i;
    return [
      rect(x, 0.25, 0.5, 0.5, () => (activa() ? COLOR_BLANCO : [1, 1, 1, 0.35]), r.emojis[i]),
      rect(x, -0.35, 0.9, 0.2, () => (activa() ? UI_ENCENDIDO : UI_APAGADO), r.camo),
    ];
  });
  return panel(2.0, UI_ALTO - 0.8, [fondo(3.6, 1.4), ...columnas]);
}

/** Un círculo por blanco: gris mientras está en pie, rojo cuando lo destruimos. */
function crearPanelPuntaje({ rect, fondo, panel }: Herramientas, r: Recursos): Nodo {
  const n = state.targets.length;
  const circulos = state.targets.map((t, i) =>
    rect((i - (n - 1) / 2) * 0.8, 0, 0.6, 0.6, () => (t.activo ? UI_GRIS : UI_ROJO), r.circulo));
  return panel(UI_ANCHO / 2, UI_ALTO - 0.8, [fondo(n * 0.8 + 0.4, 1.2), ...circulos]);
}

/** Tres barras de altura creciente. Se encienden las que no superan el nivel de potencia elegido. */
function crearPanelFuerza({ rect, fondo, panel }: Herramientas, r: Recursos): Nodo {
  const barras = [0, 1, 2].map((i) => {
    const alto = 0.4 + 0.2 * i;
    return rect((i - 1) * 0.8, -0.45 + alto / 2, 0.5, alto, () => (i <= state.poder ? UI_FUERZA_ON : UI_FUERZA_OFF), r.camo);
  });
  return panel(UI_ANCHO - 1.8, UI_ALTO - 0.8, [fondo(2.8, 1.2), ...barras]);
}

/** Cruz en el centro de la pantalla, sólo cuando miramos por el cañón. */
function crearMira({ rect }: Herramientas, r: Recursos): Nodo {
  return nuevoNodo({
    visible: () => state.camara === CAMARA_PRIMERA,
    actualizar: (l) => mat4.translate(l, l, [UI_ANCHO / 2, UI_ALTO / 2, 0]),
  }, [
    rect(0, 0, 0.5, 0.06, () => COLOR_BLANCO, r.camo),
    rect(0, 0, 0.06, 0.5, () => COLOR_BLANCO, r.camo),
  ]);
}

export function crearInterfaz(dib: Dibujante, r: Recursos): Nodo {
  const h = crearHerramientas(dib, r);
  return nuevoNodo({}, [
    crearPanelCamara(h, r),
    crearPanelPuntaje(h, r),
    crearPanelFuerza(h, r),
    crearMira(h, r),
  ]);
}
