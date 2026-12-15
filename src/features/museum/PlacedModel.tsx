import { useGLTF } from "@react-three/drei";
import { useCallback, useMemo } from "react";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { displayRotation, fit, rotatedBounds } from "./fit";
import { upright, type Pose } from "./store";
import { SoftShadow } from "./surface";

export function useFittedModel(url: string, pose: Pose, unit = 1) {
  const {scene} = useGLTF(url);
  const instance = useMemo(() => clone(scene), [scene]);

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

export default function PlacedModel({url, pose = upright, unit = 1}: {url: string; pose?: Pose; unit?: number}) {
  const model = useFittedModel(url, pose, unit);
  return <FittedModel model={model} pose={pose}/>;
}
