import musicaUrl from './sonidos/musica.mp3';
import goteoUrl from './sonidos/goteo.mp3';
import rodajeUrl from './sonidos/rodaje.mp3';
import disparoUrl from './sonidos/disparo.mp3';
import choqueUrl from './sonidos/choque.mp3';
import explosionUrl from './sonidos/explosion.mp3';
import alertaUrl from './sonidos/alerta.mp3';
import zoomUrl from './sonidos/zoom.mp3';
import laserUrl from './sonidos/laser.mp3';

const INTERVALO_GOTEO_MS = 30_000;

function crear(url: string, volumen: number, loop = false): HTMLAudioElement {
  const a = new Audio(url);
  a.volume = volumen; // 0 a 1
  a.loop = loop;
  a.preload = 'auto';
  return a;
}

// Volúmenes: ajústalos a tu gusto
const musica = crear(musicaUrl, 0.35, true);
const goteo = crear(goteoUrl, 0.5);
const rodaje = crear(rodajeUrl, 0.1, true);
const disparo = crear(disparoUrl, 0.8);
const choque = crear(choqueUrl, 0.6);
const explosion = crear(explosionUrl, 0.9);
const alerta = crear(alertaUrl, 0.7);
const zoom = crear(zoomUrl, 0.5);
const laser = crear(laserUrl, 0.5);

// Reproduce desde el inicio. El catch evita errores si el navegador aún bloquea el audio.
function reproducir(a: HTMLAudioElement): void {
  a.currentTime = 0;
  void a.play().catch(() => {});
}

// Los navegadores bloquean el audio hasta que el usuario toca una tecla o hace clic.
// Por eso se llama desde el primer keydown. Solo actúa una vez.
let iniciado = false;
export function iniciarAudio(): void {
  if (iniciado) return;
  iniciado = true;
  musica.play()
    .then(() => setInterval(() => reproducir(goteo), INTERVALO_GOTEO_MS))
    .catch(() => { iniciado = false; }); // si el navegador lo bloqueó, reintenta con la próxima tecla
}

export function sonidoDisparo(): void { reproducir(disparo); }
export function sonidoExplosion(): void { reproducir(explosion); }
export function sonidoAlerta(): void { reproducir(alerta); }
export function sonidoZoom(): void { reproducir(zoom); }
export function sonidoLaser(): void { reproducir(laser); }

// Sonidos continuos: se encienden y apagan según un booleano que se envía cada frame
export function sonidoRodaje(activo: boolean): void {
  if (activo && rodaje.paused) void rodaje.play().catch(() => {});
  else if (!activo && !rodaje.paused) rodaje.pause();
}

export function sonidoChoque(activo: boolean): void {
  if (activo && (choque.paused || choque.ended)) reproducir(choque);
  else if (!activo && !choque.paused) { choque.pause(); choque.currentTime = 0; }
}