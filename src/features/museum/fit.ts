import { Box3, Group, MathUtils, Vector3 } from "three";
import type { Pose } from "./store";

// The 1.64-unit gap between boards accommodates 130% of 1.25.
export function fit(model: Group, pose: Pose, unit: number) {
    // Measure in slot coordinates, independent of camera and shelf position.
    model.position.set(0,0,0);
    model.scale.setScalar(1);
    model.rotation.set(MathUtils.degToRad(pose.tilt),MathUtils.degToRad(pose.yaw),0,"XYZ");
    const parent=model.parent!;
    const bounds=new Box3();
    // The neutral wrapper supplies an identity parent while bounds are computed.
    parent.matrixWorld.identity();
    bounds.setFromObject(model,true);
    const extent=bounds.getSize(new Vector3());
    const center=bounds.getCenter(new Vector3());
    const scale=unit*1.25*pose.size/100/Math.max(extent.x,extent.y,extent.z,1e-8);
    model.scale.setScalar(scale);
    model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
    parent.updateWorldMatrix(true,true);
}
