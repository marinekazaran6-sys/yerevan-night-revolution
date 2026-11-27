export type Mode = 'free' | 'sprint' | 'circuit' | 'drift';
export type Input = {
    throttle: number;
    brake: number;
    steer: number;
    handbrake: boolean;
    nitro: boolean;
    seq: number;
};
export type Vec = {
    x: number;
    y: number;
    z: number;
};
export type Quat = Vec & {
    w: number;
};
export type CarState = {
    id: string;
    model: string;
    color: string;
    position: Vec;
    rotation: Quat;
    velocity: Vec;
    angular: Vec;
    speed: number;
    steer: number;
    nitro: number;
    boosting: boolean;
    drift: number;
    score: number;
    ack: number;
};
export type Player = {
    id: string;
    name: string;
    ready: boolean;
    connected: boolean;
    model: string;
    color: string;
};
export type Room = {
    code: string;
    mode: Mode;
    players: Player[];
    startAt: number | null;
    serverTime: number;
};
export type Snapshot = {
    tick: number;
    time: number;
    cars: CarState[];
    progress: RaceProgress[];
    elapsed: number;
};
export const neutral = (): Input => ({ throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false, seq: 0 });
export type RaceProgress = {
    id: string;
    checkpoint: number;
    lap: number;
    score: number;
    finishedAt: number | null;
    distance: number;
    rank: number;
};
