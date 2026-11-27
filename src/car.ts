import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { vehicle } from '../shared/vehicles';
import type { CarState } from '../shared/types';
export class CarView {
    root = new T.Group();
    shell = new T.Group();
    wheels: T.Group[] = [];
    paint: T.MeshPhysicalMaterial;
    glow: T.MeshStandardMaterial;
    private loaded = false;
    private rim: T.MeshStandardMaterial;
    private stripe: T.Mesh;
    private roll = 0;
    constructor(public scene: T.Scene, public model: string, color: string) { const s = vehicle(model); this.paint = new T.MeshPhysicalMaterial({ color, metalness: .75, roughness: .24, clearcoat: 1, clearcoatRoughness: .12 }); const glass = new T.MeshPhysicalMaterial({ color: 0x172637, metalness: .3, roughness: .12, clearcoat: 1 }); const trim = new T.MeshStandardMaterial({ color: 0x151820, roughness: .5 }); const rim = this.rim = new T.MeshStandardMaterial({ color: 0xbfc6ce, metalness: 1, roughness: .28 }); const rubber = new T.MeshStandardMaterial({ color: 0x141414, roughness: .95 }); const light = new T.MeshStandardMaterial({ color: 0xd9f0ff, emissive: 0xaad8ff, emissiveIntensity: 3 }); this.glow = new T.MeshStandardMaterial({ color: 0xff2244, emissive: 0xff1233, emissiveIntensity: 2 }); const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material) => { const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); mesh.castShadow = true; this.shell.add(mesh); return mesh; }; box(s.width, .42, s.length, 0, .02, 0, this.paint); box(s.width * .86, .24, s.length * .46, 0, .35, -.1, glass); box(s.width * .83, .1, s.length * .34, 0, .51, -.16, this.paint); box(s.width * .95, .13, .22, 0, -.23, s.length * .48, trim); box(s.width * .95, .13, .22, 0, -.23, -s.length * .48, trim); for (const side of [-1, 1]) {
        box(.53, .12, .09, side * s.width * .31, .09, s.length * .5, light);
        box(.53, .12, .09, side * s.width * .31, .09, -s.length * .5, this.glow);
        box(.25, .09, .25, side * s.width * .55, .35, .44, this.paint);
    } if (model === 'gt3' || model === 'evo' || model === 'supra') {
        box(s.width * .8, .08, .38, 0, .52, -s.length * .42, trim);
        for (const x of [-.45, .45])
            box(.08, .35, .08, x, .34, -s.length * .42, trim);
    } this.stripe = box(.16, .015, s.length * .9, 0, .239, 0, trim); this.stripe.visible = false; this.root.add(this.shell); for (const z of [s.length * .32, -s.length * .32])
        for (const x of [-s.width * .48, s.width * .48]) {
            const pivot = new T.Group();
            pivot.position.set(x, -.44, z);
            const spin = new T.Group();
            const tire = new T.Mesh(new T.CylinderGeometry(.34, .34, .24, 24), rubber);
            tire.rotation.z = Math.PI / 2;
            spin.add(tire);
            const hub = new T.Mesh(new T.CylinderGeometry(.23, .23, .25, 12), rim);
            hub.rotation.z = Math.PI / 2;
            spin.add(hub);
            for (let i = 0; i < 5; i++) {
                const spoke = new T.Mesh(new T.BoxGeometry(.26, .035, .37), trim);
                spoke.rotation.x = i * Math.PI / 5;
                spin.add(spoke);
            }
            pivot.add(spin);
            this.root.add(pivot);
            this.wheels.push(pivot);
        } scene.add(this.root); }
    tune(wheels: string, vinyl: boolean) { this.rim.color.set(wheels); this.stripe.visible = vinyl; }
    async loadGLB(url: string) { const gltf = await new GLTFLoader().loadAsync(url); const model = gltf.scene; const bounds = new T.Box3().setFromObject(model), size = bounds.getSize(new T.Vector3()), center = bounds.getCenter(new T.Vector3()); const f = vehicle(this.model).length / Math.max(size.z, .01); model.scale.setScalar(f); model.position.copy(center.multiplyScalar(-f)); model.traverse(o => { if (o instanceof T.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
    } }); this.shell.visible = false; this.wheels.forEach(w => w.visible = false); this.root.add(model); this.loaded = true; }
    update(s: CarState, dt: number) { this.root.position.set(s.position.x, s.position.y, s.position.z); this.root.quaternion.set(s.rotation.x, s.rotation.y, s.rotation.z, s.rotation.w); this.roll += s.speed / 3.6 / .34 * dt; this.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? s.steer : 0; w.children[0].rotation.x = this.roll; }); this.paint.color.set(s.color); this.glow.emissiveIntensity = s.boosting ? 4 : 2; }
    dispose() { this.scene.remove(this.root); this.root.traverse(o => { if (o instanceof T.Mesh) {
        o.geometry.dispose();
        const m = Array.isArray(o.material) ? o.material : [o.material];
        m.forEach(x => x.dispose());
    } }); }
}
