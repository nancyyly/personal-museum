import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

export function SoftShadow({width, depth, opacity, x = 0, y = .003, z = 0}: {
  width: number; depth: number; opacity: number; x?: number; y?: number; z?: number;
}) {
  // Radial alpha is evaluated in UV space, so the footprint follows the fitted
  // object's width and depth without a second render of its geometry.
  return <mesh rotation-x={-Math.PI / 2} position={[x, y, z]}>
    <planeGeometry args={[width, depth]}/>
    <shaderMaterial transparent depthWrite={false} uniforms={{opacity: { value: opacity }}} vertexShader={`
      varying vec2 point;
      void main() {
        point = (uv - .5) * 2.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `} fragmentShader={`
      varying vec2 point;
      uniform float opacity;
      void main() {
        float radius = length(point);
        gl_FragColor = vec4(.12, .065, .036, opacity * (1. - smoothstep(.01, 1., radius)));
      }
    `}/>
  </mesh>;
}

function grain() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const context = canvas.getContext("2d")!;
  const pixels = context.createImageData(canvas.width, canvas.height);
  let seed = 157;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const fibers = Array.from({length: 320}, () => random() - .5);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const wave = y + 6 * Math.sin(x / 220 + y / 49) + 2.3 * Math.sin(x / 79 - y / 40);
      const line = Math.floor(wave + 20);
      const fine = fibers[line] * (1 - (wave - Math.floor(wave))) + fibers[line + 1] * (wave - Math.floor(wave));
      const growth = Math.sin(wave * .42 + 1.2 * Math.sin(wave * .11));
      const variation = 5 * growth + 19 * fine + 5 * Math.sin(wave / 17) + 7 * (random() - .5);
      const index = (y * canvas.width + x) * 4;
      pixels.data[index] = 155 + variation;
      pixels.data[index + 1] = 120 + variation * .87;
      pixels.data[index + 2] = 94 + variation * .72;
      pixels.data[index + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function useWood() {
  const wood = useMemo(() => grain(), []);
  const vertical = useMemo(() => {
    const texture = wood.clone();
    texture.rotation = Math.PI / 2;
    texture.center.set(.5, .5);
    return texture;
  }, [wood]);
  useEffect(() => () => {
    wood.dispose();
    vertical.dispose();
  }, [wood, vertical]);
  return {wood, vertical};
}
