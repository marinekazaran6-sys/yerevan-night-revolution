import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { vehicle } from '../shared/vehicles';
import type { CarState } from '../shared/types';
type Ring = [number,number,number,number,number];
// Сечения кузова: продольная координата, ширина, низ, верх, округление.
function loft(rings:Ring[],w:number,l:number) {
  const p:number[]=[], idx:number[]=[];
  for(const [z,wide,lo,hi,c] of rings) {
    const x=w*wide/2, b=(hi-lo)*c;
    for(const [xx,yy] of [[-x*.77,lo],[x*.77,lo],[x,lo+b],[x,hi-b],[x*.78,hi],[-x*.78,hi],[-x,hi-b],[-x,lo+b]]) p.push(xx,yy,z*l);
  }
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<8;i++){const a=j*8+i,b=j*8+(i+1)%8;idx.push(a,b,b+8,a,b+8,a+8);}
  const end=(rings.length-1)*8;
  for(let i=1;i<7;i++)idx.push(0,i+1,i,end,end+i,end+i+1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const shapes:Record<string,{body:Ring[],roof:Ring[],wing:boolean}> = {
 m4:{body:[[-.50,.83,-.29,.15,.24],[-.44,.99,-.31,.28,.25],[-.29,1.04,-.30,.31,.3],[.12,.97,-.30,.31,.28],[.32,1.03,-.30,.25,.24],[.45,.96,-.29,.15,.24],[.50,.8,-.24,.08,.3]],roof:[[-.34,.72,.23,.28,.15],[-.15,.78,.25,.74,.12],[.09,.77,.26,.72,.12],[.25,.70,.25,.28,.2]],wing:false},
 cls:{body:[[-.50,.87,-.28,.17,.25],[-.42,1,-.31,.28,.25],[-.17,1,-.30,.32,.23],[.2,1,-.30,.29,.22],[.43,.94,-.29,.21,.23],[.50,.81,-.22,.12,.25]],roof:[[-.38,.67,.27,.29,.15],[-.19,.83,.27,.73,.12],[.11,.8,.27,.76,.13],[.29,.71,.27,.30,.2]],wing:false},
 gtr:{body:[[-.50,.88,-.30,.22,.18],[-.42,1.04,-.32,.29,.2],[-.12,1,-.32,.34,.22],[.16,.98,-.32,.30,.22],[.40,1.03,-.31,.23,.24],[.50,.91,-.26,.14,.2]],roof:[[-.32,.78,.28,.32,.12],[-.14,.81,.30,.73,.12],[.08,.79,.30,.74,.15],[.25,.75,.27,.30,.2]],wing:true},
 supra:{body:[[-.50,.82,-.25,.17,.32],[-.41,1.04,-.3,.30,.31],[-.13,.97,-.29,.27,.32],[.15,.93,-.30,.26,.32],[.36,1,-.28,.18,.35],[.5,.79,-.24,.07,.30]],roof:[[-.34,.66,.22,.25,.2],[-.14,.76,.23,.66,.2],[.06,.75,.25,.68,.17],[.28,.69,.22,.26,.25]],wing:true},
 gt3:{body:[[-.50,.84,-.26,.22,.28],[-.38,1.08,-.30,.30,.34],[-.14,.97,-.30,.28,.29],[.10,.92,-.31,.26,.26],[.33,1.02,-.30,.20,.34],[.50,.81,-.25,.08,.3]],roof:[[-.37,.65,.24,.27,.15],[-.17,.76,.25,.66,.2],[.05,.76,.25,.69,.18],[.29,.65,.23,.26,.25]],wing:true},
 evo:{body:[[-.50,.94,-.29,.24,.12],[-.39,1.04,-.31,.32,.16],[-.09,1,-.31,.28,.18],[.20,.91,-.31,.21,.17],[.45,.93,-.30,.08,.15],[.5,.75,-.25,.01,.13]],roof:[[-.30,.71,.25,.29,.15],[-.12,.74,.25,.55,.12],[.06,.70,.24,.57,.12],[.28,.60,.21,.23,.12]],wing:true}
};
export class CarView {
 root=new T.Group(); shell=new T.Group(); wheels:T.Group[]=[];
 paint:T.MeshPhysicalMaterial; glow:T.MeshStandardMaterial;
 private rim:T.MeshStandardMaterial; private stripe:T.Mesh;private roll=0;
 private headlights:T.SpotLight[]=[];private flames:T.Mesh[]=[];
 private previousSpeed=0;
 constructor(public scene:T.Scene,public model:string,color:string,private hero=false){
 const s=vehicle(model), profile=shapes[model]??shapes.m4;
 this.paint=new T.MeshPhysicalMaterial({color,metalness:.72,roughness:.21,clearcoat:1,clearcoatRoughness:.07,envMapIntensity:1.45});
 const glass=new T.MeshPhysicalMaterial({color:0x132432,metalness:.45,roughness:.11,clearcoat:1});
 const trim=new T.MeshStandardMaterial({color:0x11141a,roughness:.44,metalness:.35});
 const chrome=new T.MeshStandardMaterial({color:0xb7bcc6,roughness:.23,metalness:.95});
 this.rim=new T.MeshStandardMaterial({color:0xbfc6ce,metalness:.95,roughness:.28});
 const rubber=new T.MeshStandardMaterial({color:0x141414,roughness:.95});
 const disc=new T.MeshStandardMaterial({color:0x565962,metalness:.85,roughness:.4});
 const caliper=new T.MeshStandardMaterial({color:0xc02c1c,metalness:.35,roughness:.4});
 const light=new T.MeshStandardMaterial({color:0xe1f5ff,emissive:0xb7dfff,emissiveIntensity:3});
 this.glow=new T.MeshStandardMaterial({color:0xff2145,emissive:0xff1030,emissiveIntensity:2});
 const mesh=(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,parent=this.shell)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=hero;o.receiveShadow=hero;parent.add(o);return o;};
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z);
 mesh(loft(profile.body,s.width,s.length),this.paint);mesh(loft(profile.roof,s.width,s.length),glass);
 // Окрашенная крыша и стойки, отдельные бамперы, воздухозаборники и пороги.
 const roofZ=model==='evo'?-.02:-.045, roofY=model==='evo'?.56:model==='supra'||model==='gt3'?.68:.74;
 mesh(loft([[roofZ-.13,.65,roofY-.055,roofY-.015,.25],[roofZ-.10,.73,roofY-.03,roofY+.012,.25],[roofZ+.08,.70,roofY-.03,roofY+.012,.25],[roofZ+.11,.63,roofY-.06,roofY-.015,.25]],s.width,s.length),this.paint);
 for(const side of [-1,1]){
   box(.10,.13,s.length*.57,side*s.width*.48,-.27,0,trim);
   const mirror=mesh(new T.SphereGeometry(.145,12,8),this.paint,side*s.width*.55,.35,s.length*.15);mirror.scale.set(1.2,.52,.8);
   box(.13,.035,.20,side*s.width*.46,.26,-.02,chrome);
   const pillar=box(.045,Math.max(.2,roofY-.27),.10,side*s.width*.36,(roofY+.28)/2,-.10,trim);pillar.rotation.x=-.10;
   const hl=box(model==='evo'?.52:.56,.075,.055,side*s.width*.30,.10,s.length*.484,light);hl.rotation.y=side*.16;
   box(.50,.095,.045,side*s.width*.32,.13,-s.length*.496,this.glow);
   if(model==='gtr'){for(const dx of [0,.27]){const t=mesh(new T.TorusGeometry(.085,.025,8,20),this.glow,side*(s.width*.24+dx),.16,-s.length*.502);t.rotation.y=Math.PI;}}
   box(.42,.12,.05,side*s.width*.32,-.11,s.length*.495,trim);
   const pipe=mesh(new T.CylinderGeometry(.075,.09,.22,12),chrome,side*s.width*.30,-.19,-s.length*.48);pipe.rotation.x=Math.PI/2;
   const flame=mesh(new T.ConeGeometry(.10,.55,10),new T.MeshBasicMaterial({color:0x61dfff,transparent:true,opacity:.85}),side*s.width*.30,-.19,-s.length*.56);flame.rotation.x=-Math.PI/2;flame.visible=false;this.flames.push(flame);
 }
 box(s.width*.86,.10,.25,0,-.25,s.length*.48,trim);box(s.width*.83,.12,.22,0,-.25,-s.length*.48,trim);
 box(s.width*.48,.16,.065,0,-.06,s.length*.505,trim);
 for(let i=0;i<9;i++)box(.025,.14,.017,(i-4)*s.width*.05,-.06,s.length*.513,chrome);
 if(model==='m4'){for(const side of [-1,1])box(.35,.21,.07,side*.19,.03,s.length*.496,trim);}
 box(.37,.12,.025,0,-.025,-s.length*.509,new T.MeshStandardMaterial({color:0xd1d8df,roughness:.6}));
 if(profile.wing){for(const side of [-1,1])box(.07,.30,.13,side*s.width*.27,.39,-s.length*.38,trim);box(s.width*.90,.065,.38,0,.57,-s.length*.38,trim);}
 this.stripe=box(.13,.014,s.length*.32,0,.30,s.length*.24,trim);this.stripe.visible=false;
 // Статические детали объединяются по материалу: меньше draw calls на мобильных.
 const grouped=new Map<T.Material,T.Mesh[]>();
 for(const o of this.shell.children){if(o instanceof T.Mesh && o!==this.stripe&&!this.flames.includes(o)){const m=o.material as T.Material;const list=grouped.get(m)??[];list.push(o);grouped.set(m,list);}}
 for(const [m,items] of grouped){if(items.length<2)continue;const gs=items.map(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();if(g.hasAttribute('uv'))g.deleteAttribute('uv');g.applyMatrix4(o.matrix);return g;});const combined=mergeGeometries(gs);gs.forEach(g=>g.dispose());if(combined){for(const o of items){this.shell.remove(o);o.geometry.dispose();}mesh(combined,m);}}
 this.root.add(this.shell);
 for(const z of [s.length*.32,-s.length*.32])for(const side of [-1,1]){
 const pivot=new T.Group();pivot.position.set(side*s.width*.48,-.44,z);
 const spin=new T.Group();
 const tire=mesh(new T.CylinderGeometry(.34,.34,.235,24),rubber,0,0,0,spin);tire.rotation.z=Math.PI/2;
 const hub=mesh(new T.CylinderGeometry(.235,.235,.245,20),disc,0,0,0,spin);hub.rotation.z=Math.PI/2;
 const outer=mesh(new T.TorusGeometry(.231,.022,8,24),this.rim,side*.126,0,0,spin);outer.rotation.y=Math.PI/2;
 const gs:T.BufferGeometry[]=[];for(let i=0;i<10;i++){const g=new T.BoxGeometry(.022,.18,.032);g.translate(side*.129,.115,0);g.rotateX(i*Math.PI/5);gs.push(g);}
 const spokes=mergeGeometries(gs);gs.forEach(g=>g.dispose());if(spokes)mesh(spokes,this.rim,0,0,0,spin);
 const cap=mesh(new T.CylinderGeometry(.065,.065,.022,12),chrome,side*.135,0,0,spin);cap.rotation.z=Math.PI/2;
 pivot.add(spin);mesh(new T.BoxGeometry(.028,.105,.08),caliper,side*.104,.15,.06,pivot);
 this.root.add(pivot);this.wheels.push(pivot);
 }
 if(hero){for(const side of [-1,1]){const lamp=new T.SpotLight(0xc2e4ff,85,44,.32,.72,1.4);lamp.position.set(side*s.width*.30,.13,s.length*.48);lamp.target.position.set(side*.8,-.7,18);this.root.add(lamp,lamp.target);this.headlights.push(lamp);}}
 scene.add(this.root);
 }
 tune(wheels:string,vinyl:boolean){this.rim.color.set(wheels);this.stripe.visible=vinyl;}
 setNight(n:boolean){this.headlights.forEach(l=>l.visible=n);}
 async loadGLB(url:string){const gltf=await new GLTFLoader().loadAsync(url),model=gltf.scene;const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());const f=vehicle(this.model).length/Math.max(size.z,.01);model.scale.setScalar(f);model.position.copy(center.multiplyScalar(-f));model.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});this.shell.visible=false;this.wheels.forEach(w=>w.visible=false);this.root.add(model);}
 update(s:CarState,dt:number){this.root.position.set(s.position.x,s.position.y,s.position.z);this.root.quaternion.set(s.rotation.x,s.rotation.y,s.rotation.z,s.rotation.w);const f=2*(s.rotation.x*s.rotation.z+s.rotation.w*s.rotation.y)*s.velocity.x+(1-2*(s.rotation.x*s.rotation.x+s.rotation.y*s.rotation.y))*s.velocity.z;this.roll+=f/.34*dt;this.wheels.forEach((w,i)=>{w.rotation.y=i<2?s.steer:0;w.children[0].rotation.x=this.roll;});if(this.paint.color.getHexString()!==s.color.slice(1).toLowerCase())this.paint.color.set(s.color);const braking=this.previousSpeed-s.speed>dt*12;this.previousSpeed=s.speed;this.glow.emissiveIntensity=braking?5:2;this.flames.forEach(o=>{o.visible=s.boosting;o.scale.y=.65+Math.random()*.65;});}
 dispose(){this.scene.remove(this.root);const mats=new Set<T.Material>();this.root.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});mats.forEach(m=>m.dispose());this.headlights.forEach(l=>l.dispose());}
}
