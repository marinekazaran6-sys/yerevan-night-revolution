import { neutral, type Input } from '../shared/types';
export class Controls {
    private keys = new Set<string>();
    private pointers = new Map<number, string>();
    private seq = 0;
    constructor(root: HTMLElement) { root.innerHTML = '<div class="steering"><button data-key="ArrowLeft">◀</button><button data-key="ArrowRight">▶</button></div><div class="pedals"><button data-key="Space">DRIFT</button><button data-key="ShiftLeft">NOS</button><button data-key="ArrowDown">ТОРМОЗ</button><button data-key="ArrowUp">ГАЗ</button></div>'; window.addEventListener('keydown', e => { if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)
        return; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code))
        e.preventDefault(); this.keys.add(e.code); }); window.addEventListener('keyup', e => this.keys.delete(e.code)); window.addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden)
        this.clear(); }); root.querySelectorAll<HTMLButtonElement>('button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, b.dataset.key!); b.classList.add('pressed'); }; const end = (e: PointerEvent) => { this.pointers.delete(e.pointerId); b.classList.remove('pressed'); }; b.onpointerup = end; b.onpointercancel = end; b.onlostpointercapture = end; }); }
    clear() { this.keys.clear(); this.pointers.clear(); document.querySelectorAll('.pressed').forEach(b => b.classList.remove('pressed')); }
    sample(): Input { const has = (...k: string[]) => k.some(x => this.keys.has(x) || Array.from(this.pointers.values()).includes(x)); return { ...neutral(), throttle: +has('ArrowUp', 'KeyW'), brake: +has('ArrowDown', 'KeyS'), steer: +has('ArrowLeft', 'KeyA') - +has('ArrowRight', 'KeyD'), handbrake: has('Space'), nitro: has('ShiftLeft', 'ShiftRight'), seq: ++this.seq }; }
}
