import {
  TANQUE_INICIO_X, TANQUE_INICIO_Z, TANQUE_RUMBO_INICIO, ELEVACION_INICIAL,
} from '../constantes/elementosEscena';
import { CAMARA_TERCERA } from '../constantes/visuales';
import type { State } from '../tipos';

/** Devuelve todo al estado inicial: el tanque, los blancos, el puntaje, el color y la cámara. */
export function reiniciar(state: State): void {
  state.tanqueX = TANQUE_INICIO_X;
  state.tanqueZ = TANQUE_INICIO_Z;
  state.rumbo = TANQUE_RUMBO_INICIO;
  state.anguloTorreta = 0;
  state.anguloCanon = ELEVACION_INICIAL;
  state.giroRuedaIzq = 0;
  state.giroRuedaDer = 0;
  state.poder = 0;
  state.puntaje = 0;
  state.colorIndex = 0;
  state.camara = CAMARA_TERCERA;
  state.bala.activo = false;
  state.bala.posicion = [0, 0, 0];
  state.bala.velocidad = [0, 0, 0];
  for (const t of state.targets) t.activo = true;
  state.victoria = false;
  state.tiempoVictoria = 0;
  state.fuegos.length = 0;
}
