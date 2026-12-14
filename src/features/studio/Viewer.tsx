import PlacedModel from "../museum/PlacedModel";
import type { Pose } from "../museum/store";
import { Canvas } from "@react-three/fiber";
import { Center, ContactShadows, Environment, Lightformer, OrbitControls, Resize } from "@react-three/drei";
import { Suspense } from "react";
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

export default function Viewer({url,pose,locked=false}:{url:string;pose?:Pose;locked?:boolean}) {
  return <Canvas key={locked?"display":"orbit"} camera={{position:[0,.7,pose?5.6:4.9],fov:36}} dpr={[1,2]} fallback={<p>Enable WebGL to preview models.</p>}>
    <ambientLight intensity={.75}/>
    <directionalLight position={[4,6,5]} intensity={2}/>
    <Environment resolution={128}>
      <Lightformer position={[-4,3,3]} scale={[3,8,1]} intensity={5} target={[0,0,0]}/>
      <Lightformer position={[3,3,-3]} intensity={6} scale={5} target={[0,0,0]}/>
    </Environment>
    <Suspense fallback={null}>
      <group position={[0,-1,0]}>
        {url ? <PlacedModel url={url} pose={pose} unit={1.44}/> : <Center top><Resize scale={2}><Vase/></Resize></Center>}
        <ContactShadows position={[0,-.01,0]} scale={6} opacity={.45} blur={2} far={3}/>
      </group>
    </Suspense>
    {!locked && <OrbitControls enablePan={false} minDistance={2} maxDistance={10}/>}
  </Canvas>;
}
