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
        pace: number; yaw:number; actual:number;
    }[] = [];
    constructor(scene: T.Scene, count: number) { for (let i = 0; i < count; i++) {
        const a = GRID[i % (GRID.length-1)], b = GRID[i % (GRID.length-1) + 1], lane = 3;
        const path = [{ x: a + lane, z: GRID[0] + lane }, { x: a + lane, z: GRID[GRID.length-1] - lane }, { x: b - lane, z: GRID[GRID.length-1] - lane }, { x: b - lane, z: GRID[0] + lane }];
        const color = ['#cccccc', '#733b36', '#1c2332', '#6f7f90'][i % 4];
        const state: CarState = { id: `traffic-${i}`, model: 'cls', color, position: { x: path[0].x, y: .83, z: path[0].z }, rotation: { x: 0, y: 0, z: 0, w: 1 }, velocity: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 }, speed: 40, steer: 0, nitro: 0, boosting: false, drift: 0, score: 0, ack: 0 };
        this.cars.push({ view: new CarView(scene, 'cls', color), state, path, segment: i % 4, offset: (i * 37) % 60, pace: 9 + i % 5,yaw:0,actual:0 });
    } }
    update(dt: number, player: CarState,t:number) { for (const c of this.cars) {
        let a = c.path[c.segment], b = c.path[(c.segment + 1) % 4], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
        const current = c.state.position;
        const near = Math.hypot(current.x - player.position.x, current.z - player.position.z) < 9;
        const vertical=Math.abs(dz)>Math.abs(dx);const coordinate=vertical?current.z:current.x;const direction=Math.sign(vertical?dz:dx);const next=GRID.find(v=>direction>0?v>coordinate+3:false)??(direction<0?[...GRID].reverse().find(v=>v<coordinate-3):undefined);
        const red=next!==undefined&&Math.abs(next-coordinate)<12&&Math.abs(next-coordinate)>5&&((Math.floor(t/9)+(vertical?0:1))%2===0);
        const queue=this.cars.some(o=>o!==c&&Math.hypot(o.state.position.x-current.x,o.state.position.z-current.z)<8&&((o.state.position.x-current.x)*dx+(o.state.position.z-current.z)*dz)>0);
        const target=red||queue?0:c.pace*(near?.15:1);c.actual+=(target-c.actual)*Math.min(1,dt*3);c.offset+=dt*c.actual;
        if (c.offset >= len) {
            c.offset = 0;
            c.segment = (c.segment + 1) % 4;
            a = c.path[c.segment];
            b = c.path[(c.segment + 1) % 4];
            dx = b.x - a.x;
            dz = b.z - a.z;
            len = Math.hypot(dx, dz);
        }
        const yaw = Math.atan2(dx,dz);c.yaw+=Math.atan2(Math.sin(yaw-c.yaw),Math.cos(yaw-c.yaw))*Math.min(1,dt*6);
        c.state.position = { x: a.x + dx / len * c.offset, y: .83, z: a.z + dz / len * c.offset };
        c.state.rotation = { x: 0, y: Math.sin(c.yaw / 2), z: 0, w: Math.cos(c.yaw / 2) };
        c.state.speed = c.actual*3.6;c.state.velocity={x:Math.sin(c.yaw)*c.actual,y:0,z:Math.cos(c.yaw)*c.actual};
        c.view.update(c.state, dt);
    } }
}
