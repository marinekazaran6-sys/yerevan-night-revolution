import type { Input, Mode, Room, Snapshot } from './types';
export interface ClientEvents {
    'room:create': (data: {
        name: string;
        mode: Mode;
        model: string;
        color: string;
        token: string;
    }, ack: (r: Result) => void) => void;
    'room:join': (data: {
        code: string;
        name: string;
        model: string;
        color: string;
        token: string;
    }, ack: (r: Result) => void) => void;
    'room:ready': (ready: boolean) => void;
    'room:chat': (message: string) => void;
    'car:input': (input: Input) => void;
    'room:leave': () => void;
}
export type Result = {
    ok: boolean;
    id?: string;
    error?: string;
    room?: Room;
};
export interface ServerEvents {
    'room:update': (room: Room) => void;
    'world:snapshot': (snapshot: Snapshot) => void;
    'room:chat': (data: {
        name: string;
        message: string;
    }) => void;
    'room:error': (message: string) => void;
}
