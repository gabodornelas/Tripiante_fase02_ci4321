// El "dibujante" agrupa los pasos que repetimos en cada objeto: elegir material y textura,
// enviar las matrices a FF y lanzar el dibujo de la malla.
import { mat3 } from 'gl-matrix';
import type { mat4 } from 'gl-matrix';
import { TEXTURE_2D } from '../vendor/ff/ff';
import type { Color } from '../vendor/ff/ff';
import { COLOR_NEGRO } from '../constantes/visuales';
import type { FF } from './pipeline';
import type { Malla } from './mallas';

export interface OpcionesLuz {
  /** Textura que se multiplica con el tinte. Sin textura, el color es sólo el tinte. */
  textura?: WebGLTexture | null;
  /** Cuántas veces se repite la textura en s y en t. */
  rep?: readonly [number, number];
  /** Color que el objeto emite por sí mismo, sin depender de la luz. */
  emisivo?: Color;
}

export function crearDibujante(gl: WebGL2RenderingContext, ff: FF) {
  const normalMatrix = mat3.create();
  const texMatrix = mat3.create();

  // Enlaza la textura (o apaga el texturizado) y fija cuántas veces se repite con la matriz de textura
  function usarTextura(textura: WebGLTexture | null, rep: readonly [number, number],
                      desp: readonly [number, number] = [0, 0]): void {
    if (textura) {
      gl.bindTexture(gl.TEXTURE_2D, textura);
      ff.enable(TEXTURE_2D);
    } else {
      ff.disable(TEXTURE_2D);
    }
    // Escala (rep) y traslación (desp): la traslación va en los elementos 6 y 7 de la mat3
    mat3.fromScaling(texMatrix, rep);
    texMatrix[6] = desp[0];
    texMatrix[7] = desp[1];
    ff.setTextureMatrix(texMatrix);
  }


  function dibujarMalla(malla: Malla): void {
    gl.bindVertexArray(malla.vao);
    ff.drawElements(gl.TRIANGLES, malla.n, gl.UNSIGNED_SHORT, 0);
  }

  /** Con iluminación: el color sale del material (tinte) multiplicado por la luz y por la textura. */
  function iluminado(malla: Malla, mundo: mat4, tinte: Color, opciones: OpcionesLuz = {}): void {
    const { textura = null, rep = [1, 1], emisivo = COLOR_NEGRO } = opciones;
    ff.setMaterial({ ambient: tinte, diffuse: tinte, emissive: emisivo });
    usarTextura(textura, rep);
    ff.setModelMatrix(mundo);
    // Las normales no se transforman con la matriz de modelo sino con su inversa traspuesta.
    // FF no la calcula sola cuando cambiamos el modelo, así que se la damos nosotros.
    ff.setNormalMatrix(mat3.normalFromMat4(normalMatrix, mundo));
    dibujarMalla(malla);
  }

  /** Sin iluminación (cielo e interfaz): el color es ff.setColor multiplicado por la textura. */
  function sinLuz(malla: Malla, mundo: mat4, tinte: Color, textura: WebGLTexture,
                  rep: readonly [number, number] = [1, 1], desp: readonly [number, number] = [0, 0]): void {
    ff.setColor(tinte);
    usarTextura(textura, rep, desp);
    ff.setModelMatrix(mundo);
    dibujarMalla(malla);
  }

  return { gl, ff, iluminado, sinLuz };
}

export type Dibujante = ReturnType<typeof crearDibujante>;
