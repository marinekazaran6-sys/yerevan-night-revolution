import * as T from 'three';
import type { CarState } from '../shared/types';
export class ChaseCamera {
    cockpit = false;
    private target = new T.Vector3();
    constructor(private camera: T.PerspectiveCamera) { }
    update(s: CarState, dt: number) { const p = new T.Vector3(s.position.x, s.position.y, s.position.z), q = new T.Quaternion(s.rotation.x, s.rotation.y, s.rotation.z, s.rotation.w); const forward=new T.Vector3(0,0,1).applyQuaternion(q);const level=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(forward.x,forward.z)); const offset = new T.Vector3(0, this.cockpit ? .65 : 3.8, this.cockpit ? .25 : -8.7 - s.speed * .009).applyQuaternion(this.cockpit?q:level); const eye = p.clone().add(offset); const look = p.clone().add(new T.Vector3(0, this.cockpit ? .6 : 1.1, 12).applyQuaternion(this.cockpit?q:level)); const k = 1 - Math.exp(-dt * (this.cockpit ? 22 : 7)); this.camera.position.lerp(eye, k); this.target.lerp(look, k); this.camera.lookAt(this.target); this.camera.fov += ((this.cockpit ? 76 : 62) + s.speed * .035 - this.camera.fov) * k; this.camera.updateProjectionMatrix(); }
}
