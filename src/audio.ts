import type { CarState, Input } from '../shared/types';
// Синтез звука мотора и шин без внешних аудиофайлов.
export class DriveAudio {
 private ctx?:AudioContext; private master?:GainNode; private motor?:OscillatorNode;private overtone?:OscillatorNode;private motorGain?:GainNode;private filter?:BiquadFilterNode;private skid?:GainNode;private boost?:GainNode; private enabled=true;
 constructor(){this.enabled=localStorage.getItem('ynr-sound')!=='off';}
 async unlock(){if(!this.ctx){const c=this.ctx=new AudioContext();const out=this.master=c.createGain();out.gain.value=this.enabled?.23:0;out.connect(c.destination);
 const filter=this.filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=460;filter.Q.value=.8;const gain=this.motorGain=c.createGain();gain.gain.value=0;gain.connect(filter).connect(out);
 this.motor=c.createOscillator();this.motor.type='sawtooth';this.motor.frequency.value=35;this.motor.connect(gain);this.motor.start();
 this.overtone=c.createOscillator();this.overtone.type='triangle';this.overtone.frequency.value=70;const g=c.createGain();g.gain.value=.4;this.overtone.connect(g).connect(gain);this.overtone.start();
 const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate),samples=buffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 const noise=c.createBufferSource();noise.buffer=buffer;noise.loop=true;const tire=c.createBiquadFilter();tire.type='bandpass';tire.frequency.value=1300;tire.Q.value=.9;this.skid=c.createGain();this.skid.gain.value=0;noise.connect(tire).connect(this.skid).connect(out);
 const hiss=c.createBiquadFilter();hiss.type='highpass';hiss.frequency.value=3100;this.boost=c.createGain();this.boost.gain.value=0;noise.connect(hiss).connect(this.boost).connect(out);noise.start();}
 if(this.ctx.state==='suspended')await this.ctx.resume();}
 toggle(){this.enabled=!this.enabled;localStorage.setItem('ynr-sound',this.enabled?'on':'off');if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.enabled?.23:0,this.ctx.currentTime,.05);return this.enabled;}
 update(s:CarState,input:Input,playing:boolean){if(!this.ctx||!this.motor||!this.overtone||!this.motorGain||!this.filter||!this.skid||!this.boost)return;const t=this.ctx.currentTime;const gear=Math.min(6,Math.floor(s.speed/48)+1),rpm=950+Math.min(1,(s.speed-(gear-1)*48)/48)*5300+input.throttle*450;const hz=rpm/60*2;this.motor.frequency.setTargetAtTime(hz,t,.08);this.overtone.frequency.setTargetAtTime(hz*2,t,.08);this.filter.frequency.setTargetAtTime(220+rpm*.19,t,.1);this.motorGain.gain.setTargetAtTime(playing?.11+input.throttle*.16:0,t,.1);this.skid.gain.setTargetAtTime(playing?Math.min(.38,s.drift*.45)*Math.min(1,s.speed/45):0,t,.09);this.boost.gain.setTargetAtTime(playing&&s.boosting?.16:0,t,.1);}
}
