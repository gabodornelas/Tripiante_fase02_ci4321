// Interfaz: un árbol de rectángulos que se dibuja con cámara ortográfica de 16 x 9 unidades.
// raíz
// ├─ panel de cámara (arriba izquierda): fondo, 3 emojis, 3 barras y 3 textos
// ├─ panel de puntaje (arriba centro): fondo, un círculo por blanco y el texto x/total
// ├─ panel de fuerza (arriba derecha): fondo, 3 barras y los números 1, 2, 3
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
import { ATLAS_COLS, ATLAS_FILAS, uvCaracter } from '../gl/texturas';
import { nuevoNodo } from '../logica/arbol';
import type { Nodo } from '../tipos';

const NOMBRES_CAMARA = ['3rd Person', 'Cenital', 'POV'];

/**
 * Texto centrado en (x, y): un quad cuadrado por carácter posible, visible sólo si el texto actual llega hasta él.
 * Cada quad muestra una celda del atlas: la matriz de textura escala a 1/16 x 1/6 y desplaza a la celda del carácter.
 * alto = lado del quad; las letras avanzan alto * 0.5 (las celdas se solapan, pero sólo el glifo es opaco).
 */
function crearTexto(dib: Dibujante, r: Recursos, x: number, y: number, alto: number, maxCaracteres: number,
                    texto: () => string, tinte: () => Color): Nodo {
  const avance = alto * 0.5;
  const letras = Array.from({ length: maxCaracteres }, (_, i) => nuevoNodo({
    visible: () => i < texto().length,
    actualizar: (l) => {
      mat4.translate(l, l, [i * avance, 0, 0]);
      mat4.scale(l, l, [alto, alto, 1]);
    },
    dibujar: (m) => dib.sinLuz(r.quad, m, tinte(), r.fuente,
      [1 / ATLAS_COLS, 1 / ATLAS_FILAS], uvCaracter(texto().charCodeAt(i))),
  }));
  return nuevoNodo({
    // Centramos según la longitud actual del texto
    actualizar: (l) => mat4.translate(l, l, [x - (texto().length - 1) * avance / 2, y, 0]),
  }, letras);
}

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

  /** Fondo del panel; dy lo desplaza hacia abajo para dejar espacio al texto. */
  const fondo = (ancho: number, alto: number, dy = 0): Nodo => rect(0, dy, ancho, alto, () => UI_FONDO, r.madera);

  /** Un panel sólo agrupa y mueve a sus hijos. */
  const panel = (x: number, y: number, hijos: Nodo[]): Nodo =>
    nuevoNodo({ actualizar: (l) => mat4.translate(l, l, [x, y, 0]) }, hijos);

  /** Texto relativo al padre. */
  const texto = (x: number, y: number, alto: number, maxCaracteres: number, contenido: () => string, tinte: () => Color): Nodo =>
    crearTexto(dib, r, x, y, alto, maxCaracteres, contenido, tinte);

  return { rect, fondo, panel, texto };
}

type Herramientas = ReturnType<typeof crearHerramientas>;

/** Tres columnas (emoji, barra y nombre). El índice coincide con state.camara: 0 tercera, 1 cenital, 2 primera. */
function crearPanelCamara({ rect, fondo, panel, texto }: Herramientas, r: Recursos): Nodo {
  const columnas = [0, 1, 2].flatMap((i) => {
    const x = (i - 1) * 1.1;
    const activa = () => state.camara === i;
    return [
      rect(x, 0.25, 0.5, 0.5, () => (activa() ? COLOR_BLANCO : [1, 1, 1, 0.35]), r.emojis[i]),
      rect(x, -0.35, 0.9, 0.2, () => (activa() ? UI_ENCENDIDO : UI_APAGADO), r.camo),
      texto(x, -0.8, 0.24, 10, () => NOMBRES_CAMARA[i], () => (activa() ? UI_ENCENDIDO : UI_GRIS)),
    ];
  });
  return panel(2.0, UI_ALTO - 0.8, [fondo(3.6, 1.8, -0.2), ...columnas]);
}

/** Un círculo por blanco (gris en pie, rojo destruido) y debajo el texto x/total. */
function crearPanelPuntaje({ rect, fondo, panel, texto }: Herramientas, r: Recursos): Nodo {
  const n = state.targets.length;
  const circulos = state.targets.map((t, i) =>
    rect((i - (n - 1) / 2) * 0.8, 0, 0.6, 0.6, () => (t.activo ? UI_GRIS : UI_ROJO), r.circulo));
  return panel(UI_ANCHO / 2, UI_ALTO - 0.8, [
    fondo(n * 0.8 + 0.4, 1.6, -0.2),
    ...circulos,
    texto(0, -0.65, 0.4, 8, () => `${state.puntaje}/${state.targets.length}`, () => COLOR_BLANCO),
  ]);
}

/** Tres barras de altura creciente y debajo su número (1, 2, 3). Se resalta el nivel elegido. */
function crearPanelFuerza({ rect, fondo, panel, texto }: Herramientas, r: Recursos): Nodo {
  const barras = [0, 1, 2].map((i) => {
    const alto = 0.4 + 0.2 * i;
    return rect((i - 1) * 0.8, -0.45 + alto / 2, 0.5, alto, () => (i <= state.poder ? UI_FUERZA_ON : UI_FUERZA_OFF), r.camo);
  });
  const numeros = [0, 1, 2].map((i) =>
    texto((i - 1) * 0.8, -0.75, 0.4, 1, () => String(i + 1), () => (i === state.poder ? UI_FUERZA_ON : UI_GRIS)));
  return panel(UI_ANCHO - 1.8, UI_ALTO - 0.8, [fondo(2.8, 1.7, -0.25), ...barras, ...numeros]);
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