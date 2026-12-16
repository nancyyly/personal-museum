import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Html, Lightformer, RoundedBox } from "@react-three/drei";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Group, Mesh } from "three";
import { FittedModel, useFittedModel } from "./PlacedModel";
import { ShelfInteraction, type ShelfInteractionProps, type ShelfPiece } from "./ShelfInteraction";
import { boards, boardThickness as thickness, cabinetHalfWidth as halfWidth, positionOf, surfaceOf } from "./shelfPlacement";
import { SoftShadow, useWood } from "./surface";
import { upright, type Placement } from "./store";

const floor = -3.12;

function Cabinet({reveal}: {reveal: (visible: boolean) => void}) {
  const {wood, vertical} = useWood();
  const get = useThree(state => state.get);
  useEffect(() => {
    const {gl} = get();
    gl.shadowMap.needsUpdate = true;
    reveal(true);
  }, [get, reveal]);
  return <>
    <hemisphereLight color="#fff5ed" groundColor="#b99b79" intensity={1.9}/>
    <directionalLight position={[-4.2, 7, 8]} color="#fff0d8" intensity={2.75} castShadow
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-5.7} shadow-camera-right={5.7}
      shadow-camera-top={5} shadow-camera-bottom={-5} shadow-radius={3} shadow-bias={-.00035} shadow-normalBias={.013}/>
    <directionalLight position={[3.8, 2.2, 6]} color="#fff7ed" intensity={.56}/>
    <Environment resolution={64} frames={1} environmentIntensity={.67}>
      <Lightformer position={[-3, 2.6, 5]} target={[0, 0, 0]} color="#fff0dd" intensity={2.5} scale={[6, 5, 1]}/>
      <Lightformer position={[3.5, .4, 3]} target={[0, 0, 0]} color="#fff8eb" intensity={1.7} scale={[3, 4, 1]}/>
    </Environment>
    <SoftShadow x={-.42} y={floor} z={-.16} width={12.15} depth={5.85} opacity={.27}/>
    <SoftShadow y={floor + .006} z={-.1} width={9.85} depth={2.24} opacity={.37}/>
    <RoundedBox args={[8.4, 5.5, .105]} position={[0, 0, -.86]} radius={.027} smoothness={2} receiveShadow>
      <meshStandardMaterial map={vertical} color="#bea184" roughness={.94} envMapIntensity={.42}/>
    </RoundedBox>
    {[-halfWidth, halfWidth].map(x => <RoundedBox key={x} args={[.2, 5.56, 1.84]} position={[x, 0, 0]}
      radius={.03} smoothness={2} castShadow receiveShadow>
      <meshStandardMaterial map={vertical} color="#c4a584" roughness={.79} envMapIntensity={.42}/>
    </RoundedBox>)}
    {boards.map(y => <RoundedBox key={y} args={[8.48, thickness, 1.84]} position={[0, y, 0]}
      radius={.014} smoothness={2} castShadow receiveShadow>
      <meshStandardMaterial map={wood} color={y === 2.7 ? "#dac2a5" : "#ceb393"} roughness={.79} envMapIntensity={.42}/>
    </RoundedBox>)}
    <RoundedBox args={[8.08, .21, 1.65]} position={[0, -2.85, -.03]}
      radius={.025} smoothness={2} castShadow receiveShadow>
      <meshStandardMaterial map={wood} color="#917357" roughness={.82} envMapIntensity={.42}/>
    </RoundedBox>
    {[-3.78, 3.78].flatMap(x => [-.61, .6].map(z => <RoundedBox key={`${x}/${z}`}
      args={[.29, .23, .29]} position={[x, -3.005, z]} radius={.024} smoothness={2} receiveShadow>
      <meshStandardMaterial map={vertical} color="#977352" roughness={.82} envMapIntensity={.42}/>
    </RoundedBox>))}
    {[-3.78, 3.78].flatMap(x => [-.61, .6].map(z => <SoftShadow key={`contact/${x}/${z}`} x={x}
      y={floor + .009} z={z} width={.7} depth={.55} opacity={.55}/>))}
  </>;
}

function Piece({placement, url, registry}: {
  placement: Placement; url: string; registry: Map<string, ShelfPiece>;
}) {
  const [live,setLive]=useState<typeof placement.pose>();
  const pose = live ?? placement.pose ?? upright;
  const model = useFittedModel(url, pose);
  const root = useRef<Group>(null);
  const hit = useRef<Mesh>(null);
  const {extent} = model.fitted;

  useLayoutEffect(() => {
    if (!root.current || !hit.current) return;
    registry.set(placement.objectId, {placement, root: root.current, hit: hit.current, extent, measure: model.measure, setLive});
    return () => {registry.delete(placement.objectId);};
  }, [placement, extent, model.measure, registry]);

  return <group ref={root}>
    <FittedModel model={model} pose={pose}/>
    <mesh ref={hit} position-y={extent.y / 2} userData={{objectId: placement.objectId}}>
      <boxGeometry args={[Math.max(.075, extent.x), Math.max(.075, extent.y), Math.max(.075, extent.z)]}/>
      <meshBasicMaterial visible={false}/>
    </mesh>
  </group>;
}

export default function Shelf({urls, names, source, ...interaction}: ShelfInteractionProps & {
  source: number | null;
  urls: Record<string, string>;
  names: Record<string, string>;
}) {
  const [registry] = useState(() => new Map<string, ShelfPiece>());
  const [revealed, setRevealed] = useState(false);
  return <Canvas shadows="percentage" frameloop="demand" dpr={[1, 1.25]}
    className="shelf-canvas" data-revealed={revealed} fallback={<p className="shelf-fallback">Enable WebGL to view the shelf.</p>}
    camera={{position: [2.34, 1.35, 13.6], fov: 30}}
    onCreated={({gl}) => {
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = true;
    }}>
    <Suspense fallback={null}>
      <Cabinet reveal={setRevealed}/>
      {interaction.placements.map(placement => urls[placement.objectId] && (
        <Piece key={placement.objectId} placement={placement} url={urls[placement.objectId]} registry={registry}/>
      ))}
      <ShelfInteraction {...interaction} registry={registry}/>
    </Suspense>
    {interaction.arranging && Array.from({length: 12}, (_, slot) => {
      const current = interaction.placements.find(p => p.slot === slot);
      const {x} = positionOf({slot});
      const title = current && names[current.objectId];
      return <Html center key={slot} position={[x, surfaceOf(slot) + .08, .96]}>
        <button aria-label={`Slot ${slot + 1} · ${title || "Empty"}`} disabled={!current && source === null}
          aria-pressed={source === slot} onClick={() => interaction.onSlot(slot)}
          className="min-w-8 rounded-full border border-white bg-[#fffdf7] px-2 py-1 text-sm shadow disabled:opacity-50 aria-pressed:bg-[#25392f] aria-pressed:text-white">
          {source === slot ? "✓" : !current && source !== null ? "+" : slot + 1}
        </button>
      </Html>;
    })}
  </Canvas>;
}
