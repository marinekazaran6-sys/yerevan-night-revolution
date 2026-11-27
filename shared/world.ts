export const GRID = [-180, -90, 0, 90, 180];
export const ROAD = 18;
export const BOUNDS = 225;
export type Block = {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    kind: string;
};
export const blocks: Block[] = [];
// Общая геометрия препятствий: одинаковая на клиенте и сервере.
for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
        const x = GRID[i] + 45, z = GRID[j] + 45;
        if (i === 2 && j === 2)
            continue;
        if (i === 1 && j === 3)
            continue;
        for (let a of [-1, 1])
            for (let b of [-1, 1])
                blocks.push({ x: x + a * 15, z: z + b * 15, w: 25, d: 25, h: 9 + ((i * 13 + j * 7 + a * 3 + b * 5 + 80) % 6) * 4, kind: 'house' });
    }
blocks.push({ x: 38, z: 65, w: 38, d: 12, h: 14, kind: 'republic' }, { x: 65, z: 38, w: 12, d: 36, h: 12, kind: 'republic' });
for (let i = 0; i < 7; i++)
    blocks.push({ x: -45, z: 112 + i * 8, w: 48 - i * 3, d: 7, h: 1.5 + i * 1.3, kind: 'cascade' });
export const circuit = [{ x: 0, z: 0 }, { x: 0, z: 180 }, { x: 180, z: 180 }, { x: 180, z: -90 }, { x: -90, z: -90 }, { x: -90, z: 0 }, { x: 0, z: 0 }];
export const sprint = [{ x: 0, z: 0 }, { x: 0, z: 90 }, { x: 90, z: 90 }, { x: 90, z: -90 }, { x: 180, z: -90 }];
export const spawn = (i = 0) => ({ x: (i % 2 ? 3 : -3), y: 0.92, z: -12 - Math.floor(i / 2) * 7 });
