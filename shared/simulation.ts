import RAPIER from '@dimforge/rapier3d-compat';
import { blocks, BOUNDS, spawn } from './world';
import { vehicle } from './vehicles';
import { neutral, type Input, type CarState } from './types';
export const DT = 1 / 60;
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export class SimCar {
    body: RAPIER.RigidBody;
    controller: RAPIER.DynamicRayCastVehicleController;
    input = neutral();
    nitro = 100;
    score = 0;
    drift = 0;
    boosting = false;
    steering = 0;
    ack = 0;
    readonly spec;
    constructor(public world: RAPIER.World, public id: string, public model: string, public color: string, private index = 0) {
        this.spec = vehicle(model);
        const s = this.spec, p = spawn(this.index);
        this.body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setLinearDamping(0.12).setAngularDamping(0.65).setCcdEnabled(true));
        world.createCollider(RAPIER.ColliderDesc.cuboid(s.width * .46, .29, s.length * .44).setMass(s.mass).setFriction(.35), this.body);
        this.controller = world.createVehicleController(this.body);
        const c = this.controller;
        c.indexUpAxis = 1;
        c.setIndexForwardAxis = 2;
        for (const z of [s.length * .32, -s.length * .32])
            for (const x of [-s.width * .48, s.width * .48]) {
                c.addWheel({ x, y: -.12, z }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, .36, .34);
                const i = c.numWheels() - 1;
                c.setWheelSuspensionStiffness(i, 32);
                c.setWheelSuspensionCompression(i, 4.4);
                c.setWheelSuspensionRelaxation(i, 4.8);
                c.setWheelMaxSuspensionForce(i, 20000);
                c.setWheelFrictionSlip(i, s.grip);
                c.setWheelSideFrictionStiffness(i, 1.25);
            }
    }
    step(dt: number, draft = 1) {
        const c = this.controller, b = this.body, v = b.linvel(), r = b.rotation();
        const fx = 2 * (r.x * r.z + r.w * r.y), fz = 1 - 2 * (r.x * r.x + r.y * r.y);
        const forward = v.x * fx + v.z * fz;
        const speed = Math.hypot(v.x, v.z);
        const inp = this.input;
        this.steering += (clamp(inp.steer, -1, 1) * .58 / (1 + speed * .029) - this.steering) * Math.min(1, dt * 12);
        const rearDrive = this.model === 'm4' || this.model === 'cls' || this.model === 'supra';
        const sliding=inp.handbrake && speed>4;
        this.boosting = inp.nitro && inp.throttle > .2 && this.nitro > 0;
        this.nitro = clamp(this.nitro + dt * (this.boosting ? -24 : (this.drift > .22 && speed > 8 ? 11 : 4)), 0, 100);
        const reversing = inp.brake > .1 && forward < 1.2 && inp.throttle < .1;
        const limit = this.spec.max / 3.6 * (this.boosting ? 1.12 : 1) * draft;
        const force = (reversing ? -this.spec.power * .27 * inp.brake * (forward > -12 ? 1 : 0) : this.spec.power * inp.throttle * (this.boosting ? 1.55 : 1) * Math.max(0, 1 - Math.pow(Math.max(0, forward) / limit, 4))) / 4;
        for (let i = 0; i < 4; i++) {
            c.setWheelSteering(i, i < 2 ? this.steering : 0);
            c.setWheelEngineForce(i, rearDrive ? (i<2 ? 0 : force*2) : force);
            c.setWheelBrake(i, (reversing ? 0 : inp.brake * 145) + (inp.handbrake && i >= 2 ? 230 : 0));
            c.setWheelFrictionSlip(i, sliding && i >= 2 ? .72 : this.spec.grip);
            c.setWheelSideFrictionStiffness(i, sliding && i >= 2 ? .45 : 1.30);
        }
        c.updateVehicle(dt, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
        const lateral = Math.abs(v.x * fz - v.z * fx);
        this.drift = speed > 5 ? Math.atan2(lateral, Math.abs(forward) + .1) : 0;
        if (this.drift > .19 && this.drift < 1.15 && forward > 4 && speed > 8)
            this.score += dt * speed * this.drift * 12 * (this.drift > .48 ? 1.5 : 1);
        this.ack = inp.seq;
        const p = b.translation();
        if (p.y < -5 || Math.abs(p.x) > BOUNDS + 15 || Math.abs(p.z) > BOUNDS + 15)
            this.reset();
    }
    reset() { const p = spawn(this.index); this.body.setTranslation(p, true); this.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true); }
    state(): CarState { const b = this.body, v = b.linvel(); return { id: this.id, model: this.model, color: this.color, position: b.translation(), rotation: b.rotation(), velocity: v, angular: b.angvel(), speed: Math.hypot(v.x, v.z) * 3.6, steer: this.steering, nitro: this.nitro, boosting: this.boosting, drift: this.drift, score: this.score, ack: this.ack }; }
    restore(s: CarState) { this.body.setTranslation(s.position, true); this.body.setRotation(s.rotation, true); this.body.setLinvel(s.velocity, true); this.body.setAngvel(s.angular, true); this.nitro = s.nitro; this.score = s.score; this.steering = s.steer; this.ack = s.ack; this.drift=s.drift;this.boosting=s.boosting; }
    dispose() { this.world.removeVehicleController(this.controller); this.world.removeRigidBody(this.body); }
}
export class Simulation {
    world: RAPIER.World;
    cars = new Map<string, SimCar>();
    constructor() { this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); this.world.timestep = DT; const w = this.world; const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(.9)); box(0, -.25, 0, BOUNDS, .25, BOUNDS); for (const b of blocks)
        box(b.x, b.h / 2, b.z, b.w / 2, b.h / 2, b.d / 2); for (const side of [-1, 1]) {
        box(side * BOUNDS, 1, 0, .5, 1, BOUNDS);
        box(0, 1, side * BOUNDS, BOUNDS, 1, .5);
    } }
    add(id: string, model: string, color: string, index = 0) { const car = new SimCar(this.world, id, model, color, index); this.cars.set(id, car); return car; }
    dispose() { for (const id of [...this.cars.keys()]) this.remove(id); this.world.free(); }
    remove(id: string) { this.cars.get(id)?.dispose(); this.cars.delete(id); }
    step() { for (const car of this.cars.values()) {
        const p = car.body.translation(), r = car.body.rotation();
        const fx = 2 * (r.x * r.z + r.w * r.y), fz = 1 - 2 * (r.x * r.x + r.y * r.y);
        let draft = 1;
        for (const other of this.cars.values()) {
            if (other === car)
                continue;
            const q = other.body.translation(), dx = q.x - p.x, dz = q.z - p.z, along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
            if (along > 3 && along < 22 && side < 2.7)
                draft = 1.06;
        }
        car.step(DT, draft);
    } this.world.step(); }
}
export async function initPhysics() { await RAPIER.init(); return new Simulation(); }
