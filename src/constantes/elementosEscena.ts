import type { Arbusto, Obstaculo } from '../tipos';

/** Limita un valor al rango [min, max]. */
export function limitar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}

// Dimensiones del suelo y elementos del escenario.----------------------------------------------------------------------------

/** Mitad del lado del suelo: va de -SUELO_MITAD a SUELO_MITAD en X y en Z. */
export const SUELO_MITAD = 5;

/** Altura de la cara superior del suelo. Todo lo que está "sobre el suelo" se apoya en esta Y. */
export const SUELO_Y = 0.5;

/** Distancia del tanque al borde del suelo en su esquina de arranque. */
export const MARGEN_INICIO = 1;

/** Arista del cubo del cielo. Va centrado en el ojo, así que sólo importa que sea mayor que el plano cercano. */
export const TAMANO_SKYBOX = 40;

/** La imagen del arbusto mide 53 x 42 píxeles. Escalamos el quad por esta proporción para no deformarla. */
export const ARBUSTO_ASPECTO = 53 / 42;

/** Mechones de grama (arbustos diminutos) que repartimos sobre el suelo. */
export const CANTIDAD_GRAMA = 20;
export const ALTO_GRAMA = 0.05;

/** Fuego de la victoria */
export const FUEGO_ASPECTO = 1;       // ancho / alto de tu fire.png (ajústalo)
export const ALTO_FUEGO = 0.10;
export const MAX_FUEGOS = 18;        // llamas máximas a la vez
export const SEPARACION_FUEGO = 0.3;  // distancia entre llamas de la estela
export const FUEGO_DISTANCIA = 0.1;   // del centro del tanque a la primera fila
export const FUEGO_LATERAL = 0.1;    // separación entre llamas de una misma fila
export const FUEGO_FILA = 0.1;        // separación entre una fila y la siguiente
export const ESPERA_FUEGO = 5;        // segundos entre la victoria y la primera llama

/** Distancia máxima a la que el tanque "avista" un blanco (si ningún muro se interpone). */
export const DISTANCIA_AVISTAMIENTO = 3;

/**
 * Cajas y muros del nivel cargado. Empieza vacío y estado.ts lo llena a partir del nivel.
 * Lo leen la colisión del tanque, la colisión de la bala, la línea de vista y el dibujo.
 */
export const OBSTACULOS: Obstaculo[] = [];

export const ARBUSTOS: Arbusto[] = [];

// Dimensiones y velocidades del tanque. Su marco local tiene el origen sobre el suelo--------------------------------------------------
// y su frente apunta hacia -Z: la derecha es +X y la izquierda es -X.

// --- Posición inicial y límites ---
export const TANQUE_INICIO_X = -(SUELO_MITAD - MARGEN_INICIO); // esquina inferior izquierda
export const TANQUE_INICIO_Z = SUELO_MITAD - MARGEN_INICIO;

/** 45 grados a la derecha. rotateY negativo es horario visto desde arriba: el frente queda hacia (+X, -Z). */
export const TANQUE_RUMBO_INICIO = -Math.PI / 4;

/** Radio del círculo con el que el tanque colisiona contra cajas y muros (visto desde arriba). */
export const TANQUE_RADIO = 0.2;

/** El tanque no se acerca más de 0.2 al borde del suelo, ni en X ni en Z. */
export const TANQUE_LIMITE = SUELO_MITAD - 0.2;

// --- Velocidades ---
export const VEL_TANQUE = 3.0;      // unidades por segundo
export const VEL_GIRO = 1.8;        // rad/s al girar la base (A/D)
export const VEL_TORRETA = 1.5;     // rad/s al girar la torreta (flechas izquierda/derecha)
export const VEL_ELEVACION = 60;    // grados/s al subir o bajar el cañón (flechas arriba/abajo)

// --- Elevación del cañón, en grados ---
export const ELEVACION_INICIAL = 45;
export const ELEVACION_MIN = 5;
export const ELEVACION_MAX = 90;

// --- Piezas ---
export const CHASIS_TAMANO: readonly [number, number, number] = [0.18, 0.06, 0.34];
export const CHASIS_Y = 0.075;
export const TORRETA_Y = 0.11;      // centro de la esfera de la torreta sobre el suelo
export const CANON_Y = 0.025;       // pivote del tubo respecto de la esfera
export const CANON_RADIO = 0.02;
export const CANON_ALTURA = 0.15;

export const RUEDA_RADIO = 0.04;
export const RUEDA_ANCHO = 0.04;
export const RUEDA_VIA = 0.11;      // distancia del centro del tanque al centro de cada set de ruedas
export const RUEDAS_Z: readonly number[] = [-0.11, 0, 0.11]; // 3 ruedas por lado

// La bala, los blancos y la física del disparo.----------------------------------------------------------------------------------------

/** Radio de la esfera base: la usan la torreta, los blancos y la bala. */
export const RADIO_ESFERA = 0.06;

/** La bala es la esfera base reducida a esta escala. */
export const ESCALA_BALA = 0.4;
export const RADIO_BALA = RADIO_ESFERA * ESCALA_BALA;
export const RADIO_TARGET = RADIO_ESFERA;

/** Aceleración de la gravedad en las unidades del mundo (no es la real: la elegimos para que el tiro se vea bien). */
export const GRAVEDAD = 4.5;

/** Velocidad inicial de cada nivel de potencia: suave, medio y fuerte. */
export const POTENCIAS = [1.8, 2.3, 2.75];

/** Distancia desde el pivote hasta el centro de la bala en reposo, a lo largo del tubo (un poco más allá de la punta). */
export const BALA_DISTANCIA_CANON = CANON_ALTURA + 0.015;
