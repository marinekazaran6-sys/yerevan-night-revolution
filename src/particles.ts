import * as T from 'three';
import type { CarState } from '../shared/types';
type P = {
    p: T.Vector3;
    v: T.Vector3;
    life: number;
    max: number;
    color: T.Color;
};
export class Particles {
    private points: T.Points;
    private list: P[] = [];
    private positions: Float32Array;
    private colors: Float32Array;
    private geometry = new T.BufferGeometry();
    private acc = 0;
    private tracks: T.InstancedMesh;
    private mark = 0;
    private last = new T.Vector3(1e5, 0, 0);
    constructor(scene: T.Scene, private max: number) { this.positions = new Float32Array(max * 3); this.colors = new Float32Array(max * 3); this.geometry.setAttribute('position', new T.BufferAttribute(this.positions, 3)); this.geometry.setAttribute('color', new T.BufferAttribute(this.colors, 3)); this.points = new T.Points(this.geometry, new T.PointsMaterial({ size: .38, vertexColors: true, transparent: true, opacity: .7, depthWrite: false })); this.points.frustumCulled = false; scene.add(this.points); this.tracks = new T.InstancedMesh(new T.PlaneGeometry(.22, .8), new T.MeshBasicMaterial({ color: 0x111217, transparent: true, opacity: .6, depthWrite: false }), 1200); this.tracks.count = 0; this.tracks.frustumCulled = false; scene.add(this.tracks); }
    update(s: CarState, dt: number, wet: boolean) { const pos = new T.Vector3(s.position.x, s.position.y, s.position.z), q = new T.Quaternion(s.rotation.x, s.rotation.y, s.rotation.z, s.rotation.w); const rate = s.drift > .2 ? 45 : s.boosting ? 30 : wet && s.speed > 25 ? 18 : 2; this.acc += dt * rate; while (this.acc >= 1) {
        this.acc--;
        if (this.list.length >= this.max)
            break;
        const off = new T.Vector3(Math.random() > .5 ? .8 : -.8, -.5, -1.6).applyQuaternion(q);
        const max = s.drift > .2 ? 1.2 : .5;
        this.list.push({ p: pos.clone().add(off), v: new T.Vector3((Math.random() - .5) * 2, Math.random() * 2 + .5, (Math.random() - .5) * 2).addScaledVector(new T.Vector3(s.velocity.x, 0, s.velocity.z), -.14), life: max, max, color: new T.Color(s.boosting ? 0x55bfff : wet ? 0x96b6ce : 0x777777) });
    } this.list = this.list.filter(p => p.life > 0); this.list.forEach((p, i) => { p.life -= dt; p.p.addScaledVector(p.v, dt); p.p.toArray(this.positions, i * 3); p.color.clone().multiplyScalar(Math.max(0, p.life / p.max)).toArray(this.colors, i * 3); }); this.geometry.setDrawRange(0, this.list.length); this.geometry.attributes.position.needsUpdate = true; this.geometry.attributes.color.needsUpdate = true; if (s.drift > .2 && pos.distanceTo(this.last) > .55) {
        const dummy = new T.Object3D();
        for (const side of [-1, 1]) {
            dummy.position.copy(pos).add(new T.Vector3(side * .85, 0, -1.4).applyQuaternion(q));
            dummy.position.y = .045;
            dummy.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2));
            dummy.updateMatrix();
            this.tracks.setMatrixAt(this.mark++ % 1200, dummy.matrix);
        }
        this.tracks.count = Math.min(1200, this.mark);
        this.tracks.instanceMatrix.needsUpdate = true;
        this.last.copy(pos);
    } }
}
