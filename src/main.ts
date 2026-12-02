import './style.css';
import { createFixedFunction } from './vendor/ff/ff';
import { actualizar } from './estado';
import { procesarAcciones } from './input';
import { iniciarTeclado } from './input';
import { actualizarEscena, crearEscena } from './escena/escena';
import { state } from './estado';
import { crearDibujante } from './gl/dibujante';
import { configurarEstado, configurarLuces, obtenerContexto } from './gl/pipeline';
import { cargarRecursos } from './gl/recursos';
import { render } from './render';
import { iniciarAudio } from './sonido';

// Si la pestaña estuvo oculta, requestAnimationFrame se pausa y el primer dt al volver sería enorme.
// Lo limitamos para que la simulación no dé un salto.
const MAX_DT = 0.1; // segundos

// Cada frame hace tres fases separadas:
//   1. procesarAcciones: leemos lo que hizo el usuario.
//   2. actualizar(dt): avanzamos la simulación el tiempo transcurrido dt.
//   3. render: dibujamos el estado actual.
// Las fases no se mezclan: render nunca cambia el estado y actualizar nunca llama a WebGL.

async function run(canvas: HTMLCanvasElement): Promise<void> {
  const gl = obtenerContexto(canvas);
  const ff = createFixedFunction(gl, { debug: true });

  // El bucle arranca recién cuando todas las texturas están listas
  const recursos = await cargarRecursos(gl);

  configurarEstado(gl, canvas);
  configurarLuces(ff);
  iniciarTeclado(iniciarAudio);

  const dib = crearDibujante(gl, ff);
  const esc = crearEscena(dib, recursos);
  actualizarEscena(esc); // dejamos listas las matrices antes del primer frame

  let anterior: number | null = null; // lo fija el primer frame, así que el primer dt es 0
  function frame(ahora: number): void {
    if (anterior === null) anterior = ahora;
    const dt = Math.min((ahora - anterior) / 1000, MAX_DT);
    anterior = ahora;

    procesarAcciones(state, esc.canon.mundo);
    actualizar(dt, esc);
    render(dib, esc);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Creamos el lienzo y arrancamos el juego
const canvas = document.createElement('canvas');
document.getElementById('stage')!.append(canvas);
run(canvas).catch(console.error);
