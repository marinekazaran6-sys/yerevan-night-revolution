import { z } from 'zod';
import { VEHICLES } from '../shared/vehicles';

// Клиент передаёт только команды управления, не координаты.
const identity = z.object({
  name: z.string().trim().min(1).max(20).refine(s => !/[\x00-\x1f\x7f]/.test(s)),
  model: z.string().refine(s => VEHICLES.some(v => v.id === s)),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  token: z.string().regex(/^[0-9a-f]{32}$/),
}).strict();
export const createSchema = identity.extend({ mode: z.enum(['free', 'sprint', 'circuit', 'drift']) });
export const joinSchema = identity.extend({ code: z.string().trim().toUpperCase().regex(/^[A-Z2-9]{6}$/) });
export const inputSchema = z.object({
  throttle: z.number().finite().min(0).max(1), brake: z.number().finite().min(0).max(1),
  steer: z.number().finite().min(-1).max(1), handbrake: z.boolean(), nitro: z.boolean(),
  seq: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
}).strict();
export const chatSchema = z.string().trim().min(1).max(200).refine(s => !/[\x00-\x1f\x7f]/.test(s));

export class RateLimit {
  private hits = new Map<string, { start: number; count: number }>();
  allow(key: string, limit: number, period: number, now = Date.now()) {
    const x = this.hits.get(key);
    if (!x || now - x.start >= period) { this.hits.set(key, { start: now, count: 1 }); return true; }
    return ++x.count <= limit;
  }
}
