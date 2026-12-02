// Una malla es la geometría ya copiada a la GPU: un VAO más la cantidad de índices a dibujar.
import { ATTRIB } from '../vendor/ff/ff';
import { NORMAL_OFFSET_BYTES, STRIDE_BYTES, UV_OFFSET_BYTES } from '../constantes/figuras';

export interface Malla {
  vao: WebGLVertexArrayObject;
  n: number;
}

function crearBufferVertices(gl: WebGL2RenderingContext, datos: Float32Array): WebGLBuffer {
  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW); // no cambian: la GPU puede optimizarlos
  return buffer;
}

function crearBufferIndices(gl: WebGL2RenderingContext, datos: Uint16Array): WebGLBuffer {
  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, datos, gl.STATIC_DRAW);
  return buffer;
}

/**
 * Le explicamos a la GPU cómo leer el buffer de vértices, usando los "slots" de atributos de FF:
 * posición, normal y coordenada de textura. No hay atributo de color: el color sale del material
 * (con luz) o de ff.setColor (sin luz).
 */
function crearVAO(gl: WebGL2RenderingContext, vertices: WebGLBuffer, indices: WebGLBuffer): WebGLVertexArrayObject {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.enableVertexAttribArray(ATTRIB.POSITION);
  gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
  gl.enableVertexAttribArray(ATTRIB.NORMAL);
  gl.vertexAttribPointer(ATTRIB.NORMAL, 3, gl.FLOAT, false, STRIDE_BYTES, NORMAL_OFFSET_BYTES);
  gl.enableVertexAttribArray(ATTRIB.UV);
  gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, STRIDE_BYTES, UV_OFFSET_BYTES);
  // El VAO recuerda el buffer de índices que está enlazado mientras él está activo
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bindVertexArray(null);
  return vao;
}

export function crearMalla(gl: WebGL2RenderingContext, vertices: Float32Array, indices: Uint16Array): Malla {
  const vao = crearVAO(gl, crearBufferVertices(gl, vertices), crearBufferIndices(gl, indices));
  return { vao, n: indices.length };
}
