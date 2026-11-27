import { VEHICLES, vehicle } from '../shared/vehicles';
import type { Mode, Room } from '../shared/types';
import type { Quality } from './settings';
export type Selection = {
    model: string;
    color: string;
    mode: Mode;
    quality: Quality;
    night: boolean;
    name: string;
    wheels: string;
    vinyl: boolean;
};
export class Garage {
    playerId = '';
    selection: Selection;
    onPlay: (s: Selection) => void = () => { };
    onCreate: (s: Selection) => void = () => { };
    onJoin: (code: string, s: Selection) => void = () => { };
    onReady: (r: boolean) => void = () => { };
    onChat: (s: string) => void = () => { };
    onLeave: () => void = () => { };
    constructor(private root: HTMLElement, quality: Quality) { this.selection = { model: 'm4', color: vehicle('m4').color, mode: 'free', quality, night: true, name: 'Игрок', wheels: '#bfc6ce', vinyl: false }; root.innerHTML = `<section class="panel"><div class="eyebrow">ARMENIA / OPEN WORLD · V0.3</div><h1>YEREVAN<br><em>NIGHT REVOLUTION</em></h1><p>ГАРАЖ · ВЫБЕРИ СВОЮ МАШИНУ</p><select id="model">${VEHICLES.map(v => `<option value="${v.id}">${v.name} · ${v.max} км/ч</option>`).join('')}</select><div class="fields"><label>Кузов <input type="color" id="color" value="${this.selection.color}"></label><label>Диски <input type="color" id="wheels" value="#bfc6ce"></label><label>Полоса <input type="checkbox" id="vinyl"></label><label>Ночь <input type="checkbox" id="night" checked></label></div><select id="mode"><option value="free">Свободный заезд</option><option value="sprint">Спринт</option><option value="circuit">3 круга</option><option value="drift">Дрифт · 90 с</option></select><select id="quality">${['low', 'medium', 'high', 'ultra'].map(q => `<option ${q === quality ? 'selected' : ''}>${q}</option>`).join('')}</select><button class="primary" id="play">НАЧАТЬ ЗАЕЗД</button><div class="online"><input id="name" maxlength="20" placeholder="Имя игрока" value="Игрок"><button id="create">Создать комнату</button><input id="code" maxlength="8" placeholder="Код комнаты"><button id="join">Войти</button></div><div id="room-info"></div><div id="room-chat" hidden><div id="chat-log"></div><input id="chat-input" maxlength="200" placeholder="Сообщение"><button id="send">Отправить</button><button id="ready">Готов</button><button id="leave">Выйти</button></div><small id="status">WASD / стрелки · пробел · Shift · звук двигателя</small></section>`; const q = <E extends HTMLElement>(id: string) => root.querySelector<E>('#' + id)!; const read = () => { this.selection = { model: q<HTMLSelectElement>('model').value, color: q<HTMLInputElement>('color').value, mode: q<HTMLSelectElement>('mode').value as Mode, quality: q<HTMLSelectElement>('quality').value as Quality, night: q<HTMLInputElement>('night').checked, name: q<HTMLInputElement>('name').value.trim() || 'Игрок', wheels: q<HTMLInputElement>('wheels').value, vinyl: q<HTMLInputElement>('vinyl').checked }; return this.selection; }; q<HTMLSelectElement>('model').onchange = () => q<HTMLInputElement>('color').value = vehicle(q<HTMLSelectElement>('model').value).color; q('play').onclick = () => this.onPlay(read()); q('create').onclick = () => this.onCreate(read()); q('join').onclick = () => this.onJoin(q<HTMLInputElement>('code').value.trim().toUpperCase(), read()); q('ready').onclick = () => this.onReady(q('ready').dataset.ready !== 'true'); q('leave').onclick = () => this.onLeave(); q('send').onclick = () => { const input = q<HTMLInputElement>('chat-input'); if (input.value.trim()) {
        this.onChat(input.value.trim());
        input.value = '';
    } }; const code = new URL(location.href).searchParams.get('room'); if (code)
        q<HTMLInputElement>('code').value = code; }
    show(v: boolean) { this.root.hidden = !v; }
    status(s: string) { this.root.querySelector('#status')!.textContent = s; }
    room(r: Room | null) { const info = this.root.querySelector('#room-info')!, chat = this.root.querySelector<HTMLElement>('#room-chat')!; chat.hidden = !r; const button = this.root.querySelector<HTMLButtonElement>('#ready')!; const me = r?.players.find(p => p.id === this.playerId); button.dataset.ready = String(me?.ready ?? false); button.textContent = me?.ready ? 'Отменить готовность' : 'Готов'; button.disabled = r?.startAt != null; this.root.querySelector<HTMLButtonElement>('#create')!.disabled = !!r; this.root.querySelector<HTMLButtonElement>('#join')!.disabled = !!r; info.textContent = r ? `КОМНАТА ${r.code} · ${r.players.length}/8 · ${r.players.map(p => p.name + (p.connected ? (p.ready ? ' ✓' : '') : ' (offline)')).join(', ')}` : ''; if (r) {
        const invite = document.createElement('button');
        invite.textContent = 'Копировать приглашение';
        invite.onclick = async () => { const u = new URL(location.href); u.searchParams.set('room', r.code); try {
            await navigator.clipboard.writeText(u.href);
            this.status('Ссылка скопирована');
        }
        catch {
            this.status(u.href);
        } };
        info.appendChild(invite);
    } }
    chat(name: string, message: string) { const log = this.root.querySelector('#chat-log')!; const line = document.createElement('div'); line.textContent = `${name}: ${message}`; log.appendChild(line); while (log.children.length > 30)
        log.firstChild?.remove(); log.scrollTop = log.scrollHeight; }
}
