import musicaUrl from './sonidos/musica.mp3';
import rodajeUrl from './sonidos/rodaje.mp3';
import disparoUrl from './sonidos/disparo.mp3';
import choqueUrl from './sonidos/choque.mp3';
import explosionUrl from './sonidos/explosion.mp3';
import alertaUrl from './sonidos/alerta.mp3';
import zoomUrl from './sonidos/zoom.mp3';
import laserUrl from './sonidos/laser.mp3';
import victoriaUrl from './sonidos/victoria.mp3';

/** Crea un sonido con su volumen (de 0 a 1). Precargamos el archivo para que suene sin retraso. */
function crear(url: string, volumen: number, loop = false): HTMLAudioElement {
  const audio = new Audio(url);
  audio.volume = volumen;
  audio.loop = loop;
  audio.preload = 'auto';
  return audio;
}

const musica = crear(musicaUrl, 0.35, true);
const rodaje = crear(rodajeUrl, 0.1, true);
const disparo = crear(disparoUrl, 0.8);
const choque = crear(choqueUrl, 0.6);
const explosion = crear(explosionUrl, 0.9);
const alerta = crear(alertaUrl, 0.7);
const zoom = crear(zoomUrl, 0.5);
const laser = crear(laserUrl, 0.5);
const victoria = crear(victoriaUrl, 0.5);

/** Reproduce desde el inicio. El catch evita errores si el navegador todavía bloquea el audio. */
function reproducir(audio: HTMLAudioElement): void {
  audio.currentTime = 0;
  void audio.play().catch(() => {});
}

// Los navegadores bloquean el audio hasta que el usuario toca una tecla o hace clic.
// Por eso lo iniciamos desde la primera pulsación, y sólo una vez.
let iniciado = false;
export function iniciarAudio(): void {
  if (iniciado) return;
  iniciado = true;
  musica.play()
    .catch(() => { iniciado = false; }); // si el navegador lo bloqueó, reintentamos con la próxima tecla
}

// Sonidos de un solo disparo
export const sonidoDisparo = (): void => reproducir(disparo);
export const sonidoExplosion = (): void => reproducir(explosion);
export const sonidoAlerta = (): void => reproducir(alerta);
export const sonidoZoom = (): void => reproducir(zoom);
export const sonidoLaser = (): void => reproducir(laser);
export const sonidoVictoria = (): void => reproducir(victoria);

// Sonidos continuos: cada frame nos dicen si deben estar encendidos o apagados
export function sonidoRodaje(activo: boolean): void {
  if (activo && rodaje.paused) void rodaje.play().catch(() => {});
  else if (!activo && !rodaje.paused) rodaje.pause();
}

export function sonidoChoque(activo: boolean): void {
  if (activo && (choque.paused || choque.ended)) reproducir(choque);
  else if (!activo && !choque.paused) { choque.pause(); choque.currentTime = 0; }
}

// Para solo disfrutar de la musica de victoria 
export function detenerMusica(): void {
  musica.pause();
  musica.currentTime = 0;
}