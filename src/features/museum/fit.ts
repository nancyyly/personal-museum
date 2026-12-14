import { Box3, Euler, Group, InstancedMesh, MathUtils, Matrix4, Mesh, Vector3 } from "three";
import type { BufferGeometry, Object3D } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Pose } from "./store";

const gap = 1.64;
const slotWidth = 2.05;
const boardDepth = 1.8;
const usedVertices = new WeakMap<BufferGeometry, Uint32Array>();

function vertexIndices(geometry: BufferGeometry) {
  const cached = usedVertices.get(geometry);
  if (cached) return cached;
  const index = geometry.getIndex();
  const positions = geometry.getAttribute("position");
  const {start, count} = geometry.drawRange;
  const end = Math.min(start + count, index?.count ?? positions.count);
  const used = new Uint8Array(positions.count);
  const vertices: number[] = [];
  for (let offset = start; offset < end; offset++) {
    const vertex = index ? index.getX(offset) : offset;
    if (used[vertex]) continue;
    used[vertex] = 1;
    vertices.push(vertex);
  }
  const indices = Uint32Array.from(vertices);
  usedVertices.set(geometry, indices);
  return indices;
}

export function displayRotation(yaw: number, tilt: number) {
  return new Euler(MathUtils.degToRad(tilt), MathUtils.degToRad(yaw), 0, "XYZ");
}

// Measure the rotated mesh vertices in a detached group. The shelf's world
// transform, the source GLTF scene and any simultaneous viewer stay untouched.
export function rotatedBounds(scene: Object3D, yaw: number, tilt: number) {
  const measurement = new Group();
  measurement.rotation.copy(displayRotation(yaw, tilt));
  measurement.add(clone(scene));
  measurement.updateMatrixWorld(true);
  const bounds = new Box3();
  const world = new Matrix4();
  const instance = new Matrix4();
  const point = new Vector3();
  measurement.traverseVisible(object => {
    if (!(object instanceof Mesh) || !object.geometry.hasAttribute("position")) return;
    const vertices = vertexIndices(object.geometry);
    const instances = object instanceof InstancedMesh ? object.count : 1;
    for (let i = 0; i < instances; i++) {
      world.copy(object.matrixWorld);
      if (object instanceof InstancedMesh) {
        object.getMatrixAt(i, instance);
        world.multiply(instance);
      }
      for (const vertex of vertices) {
        object.getVertexPosition(vertex, point);
        bounds.expandByPoint(point.applyMatrix4(world));
      }
    }
  });
  if (bounds.isEmpty()) bounds.set(new Vector3(), new Vector3());
  return bounds;
}

export function fit(bounds: Box3, size: Pose["size"], unit = 1) {
  const extent = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  // Keep the existing size control and leave clearance at maximum size.
  const scale = unit * Math.min(
    1.25 / Math.max(extent.x, extent.y, extent.z, 1e-8),
    gap / Math.max(extent.y, 1e-8) / 1.3,
    (slotWidth - .08) / Math.max(extent.x, 1e-8) / 1.3,
    (boardDepth - .12) / Math.max(extent.z, 1e-8) / 1.3,
  ) * size / 100;
  return {
    scale,
    extent: extent.multiplyScalar(scale),
    position: new Vector3(-center.x * scale, -bounds.min.y * scale, -center.z * scale),
  };
}
