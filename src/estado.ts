// Estado del juego: todo lo que la simulación necesita, sin nada de WebGL.
import { CAMARA_TERCERA, CAMARA_CENITAL } from './constantes/visuales';
import { OBSTACULOS } from './constantes/elementosEscena';
import { ELEVACION_INICIAL, TANQUE_INICIO_X, TANQUE_INICIO_Z, TANQUE_RUMBO_INICIO,} from './constantes/elementosEscena';
import { generarParedes, generarTargets } from './logica/nivel';
import { PAREDES, TARGETS, ALTO_PAREDES, GROSOR_PAREDES } from './niveles/nivel1';
import type { State } from './tipos';
import { apuntar, leerMovimiento } from './input';
import { actualizarEscena } from './escena/escena';
import type { Escena } from './escena/escena';
import { actualizarFisica, moverTanque, dejarFuego, encenderVictoria } from './logica/fisica';
import { revisarAvistamientos } from './logica/vision';
import { detenerMusica, sonidoAlerta, sonidoChoque, sonidoExplosion, sonidoRodaje, sonidoVictoria } from './sonido';

// Cargamos las paredes del nivel como obstáculos antes de crear nada que los use
// (la grama, por ejemplo, evita colocarse dentro de ellos).
OBSTACULOS.push(...generarParedes(PAREDES, ALTO_PAREDES, GROSOR_PAREDES));

export const state: State = {
  tanqueX: TANQUE_INICIO_X,
  tanqueZ: TANQUE_INICIO_Z,
  rumbo: TANQUE_RUMBO_INICIO,
  anguloTorreta: 0,
  anguloCanon: ELEVACION_INICIAL,
  giroRuedaIzq: 0,
  giroRuedaDer: 0,
  colorIndex: 0,
  camara: CAMARA_TERCERA,
  targets: generarTargets(TARGETS),
  poder: 0,
  puntaje: 0,
  bala: {
    activo: false,
    posicion: [0, 0, 0],
    velocidad: [0, 0, 0],
  },
  ojo: [0, 0, 0],
  rozando: false,
  victoria: false,
  tiempoVictoria: 0,
  fuegos: [],
};

// Fase 2 del bucle: avanzamos la simulación dt segundos. Aquí nunca llamamos a WebGL.----------------------------------------------

export function actualizar(dt: number, esc: Escena): void {
  const { avance, giro } = leerMovimiento();
  moverTanque(dt, avance, giro, state);
  apuntar(dt, state);

  // El puntaje sólo sube cuando la bala destruye un blanco: ese es el momento de la explosión
  const puntajeAntes = state.puntaje;
  actualizarFisica(dt, state);
  if (state.puntaje > puntajeAntes){
    sonidoExplosion();
    if (state.puntaje == state.targets.length){
      sonidoVictoria();
      detenerMusica();
      encenderVictoria(state);
    }
  }
  dejarFuego(dt, state);

  // Sonidos continuos del tanque
  const enMovimiento = avance !== 0 || giro !== 0;
  sonidoRodaje(enMovimiento);
  sonidoChoque(enMovimiento && state.rozando);

  // Desde la cámara cenital vemos todo el mapa, así que la alerta de avistamiento no tiene sentido
  if (revisarAvistamientos(state) && state.camara !== CAMARA_CENITAL) sonidoAlerta();

  actualizarEscena(esc);
}
