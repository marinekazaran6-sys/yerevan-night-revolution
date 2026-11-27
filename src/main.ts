import * as T from 'three';
import './style.css';
import { createScene } from './scene';
import { createCity } from './city';
import { CarView } from './car';
import { initPhysics, DT } from './physics';
import { Controls } from './controls';
import { HUD } from './hud';
import { ChaseCamera } from './camera';
import { postFX } from './postfx';
import { defaultQuality, presets } from './settings';
import { Race } from './races';
import { Traffic } from './traffic';
import { Particles } from './particles';
import { Garage, type Selection } from './garage';
import { Network } from './network';
import { DriveAudio } from './audio';
import { vehicle } from '../shared/vehicles';
import type { CarState, Input } from '../shared/types';
const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
async function main() { const quality = (localStorage.getItem('ynr-quality') || defaultQuality) as keyof typeof presets; const q = presets[quality] ? quality : defaultQuality; const sim = await initPhysics(); const engine = createScene($<HTMLCanvasElement>('game-canvas'), q); const city = createCity(engine.scene); const fx = postFX(engine.renderer, engine.scene, engine.camera, q); const camera = new ChaseCamera(engine.camera); const controls = new Controls($('controls')); const hud = new HUD($('hud')); const race = new Race(); race.set('free'); const traffic = new Traffic(engine.scene, presets[q].traffic); const particles = new Particles(engine.scene, presets[q].particles); const garage = new Garage($('menu'), q); const net = new Network(); const audio = new DriveAudio(); let car = sim.add('local', 'm4', vehicle('m4').color); let view = new CarView(engine.scene, 'm4', vehicle('m4').color, true); let selection = garage.selection; let playing = false; let lastFinish=false; let online = false; let startedAt: number | null = null; let pending: Input[] = []; let sendTimer = 0; let forceSync = false; const remotes = new Map<string, CarView>(); const notice = (s: string) => { $('notifications').textContent = s; }; function begin(s: Selection, networked = false) { selection = s; localStorage.setItem('ynr-quality', s.quality); if (s.quality !== q) {
    notice('Новый пресет применяется после перезагрузки страницы');
} sim.remove('local'); car = sim.add('local', s.model, s.color); view.dispose(); view = new CarView(engine.scene, s.model, s.color, true); view.tune(s.wheels, s.vinyl); engine.setNight(s.night); city.setNight(s.night); view.setNight(s.night); race.set(networked ? (net.room?.mode ?? s.mode) : s.mode); playing = true; lastFinish=false;camera.reset(); online = networked; garage.show(false); pending = []; controls.clear(); } function clearRemote() { for (const v of remotes.values())
    v.dispose(); remotes.clear(); } function preview(s:Selection){if(playing||startedAt!==null)return;selection=s;if(view.model!==s.model){sim.remove('local');car=sim.add('local',s.model,s.color);view.dispose();view=new CarView(engine.scene,s.model,s.color,true);}car.color=s.color;view.tune(s.wheels,s.vinyl);engine.setNight(s.night);city.setNight(s.night);view.setNight(s.night);}
 garage.onPreview=preview;preview(garage.selection);
 garage.onPlay = s => { void audio.unlock().catch(()=>{}); net.leave(); clearRemote(); startedAt = null; begin(s); }; garage.onCreate = s => { void audio.unlock().catch(()=>{}); selection = s; net.create(s.name, s.mode, s.model, s.color); garage.status('Подключение к серверу…'); }; garage.onJoin = (code, s) => { void audio.unlock().catch(()=>{}); if (!code) {
    garage.status('Введи код комнаты');
    return;
} selection = s; net.join(code, s.name, s.model, s.color); garage.status('Подключение к комнате…'); }; garage.onReady = r => net.ready(r); garage.onChat = m => net.chat(m); garage.onLeave = () => { net.leave(); garage.room(null); startedAt = null; online = false; playing = false; clearRemote(); }; net.onRoom = r => { garage.playerId = net.id; garage.room(r); const me = r.players.find(p => p.id === net.id); if (me && !online) selection = { ...selection, model: me.model, color: me.color }; if (r.startAt === null) { startedAt = null; notice('Ожидание готовности'); } if (r.startAt !== null && startedAt !== r.startAt) {
    startedAt = r.startAt;
    notice('Гонка начинается');
} }; net.onStatus = s => { garage.status(s); if (online)
    notice(s); }; net.onChat = (name, m) => garage.chat(name, m); net.onSession = () => { pending = []; forceSync = true; }; net.onLost = () => { pending = []; controls.clear(); if (!net.room) { online = false; playing = false; startedAt = null; clearRemote(); garage.room(null); garage.show(true); } }; net.onSnapshot = s => { if (!online)
    return; const auth = s.cars.find(c => c.id === net.id); if (!auth)
    return; const progress = s.progress.find(p => p.id === net.id); if (progress) race.apply(progress, s.elapsed, s.progress.length); const p = car.body.translation(); pending = pending.filter(i => i.seq > auth.ack); const error = Math.hypot(p.x - auth.position.x, p.y - auth.position.y, p.z - auth.position.z); if (forceSync || error > .6) {
    car.restore(auth); forceSync = false;
    for (const input of pending.slice(-12)) {
        car.input = input;
        sim.step();
    }
} }; const tools = document.createElement('div'); tools.id = 'tools'; tools.innerHTML = '<button id="steering-mode">РУЛЬ</button><button id="sound">ЗВУК</button><button id="cam">КАМЕРА</button><button id="reset">СБРОС</button><button id="back">МЕНЮ</button>'; $('hud').appendChild(tools); $('steering-mode').onclick=()=>{notice(controls.toggle()?'Аналоговый руль':'Кнопки поворота');}; $('sound').onclick = () => { void audio.unlock().catch(()=>{}); $('sound').textContent=audio.toggle()?'ЗВУК':'ТИШИНА'; }; $('cam').onclick = () => { notice(camera.cycle());view.root.visible=!camera.cockpit; }; $('reset').onclick = () => { if (!online)
    {car.reset();camera.reset();} }; $('back').onclick = () => { controls.clear(); playing = false; online = false; startedAt = null; net.leave(); garage.room(null); clearRemote(); garage.show(true); view.root.visible = true; camera.cockpit = false;camera.near=false;camera.reset();preview(garage.selection); }; window.addEventListener('keydown', e => { if (e.code === 'KeyC' && playing)
    $('cam').click(); if (e.code === 'Escape' && playing)
    $('back').click(); }); window.addEventListener('resize', () => { engine.renderer.setSize(innerWidth, innerHeight); engine.camera.aspect = innerWidth / innerHeight; engine.camera.updateProjectionMatrix(); fx.resize(innerWidth, innerHeight); }); let last = performance.now(), acc = 0; function frame(now: number) { requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; if (startedAt !== null && !online) {
    const left = (startedAt - net.serverNow()) / 1000;
    if (left <= 0) {
        begin(selection, true);
        const auth = net.snapshots.at(-1)?.cars.find(c => c.id === net.id);
        if (auth) { car.restore(auth); const latest = net.snapshots.at(-1); const progress = latest?.progress.find(p => p.id === net.id); if (latest && progress) race.apply(progress, latest.elapsed, latest.progress.length); }
    }
    else
        notice(`СТАРТ ЧЕРЕЗ ${Math.ceil(left)}`);
} if (playing) {
    acc += dt;
    let input = car.input;
    while (acc >= DT) {
        input = controls.sample(); if (online && !net.socket.connected) input = { ...input, throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
        car.input = input;
        sim.step();
        if (online && net.socket.connected)
            pending.push(input);
        acc -= DT;
    }
    if (pending.length > 180)
        pending.splice(0, pending.length - 180);
    if (online) {
        sendTimer += dt;
        if (sendTimer >= 1 / 30) {
            net.input(input);
            sendTimer = 0;
        }
    }
} const s = car.state(); audio.update(s,car.input,playing); view.update(s, dt); view.root.visible = !camera.cockpit; if(playing)camera.update(s,dt);else camera.preview(s,dt); traffic.update(dt,s,now/1000); city.update(now / 1000); if (playing) {
    if (!online) race.update(s); if(race.finished&&!lastFinish){lastFinish=true;notice(race.mode==='drift'?'ФИНИШ · '+Math.floor(race.finalScore??s.score)+' очков':'ФИНИШ · '+race.elapsed.toFixed(2)+' с');}
    particles.update(s, dt, selection.night);
} const next = race.next; city.gate.visible = playing && !race.finished && (race.mode === 'circuit' || race.mode === 'sprint'); if (next)
    city.gate.position.set(next.x, .5, next.z); const others = online ? net.remote() : []; const present = new Set(others.map(o => o.id)); for (const o of others) {
    let v = remotes.get(o.id);
    if (!v) {
        v = new CarView(engine.scene, o.model, o.color);
        remotes.set(o.id, v);
    }
    v.update(o, dt);
} for (const [id, v] of remotes)
    if (!present.has(id)) {
        v.dispose();
        remotes.delete(id);
    } hud.update(s, race, others); $('hud').hidden=!playing;$('controls').hidden=!playing; engine.sun.target.position.set(s.position.x, 0, s.position.z); engine.sun.position.set(s.position.x - 60, 90, s.position.z - 45); fx.render(s.speed); } requestAnimationFrame(frame); notice('Выбери автомобиль и режим'); }
main().catch(e => { $('menu').textContent = 'Не удалось запустить 3D-движок: ' + String(e); console.error(e); });
