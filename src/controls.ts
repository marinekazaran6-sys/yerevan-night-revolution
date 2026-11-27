import { neutral,type Input } from '../shared/types';
export class Controls{
 private keys=new Set<string>();private pointers=new Map<number,string>();private seq=0;private steer=0;private stick:number|null=null;private stickEl:HTMLElement;private thumb:HTMLElement;private buttons:HTMLElement;private analog=false;
 constructor(root:HTMLElement){
 root.innerHTML='<div class="steering"><div id="steer-buttons"><button data-key="ArrowLeft">◀</button><button data-key="ArrowRight">▶</button></div><div id="steer-stick" hidden aria-label="Аналоговый руль"><i></i><b>РУЛЬ</b></div></div><div class="pedals"><button data-key="Space">DRIFT</button><button data-key="ShiftLeft">NOS</button><button data-key="ArrowDown">ТОРМОЗ</button><button data-key="ArrowUp">ГАЗ</button></div>';
 this.stickEl=root.querySelector<HTMLElement>('#steer-stick')!;this.thumb=this.stickEl.querySelector('i')!;this.buttons=root.querySelector<HTMLElement>('#steer-buttons')!;
 this.setAnalog(localStorage.getItem('ynr-steering')==='analog');
 window.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();this.keys.add(e.code);});
 window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>this.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.clear();});
 root.querySelectorAll<HTMLButtonElement>('button').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,b.dataset.key!);b.classList.add('pressed');};const end=(e:PointerEvent)=>{this.pointers.delete(e.pointerId);if(!Array.from(this.pointers.values()).includes(b.dataset.key!))b.classList.remove('pressed');};b.onpointerup=end;b.onpointercancel=end;b.onlostpointercapture=end;});
 const move=(e:PointerEvent)=>{if(this.stick!==e.pointerId)return;const r=this.stickEl.getBoundingClientRect();const x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.37)));this.steer=Math.abs(x)<.06?0:-x;this.thumb.style.transform='translateX('+x*r.width*.28+'px)';};
 this.stickEl.onpointerdown=e=>{if(this.stick!==null)return;e.preventDefault();this.stick=e.pointerId;this.stickEl.setPointerCapture(e.pointerId);move(e);};this.stickEl.onpointermove=move;const end=(e:PointerEvent)=>{if(this.stick===e.pointerId){this.stick=null;this.steer=0;this.thumb.style.transform='';}};this.stickEl.onpointerup=end;this.stickEl.onpointercancel=end;this.stickEl.onlostpointercapture=end;
 }
 setAnalog(v:boolean){this.analog=v;this.clear();this.stickEl.hidden=!v;this.buttons.hidden=v;localStorage.setItem('ynr-steering',v?'analog':'buttons');}
 toggle(){this.setAnalog(!this.analog);return this.analog;}
 clear(){this.keys.clear();this.pointers.clear();this.stick=null;this.steer=0;if(this.thumb)this.thumb.style.transform='';document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'));}
 sample():Input{const has=(...k:string[])=>k.some(x=>this.keys.has(x)||Array.from(this.pointers.values()).includes(x));const digital=+has('ArrowLeft','KeyA')-+has('ArrowRight','KeyD');return {...neutral(),throttle:+has('ArrowUp','KeyW'),brake:+has('ArrowDown','KeyS'),steer:Math.max(-1,Math.min(1,digital+this.steer)),handbrake:has('Space'),nitro:has('ShiftLeft','ShiftRight'),seq:++this.seq};}
}
