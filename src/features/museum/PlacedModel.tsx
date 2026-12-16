import { useGLTF } from "@react-three/drei";
import { useCallback, useEffect, useMemo } from "react";
import { Mesh, MeshStandardMaterial } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { displayRotation, fit, rotatedBounds } from "./fit";
import { upright, type Pose } from "./store";
import { SoftShadow } from "./surface";

export function useFittedModel(url: string, pose: Pose, unit = 1) {
  const {scene} = useGLTF(url);
  const tint = pose.tint;
  const {instance, materials} = useMemo(() => {
    const instance = clone(scene);
    const materials = new Map<MeshStandardMaterial, MeshStandardMaterial>();
    if (tint && /^#[0-9a-f]{6}$/i.test(tint)) {
      function tinted(material: unknown) {
        if (!(material instanceof MeshStandardMaterial)) return material;
        const existing = materials.get(material);
        if (existing) return existing;
        const copy = material.clone();
        copy.color.multiply(copy.color.clone().set(tint ?? "#ffffff"));
        materials.set(material, copy);
        return copy;
      }
      instance.traverse(node => {
        if (!(node instanceof Mesh)) return;
        node.material = Array.isArray(node.material) ? node.material.map(tinted) : tinted(node.material);
      });
    }
    return {instance, materials};
  }, [scene, tint]);
  useEffect(() => () => { for (const material of materials.values()) material.dispose(); }, [materials]);

  const {yaw, tilt, size} = pose;
  const bounds = useMemo(() => rotatedBounds(scene, yaw, tilt), [scene, yaw, tilt]);
  const measure = useCallback((next:Pose)=>fit(
    next.yaw===yaw && next.tilt===tilt ? bounds : rotatedBounds(scene,next.yaw,next.tilt),next.size,unit
  ),[bounds,scene,unit,yaw,tilt]);
  const fitted = useMemo(() => fit(bounds, size, unit), [bounds, size, unit]);

  return {instance, measure, fitted};
}

export function FittedModel({model, pose}: {model: ReturnType<typeof useFittedModel>; pose: Pose}) {
  const {scale, extent, position} = model.fitted;
  return <>
    <group position={position} rotation={displayRotation(pose.yaw, pose.tilt)} scale={scale}>
      <primitive object={model.instance}/>
    </group>
    <SoftShadow width={Math.max(.12, extent.x * .99)} depth={Math.max(.1, extent.z * .96)} opacity={.44}/>
  </>;
}

export default function PlacedModel({url, pose = upright, unit = 1, centered = false}: {
  url: string; pose?: Pose; unit?: number; centered?: boolean;
}) {
  const model = useFittedModel(url, pose, unit);
  return <group position-y={centered ? -model.fitted.extent.y / 2 : 0}>
    <FittedModel model={model} pose={pose}/>
  </group>;
}
