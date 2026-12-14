import { useGLTF } from "@react-three/drei";
import type { Group } from "three";
import { fit } from "./fit";
import { useLayoutEffect, useRef } from "react";
import { upright, type Pose } from "./store";

export default function PlacedModel({url,pose=upright,unit=1}:{url:string;pose?:Pose;unit?:number}) {
  const {scene}=useGLTF(url);
  const pivot=useRef<Group>(null);
  useLayoutEffect(()=>{
    const model=pivot.current!;
    fit(model,pose,unit);
  },[scene,pose,unit]);
  return <group><group ref={pivot}><primitive object={scene}/></group></group>;
}
