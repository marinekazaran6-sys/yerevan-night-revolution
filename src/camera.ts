import * as T from 'three';
import type { CarState } from '../shared/types';
import { blocks } from '../shared/world';
const obstacles=blocks.map(b=>new T.Box3(new T.Vector3(b.x-b.w/2-.35,0,b.z-b.d/2-.35),new T.Vector3(b.x+b.w/2+.35,b.h+.35,b.z+b.d/2+.35)));
export class ChaseCamera{
 cockpit=false;near=false;private target=new T.Vector3();private first=true;private angle=0;private ray=new T.Ray();private hit=new T.Vector3();
 constructor(private camera:T.PerspectiveCamera){}
 cycle(){if(!this.cockpit&&!this.near){this.near=true;}else if(this.near){this.near=false;this.cockpit=true;}else{this.cockpit=false;}this.first=true;return this.cockpit?'КОКПИТ':this.near?'БЛИЖНЯЯ':'ДАЛЬНЯЯ';}
 reset(){this.first=true;}
 preview(s:CarState,dt:number){this.angle+=dt*.28;const p=new T.Vector3(s.position.x,s.position.y+.35,s.position.z),eye=p.clone().add(new T.Vector3(Math.sin(this.angle)*7,2.1,Math.cos(this.angle)*7));const right=new T.Vector3().crossVectors(p.clone().sub(eye).normalize(),new T.Vector3(0,1,0));const look=p.clone().addScaledVector(right,innerWidth>innerHeight?-2.3:0);this.camera.position.copy(eye);this.camera.lookAt(look);this.camera.fov=48;this.camera.updateProjectionMatrix();this.first=true;}
 update(s:CarState,dt:number){const p=new T.Vector3(s.position.x,s.position.y,s.position.z),q=new T.Quaternion(s.rotation.x,s.rotation.y,s.rotation.z,s.rotation.w);const f=new T.Vector3(0,0,1).applyQuaternion(q),level=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(f.x,f.z));
 const offset=new T.Vector3(0,this.cockpit?.65:this.near?2.5:3.8,this.cockpit?.25:-(this.near?5.2:8.7)-s.speed*.009).applyQuaternion(this.cockpit?q:level);const eye=p.clone().add(offset);
 const look=p.clone().add(new T.Vector3(0,this.cockpit?.6:1.1,12).applyQuaternion(this.cockpit?q:level));
 const pivot=p.clone().add(new T.Vector3(0,1,0));
 if(!this.cockpit){const dir=eye.clone().sub(pivot);let distance=dir.length();this.ray.set(pivot,dir.normalize());for(const b of obstacles){if(this.ray.intersectBox(b,this.hit)){const d=this.hit.distanceTo(pivot);if(d>.1&&d<distance)distance=Math.max(.65,d-.25);}}eye.copy(pivot).addScaledVector(dir,distance);}
 const k=this.first?1:1-Math.exp(-dt*(this.cockpit?22:8));this.first=false;this.camera.position.lerp(eye,k);this.target.lerp(look,k);this.camera.lookAt(this.target);this.camera.fov+=((this.cockpit?76:62)+s.speed*.035-this.camera.fov)*k;this.camera.updateProjectionMatrix();}
}
