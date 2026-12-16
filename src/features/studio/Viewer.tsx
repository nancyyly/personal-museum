import PlacedModel from "../museum/PlacedModel";
import type { Pose } from "../museum/store";
import { SoftShadow } from "../museum/surface";
import { Canvas, useThree } from "@react-three/fiber";
import { Center, Environment, Lightformer, OrbitControls, Resize } from "@react-three/drei";
import { Suspense, useLayoutEffect } from "react";
import { Vector2 } from "three";

const profile = [[0,0],[.48,0],[.49,.07],[.46,.1],[.6,.26],[.76,.55],[.81,.84],[.8,1.04],[.72,1.25],[.52,1.46],[.36,1.55],[.31,1.68],[.31,1.96],[.36,2],[.36,2.06],[.29,2.06],[.26,2],[.26,1.67],[0,1.4]].map(([x,y])=>new Vector2(x,y));

function Vase() {
  return <group rotation={[0,-.45,0]}>
    <mesh>
      <latheGeometry args={[profile,96]} />
      <meshStandardMaterial color="#254aa0" roughness={.22}/>
    </mesh>
    {[-1,1].map(side => <mesh key={side} position={[side*.61,1.33,0]} scale={[.8,1.25,1]}>
      <torusGeometry args={[.37,.07,24,64]} />
      <meshStandardMaterial color="#254aa0" roughness={.22}/>
    </mesh>)}
    {[.72,.8,.88,.96,1.04].map((y,i)=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}>
      <torusGeometry args={[[.787,.802,.809,.805,.8][i],.017,12,96]}/>
      <meshStandardMaterial color="#ffe9bc"/>
    </mesh>)}
  </group>;
}

type Capture = (canvas: HTMLCanvasElement) => void;

function ViewerCapture({register}: {register: (capture: Capture | null) => void}) {
  const get = useThree(state => state.get);
  useLayoutEffect(() => {
    register(canvas => {
      const {gl, scene, camera} = get();
      const source = gl.domElement;
      const context = canvas.getContext("2d");
      if (!context || !source.width || !source.height) return;
      canvas.width = source.width;
      canvas.height = source.height;
      gl.render(scene, camera);
      context.drawImage(source, 0, 0);
    });
    return () => register(null);
  }, [get, register]);
  return null;
}

function FolioFraming() {
  const get = useThree(state => state.get);
  const {width, height} = useThree(state => state.size);
  useLayoutEffect(() => {
    const {camera, invalidate} = get();
    camera.zoom = Math.min(1, width / Math.max(1, height) / .92);
    camera.updateProjectionMatrix();
    invalidate();
  }, [get, width, height]);
  return null;
}

export default function Viewer({url, pose, locked = false, presentation = "studio", registerCapture, onInteractionEnd}: {
  url: string; pose?: Pose; locked?: boolean; presentation?: "studio" | "folio";
  registerCapture?: (capture: Capture | null) => void;
  onInteractionEnd?: () => void;
}) {
  const folio = presentation === "folio";
  const elevation = folio ? .87 : .7;
  const distance = folio ? 4.7 : pose ? 5.6 : 4.9;
  const targetHeight = folio ? -.05 : -.12;
  const polar = Math.atan2(distance, elevation - targetHeight);
  const displayPose = folio && pose && pose.size > 141 ? {...pose, size: 141} : pose;
  return <Canvas key={locked?"display":"orbit"} camera={{position:[0,elevation,distance],fov:36}} frameloop="demand" dpr={[1,1.5]} fallback={<p>Enable WebGL to preview models.</p>}>
    <ambientLight intensity={.75}/>
    <directionalLight position={[4,6,5]} intensity={2}/>
    {folio && <>
      <FolioFraming/>
      <directionalLight position={[-.5,1,6]} intensity={.43}/>
    </>}
    <Environment resolution={128} frames={1}>
      <Lightformer position={[-4,3,3]} scale={[3,8,1]} intensity={5} target={[0,0,0]}/>
      <Lightformer position={[3,3,-3]} intensity={6} scale={5} target={[0,0,0]}/>
      {folio && <Lightformer position={[.5,1.9,5]} intensity={4.8} scale={[5,5,1]} target={[0,0,0]}/>}
    </Environment>
    <Suspense fallback={null}>
      <group position={[0,folio ? targetHeight : -1,0]}>
        {url ? <><PlacedModel url={url} pose={displayPose} unit={1.44} centered={folio}/>{registerCapture && <ViewerCapture register={registerCapture}/>}</> : <><Center top><Resize scale={2}><Vase/></Resize></Center><SoftShadow width={2.3} depth={2} opacity={.3}/></>}
      </group>
    </Suspense>
    {!locked && <OrbitControls enablePan={false} minDistance={2} maxDistance={10} target={[0,targetHeight,0]} enableZoom={!folio} onEnd={onInteractionEnd}
      minPolarAngle={folio ? polar : 0} maxPolarAngle={folio ? polar : Math.PI}/>}
  </Canvas>;
}
