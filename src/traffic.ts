import * as T from 'three';
import { CarView } from './car';
import { GRID } from '../shared/world';
import type { CarState } from '../shared/types';
export class Traffic {
    private cars: {
        view: CarView;
        state: CarState;
        path: {
            x: number;
            z: number;
        }[];
        segment: number;
        offset: number;
        pace: number;
    }[] = [];
    constructor(scene: T.Scene, count: number) { for (let i = 0; i < count; i++) {
        const a = GRID[i % 4], b = GRID[i % 4 + 1], lane = 3;
        const path = [{ x: a + lane, z: -180 + lane }, { x: a + lane, z: 180 - lane }, { x: b - lane, z: 180 - lane }, { x: b - lane, z: -180 + lane }];
        const color = ['#cccccc', '#733b36', '#1c2332', '#6f7f90'][i % 4];
        const state: CarState = { id: `traffic-${i}`, model: 'cls', color, position: { x: path[0].x, y: .83, z: path[0].z }, rotation: { x: 0, y: 0, z: 0, w: 1 }, velocity: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 }, speed: 40, steer: 0, nitro: 0, boosting: false, drift: 0, score: 0, ack: 0 };
        this.cars.push({ view: new CarView(scene, 'cls', color), state, path, segment: i % 4, offset: (i * 37) % 60, pace: 9 + i % 5 });
    } }
    update(dt: number, player: CarState) { for (const c of this.cars) {
        let a = c.path[c.segment], b = c.path[(c.segment + 1) % 4], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
        const current = c.state.position;
        const near = Math.hypot(current.x - player.position.x, current.z - player.position.z) < 9;
        c.offset += dt * c.pace * (near ? .15 : 1);
        if (c.offset >= len) {
            c.offset = 0;
            c.segment = (c.segment + 1) % 4;
            a = c.path[c.segment];
            b = c.path[(c.segment + 1) % 4];
            dx = b.x - a.x;
            dz = b.z - a.z;
            len = Math.hypot(dx, dz);
        }
        const yaw = Math.atan2(dx, dz);
        c.state.position = { x: a.x + dx / len * c.offset, y: .83, z: a.z + dz / len * c.offset };
        c.state.rotation = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
        c.state.speed = c.pace * 3.6 * (near ? .15 : 1);
        c.view.update(c.state, dt);
    } }
}
