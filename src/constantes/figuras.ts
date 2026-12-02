import { limitar } from './elementosEscena';

/**
 * Esfera generada por latitudes (de polo a polo) y longitudes (alrededor del eje Y).
 * Cada vértice lleva su posición, su normal y su coordenada de textura.
 */
export function crearEsfera(radio: number, latitudes: number, longitudes: number) {
  // Con menos de 3 divisiones no hay volumen; con más de 64 los índices podrían no caber en un Uint16.
  latitudes = limitar(latitudes, 3, 64);
  longitudes = limitar(longitudes, 3, 64);

  const vertices: number[] = [];
  const indices: number[] = [];

  for (let lat = 0; lat <= latitudes; lat++) {
    const theta = (lat * Math.PI) / latitudes; // 0 en el polo norte, PI en el sur
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);

    for (let lon = 0; lon <= longitudes; lon++) {
      const phi = (lon * 2 * Math.PI) / longitudes; // giro completo alrededor del eje

      // En una esfera centrada en el origen, la dirección de la posición es justamente la normal
      const nx = Math.cos(phi) * sinTheta;
      const ny = cosTheta;
      const nz = Math.sin(phi) * sinTheta;

      // s recorre la longitud (0 a 1); t va de 1 en el polo norte a 0 en el sur
      vertices.push(radio * nx, radio * ny, radio * nz, nx, ny, nz, lon / longitudes, 1 - lat / latitudes);
    }
  }

  // Cada "casilla" entre dos latitudes y dos longitudes se parte en dos triángulos antihorarios
  for (let lat = 0; lat < latitudes; lat++) {
    for (let lon = 0; lon < longitudes; lon++) {
      const primero = lat * (longitudes + 1) + lon;
      const segundo = primero + longitudes + 1;
      indices.push(primero, primero + 1, segundo);
      indices.push(segundo, primero + 1, segundo + 1);
    }
  }

  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

// Formato de un vértice en el buffer: x, y, z, nx, ny, nz, s, t (8 floats, entrelazados).---------------------------------------------
// Es lo que le decimos a WebGL en cada VAO para que sepa dónde empieza cada atributo.
export const FLOATS_POR_VERTICE = 8;
export const STRIDE_BYTES = FLOATS_POR_VERTICE * 4; // 4 bytes por float (Float32)
export const NORMAL_OFFSET_BYTES = 3 * 4;           // la normal empieza después de x, y, z
export const UV_OFFSET_BYTES = 6 * 4;               // la coordenada de textura, después de la normal

/**
 * Agrega una tapa circular (un abanico de triángulos alrededor de un vértice central).
 * ny = +1 es la tapa de arriba, ny = -1 la de abajo: la normal apunta hacia afuera del cilindro.
 * La textura se mapea como un disco inscrito en el cuadrado de textura.
 */
function agregarTapa(vertices: number[], indices: number[], radio: number, y: number, ny: 1 | -1, segmentos: number): void {
  const centro = vertices.length / FLOATS_POR_VERTICE;
  vertices.push(0, y, 0, 0, ny, 0, 0.5, 0.5);

  for (let i = 0; i <= segmentos; i++) {
    const phi = (i * 2 * Math.PI) / segmentos;
    vertices.push(radio * Math.cos(phi), y, radio * Math.sin(phi), 0, ny, 0,
      0.5 + 0.5 * Math.cos(phi), 0.5 + 0.5 * Math.sin(phi));
  }

  // El orden de los vértices cambia según la tapa para que siempre sea antihorario vista desde afuera
  for (let i = 0; i < segmentos; i++) {
    if (ny > 0) indices.push(centro, centro + i + 2, centro + i + 1);
    else indices.push(centro, centro + i + 1, centro + i + 2);
  }
}

/** Cilindro con su eje en Y: la base está en y = 0 y la punta en y = altura. */
export function crearCilindro(radio: number, altura: number, segmentos: number = 16) {
  segmentos = limitar(segmentos, 3, 64);

  const vertices: number[] = [];
  const indices: number[] = [];

  // Cuerpo lateral: la normal es horizontal y apunta hacia afuera. s recorre el perímetro y t va de la base a la punta.
  for (let i = 0; i <= segmentos; i++) {
    const phi = (i * 2 * Math.PI) / segmentos;
    const nx = Math.cos(phi);
    const nz = Math.sin(phi);
    const s = i / segmentos;
    vertices.push(radio * nx, 0, radio * nz, nx, 0, nz, s, 0);      // vértice de la base
    vertices.push(radio * nx, altura, radio * nz, nx, 0, nz, s, 1); // vértice de la punta
  }

  for (let i = 0; i < segmentos; i++) {
    const base1 = i * 2;
    const tope1 = i * 2 + 1;
    const base2 = (i + 1) * 2;
    const tope2 = (i + 1) * 2 + 1;
    indices.push(base1, tope1, base2);
    indices.push(tope1, tope2, base2);
  }

  agregarTapa(vertices, indices, radio, altura, 1, segmentos);
  agregarTapa(vertices, indices, radio, 0, -1, segmentos);

  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}
