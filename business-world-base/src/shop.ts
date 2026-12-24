import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {state,save,arrive,shelve} from './economy';
export const IN=600;
const colors=[0xc0392b,0xc98a3d,0xecf0f1,0xf1c40f];
export function buildShop(scene:THREE.Scene,phys:RAPIER.World,hero:THREE.Object3D){
 const box=(w:number,h:number,d:number,c:number,x:number,y:number,z:number,solid=true,p:THREE.Object3D=scene)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);
  if(solid)phys.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));return m};
 box(16,.2,14,0x8d8478,IN,-.1,0);
 for(const [w,d,x,z] of [[16,.3,0,-7],[16,.3,0,7],[.3,14,-8,0],[.3,14,8,0]])box(w,3.2,d,0xd8d2c4,IN+x,1.6,z);
 box(1.6,2.4,.1,0x5b3a22,IN,1.2,6.8,false);
 box(1.6,1,.8,0x34495e,IN-6,.5,4);box(.8,.6,.1,0x1abc9c,IN-6,1.35,4,false); // Bestellterminal
 box(2.4,1,.9,0x7f5539,IN+4,.5,3.5); // Kasse
 const light=new THREE.PointLight(0xfff1d6,60,25);light.position.set(IN,3,0);scene.add(light);
 const shelves=colors.map((c,i)=>{const x=IN-4.5+i*3;box(2.2,1.6,.7,0x6b6b6b,x,.8,-2);
  const goods=Array.from({length:40},(_,n)=>box(.17,.25,.17,c,x-.95+(n%10)*.21,1.73,-2.24+(n/10|0)*.16,false));return{x,z:-2,goods}});
 const stacks=colors.map((c,i)=>{const x=IN-4.5+i*3;return{x,z:-5.8,boxes:Array.from({length:8},(_,n)=>box(.7,.45,.6,c,x+(n%2?.4:-.4),.23+(n/2|0)*.46,-5.8,false))}});
 const truck=new THREE.Group();box(2,1.8,3.4,0xecf0f1,0,1.4,-.7,false,truck);box(2,1.3,1.3,0x2e6da4,0,1.15,1.7,false,truck);
 for(const x of[-1,1])for(const z of[-1.8,1.6]){const w=box(.3,.8,.8,0x111111,x,.4,z,false,truck);w.castShadow=true}
 truck.visible=false;scene.add(truck);
 let carry:number|null=null,held:THREE.Mesh|null=null,t=0;
 const drop=()=>{if(held)hero.remove(held);held=null;carry=null};
 const near=(p:{x:number;z:number},x:number,z:number,r=1.6)=>Math.hypot(p.x-x,p.z-z)<r;
 return{drop,get carry(){return carry},
  update(dt:number){
   if(state.orders.length){t+=dt;truck.visible=true;truck.position.set(19,0,-40+Math.min(1,t/10)*32);if(t>12){arrive();t=0}}else{truck.visible=false;t=0}
   shelves.forEach((s,i)=>s.goods.forEach((g,n)=>g.visible=n<state.items[i].stock));
   stacks.forEach((s,i)=>s.boxes.forEach((b,n)=>b.visible=n<state.boxes[i]-(carry===i?1:0)))},
  target(p:{x:number;z:number}):{text:string;act:()=>void}|null{
   if(near(p,IN,6.5))return{text:'E: Laden verlassen',act:()=>{}};
   if(carry!==null){const i=carry,s=shelves[i];return near(p,s.x,s.z,1.8)?{text:'E: '+state.items[i].name+' einräumen',act:()=>{shelve(i);drop();save()}}:{text:'Trage '+state.items[i].name+' zum passenden Regal · G: zurück ins Lager',act:()=>{}}}
   if(near(p,IN-6,4))return{text:'E: Waren bestellen / Preise',act:()=>{}};
   const i=stacks.findIndex((s,i)=>state.boxes[i]>0&&near(p,s.x,s.z));
   return i<0?null:{text:'E: '+state.items[i].name+'-Karton aufheben',act:()=>{carry=i;held=box(.7,.45,.6,colors[i],0,0,0,false,hero);
    const k=1/hero.scale.x;held.scale.setScalar(k);held.position.set(0,1*k,.55*k)}}}}}
