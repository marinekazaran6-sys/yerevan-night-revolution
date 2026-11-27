import * as T from 'three';
import { blocks, GRID, ROAD, BOUNDS, circuit } from '../shared/world';
const mat = (c: number, roughness = .8, metalness = 0) => new T.MeshStandardMaterial({ color: c, roughness, metalness });
export function createCity(scene: T.Scene) {
    const group = new T.Group();
    scene.add(group);
    const asphalt = mat(0x252a35, .34, .32), stone = mat(0xb7806b), dark = mat(0x38343a), pavement = mat(0x68636b), line = mat(0xddd3b3);
    const windows = new T.MeshStandardMaterial({ color: 0x735c45, emissive: 0xffbd78, emissiveIntensity: .75, roughness: .6 });
    const lamps = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffc68e, emissiveIntensity: 2.4 });
    const neon = new T.MeshStandardMaterial({ color: 0x00bfff, emissive: 0x0088ff, emissiveIntensity: 2 });
    const cube = new T.BoxGeometry(1, 1, 1);
    function box(x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) { const o = new T.Mesh(cube, m); o.position.set(x, y, z); o.scale.set(w, h, d); o.receiveShadow = true; o.castShadow = h > 1; group.add(o); return o; }
    box(0, -.1, 0, BOUNDS * 2, .2, BOUNDS * 2, pavement);
    for (const p of GRID) {
        box(p, .011, 0, ROAD, .025, BOUNDS * 2, asphalt);
        box(0, .013, p, BOUNDS * 2, .025, ROAD, asphalt);
        for (let k = -210; k < 210; k += 9) {
            if (GRID.some(v => Math.abs(v - k) < 12))
                continue;
            box(p, .035, k, .14, .02, 4, line);
            box(k, .035, p, 4, .02, .14, line);
        }
    }
    const wins: T.Matrix4[] = [];
    const matrix = new T.Matrix4();
    for (const b of blocks) {
        box(b.x, b.h / 2, b.z, b.w, b.h, b.d, b.kind === 'cascade' ? pavement : stone);
        if (b.kind === 'cascade')
            continue;
        box(b.x, b.h + .18, b.z, b.w + .6, .36, b.d + .6, dark);
        for (let y = 2.2; y < b.h - 1; y += 3.3) {
            for (let x = -b.w / 2 + 2; x < b.w / 2 - 1; x += 4) {
                for (const side of [-1, 1]) {
                    matrix.makeScale(1.45, 1.7, .08);
                    matrix.setPosition(b.x + x, y, b.z + side * (b.d / 2 + .06));
                    wins.push(matrix.clone());
                }
            }
            for (let z = -b.d / 2 + 2; z < b.d / 2 - 1; z += 4) {
                for (const side of [-1, 1]) {
                    matrix.makeScale(.08, 1.7, 1.45);
                    matrix.setPosition(b.x + side * (b.w / 2 + .06), y, b.z + z);
                    wins.push(matrix.clone());
                }
            }
        }
        if (b.kind === 'republic') {
            for (let x = -b.w / 2 + 2; x < b.w / 2 - 1; x += 4)
                box(b.x + x, 3, b.z - b.d / 2 - .5, .65, 6, .65, stone);
        }
    }
    const inst = new T.InstancedMesh(cube, windows, wins.length);
    wins.forEach((m, i) => inst.setMatrixAt(i, m));
    group.add(inst);
    for (const p of GRID)
        for (let z = -200; z <= 200; z += 22) {
            if (GRID.some(v => Math.abs(v - z) < 12))
                continue;
            for (const side of [-1, 1]) {
                box(p + side * 11, 3, z, .13, 6, .13, dark);
                box(p + side * 10, 6, z, 2, .15, .18, dark);
                box(p + side * 9.2, 5.9, z, .6, .12, .35, lamps);
            }
        }
    // Площадь с фонтаном и открытой зоной; Каскад представлен ступенями.
    const fountain = new T.Mesh(new T.CylinderGeometry(8, 8, 0.25, 48), dark);
    fountain.position.set(45, .12, 45);
    group.add(fountain);
    const water = new T.Mesh(new T.CircleGeometry(7.5, 48), new T.MeshPhysicalMaterial({ color: 0x295e88, roughness: .13, metalness: .4, clearcoat: 1 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(45, .27, 45);
    group.add(water);
    for (let i = 0; i < 8; i++) {
        box(-43 + i * 3, 0.13, 48, .55, .2, 14, neon);
    }
    // Силуэт Арарата, не геодезическая реконструкция.
    for (const [x, z, r, h] of [[-260, 530, 145, 150], [-80, 565, 185, 220]]) {
        const mountain = new T.Mesh(new T.ConeGeometry(r, h, 9), mat(0x343b59));
        mountain.position.set(x, h / 2 - 10, z);
        scene.add(mountain);
        const snow = new T.Mesh(new T.ConeGeometry(r * .28, h * .28, 9), mat(0xc3cedb));
        snow.position.set(x, h * .86 - 10, z);
        scene.add(snow);
    }
    const signals: T.Mesh<T.BoxGeometry, T.MeshStandardMaterial>[] = [];
    for (const x of GRID)
        for (const z of GRID) {
            box(x + 10, 2.1, z + 10, .15, 4.2, .15, dark);
            const m = new T.MeshStandardMaterial({ color: 0x29ff99, emissive: 0x29ff99, emissiveIntensity: 2 });
            signals.push(box(x + 10, 4.2, z + 10, .45, .65, .45, m) as T.Mesh<T.BoxGeometry, T.MeshStandardMaterial>);
        }
    // Визуальные пешеходы на тротуарах (не на проезжей части).
    const pedestrians: T.Group[] = [];
    for (let i = 0; i < 16; i++) {
        const p = new T.Group();
        const body = new T.Mesh(new T.CapsuleGeometry(.18, .65, 3, 6), mat(i % 2 ? 0x555f8a : 0xb46451));
        body.position.y = .75;
        p.add(body);
        const head = new T.Mesh(new T.SphereGeometry(.13, 8, 6), mat(0xb48b73));
        head.position.y = 1.3;
        p.add(head);
        p.position.set(GRID[i % 5] + 12, 0, -190 + i * 23);
        group.add(p);
        pedestrians.push(p);
    }
    const gate = new T.Mesh(new T.TorusGeometry(6, .16, 8, 32, Math.PI), neon);
    gate.position.set(0, .5, 0);
    group.add(gate);
    return { setNight(n: boolean) { windows.emissiveIntensity = n ? .75 : 0; lamps.emissiveIntensity = n ? 2.4 : 0; neon.emissiveIntensity = n ? 2 : 0; asphalt.roughness = n ? .34 : .82; }, update(t: number) { signals.forEach((s, i) => { const c = Math.floor(t / 9 + i) % 2 ? 0x29ff99 : 0xff2945; s.material.color.setHex(c); s.material.emissive.setHex(c); }); pedestrians.forEach((p, i) => p.position.z = -190 + ((i * 23 + t * .65) % 380)); }, gate };
}
