import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { BusinessKind } from './systems';

type Branch = { kind: BusinessKind; label: string; x: number; z: number; color: string };
const branches: Branch[] = [
  { kind: 'supermarket', label: 'SUPERMARKT', x: 224, z: 0, color: '#78b879' },
  { kind: 'restaurant', label: 'RESTAURANT', x: 270, z: 0, color: '#d58a55' },
  { kind: 'waste', label: 'MÜLLBETRIEB', x: 316, z: 0, color: '#7d9bb4' },
];
const box = (w:number,h:number,d:number,mat:THREE.Material,x:number,y:number,z:number) => { const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m; };
export function createBusinessWorlds(scene:THREE.Scene, physics:RAPIER.World) {
  const entrances:THREE.Group[]=[]; const interiors=new Map<BusinessKind,THREE.Group>();
  const floorMat=new THREE.MeshStandardMaterial({color:'#aaa69c',roughness:.92}), wallMat=new THREE.MeshStandardMaterial({color:'#e4dfd3',roughness:.9}), dark=new THREE.MeshStandardMaterial({color:'#343b42',roughness:.75}), wood=new THREE.MeshStandardMaterial({color:'#795338',roughness:.85}), green=new THREE.MeshStandardMaterial({color:'#4c8a55',roughness:.8}), steel=new THREE.MeshStandardMaterial({color:'#8a969d',metalness:.55,roughness:.4});
  const staticBox=(x:number,z:number,hx:number,hz:number,h:number=4)=>physics.createCollider(RAPIER.ColliderDesc.cuboid(hx,h/2,hz).setTranslation(x,h/2,z));
  for(const [i,b] of branches.entries()){
    const signMat=new THREE.MeshStandardMaterial({color:b.color,emissive:b.color,emissiveIntensity:.3});
    const marker=new THREE.Group();marker.position.set(45+i*25,0,72);marker.userData.branch=b.kind;
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.7,.16,10,40),signMat);ring.position.y=1.8;marker.add(ring);
    const post=box(.22,2.1,.22,dark,0,1,0);marker.add(post);
    const plate=box(5,1.1,.25,signMat,0,3.2,0);marker.add(plate);
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#111923';ctx.fillRect(0,0,512,128);ctx.fillStyle='#fff';ctx.font='bold 46px sans-serif';ctx.textAlign='center';ctx.fillText(b.label,256,82);const tex=new THREE.CanvasTexture(canvas);const text=new THREE.Mesh(new THREE.PlaneGeometry(4.7,.95),new THREE.MeshBasicMaterial({map:tex,transparent:true}));text.position.set(0,3.2,.14);marker.add(text);scene.add(marker);entrances.push(marker);
    const room=new THREE.Group();room.visible=false;room.position.set(b.x,0,b.z);scene.add(room);interiors.set(b.kind,room);
    const floor=box(24,.3,18,floorMat,0,-.15,0);room.add(floor);
    for(const [x,z,w,d] of [[0,-9,24,.35],[0,9,24,.35],[-12,0,.35,18],[12,0,.35,18]] as number[][])room.add(box(w,4,d,wallMat,x,2,z));
    room.add(box(5,1,.25,signMat,0,3.3,-8.7));
    const door=box(2.4,2.8,.2,dark,0,1.4,8.85);room.add(door);
    // Interior fixtures differ by branch and are physical visual props.
    if(b.kind==='supermarket'){
      for(let row=0;row<3;row++)for(let col=0;col<4;col++){const x=-8+col*5.2,z=-4+row*3.5;room.add(box(3.2,2.2,.85,wood,x,1.1,z));for(let level=0;level<3;level++)room.add(box(3,.08,.92,steel,x,.45+level*.68,z));for(let k=0;k<6;k++){const color=['#d66b50','#e0bd5a','#6a9cba','#7aa36d'][k%4];room.add(box(.28,.42,.3,new THREE.MeshStandardMaterial({color}),x-1.25+(k%3)*1.1,.72+(k%2)*.65,z-.12));}}
      room.add(box(3,.95,1.2,dark,7,.48,6));room.add(box(3,.12,1.2,steel,7,1,6));
    } else if(b.kind==='restaurant'){
      for(let row=0;row<2;row++)for(let col=0;col<3;col++){const x=-7+col*6,z=-2+row*7;room.add(box(2.3,.16,1.6,wood,x,.95,z));for(const dx of [-.8,.8])for(const dz of [-.55,.55])room.add(box(.16,.85,.16,dark,x+dx,.45,z+dz));}
      room.add(box(7,1.1,3,steel,-7,.55,-6));room.add(box(6,.15,2.5,dark,-7,1.2,-6));for(let i=0;i<3;i++)room.add(box(1.3,.8,1.1,green,-9+i*2,-0+1.6,-6));room.add(box(3,1.1,2.4,wood,7,.55,-6));
    } else {
      for(let i=0;i<4;i++){const x=-8+i*5.2;room.add(box(2.4,1.8,1.5,green,x,.9,-3));room.add(box(2.2,.18,1.4,dark,x,1.85,-3));}
      room.add(box(7,2.3,3,steel,-6,1.15,5));room.add(box(5,.25,2.5,dark,-6,2.4,5));room.add(box(2,2,2,green,5,1,5));room.add(box(2,.2,2,steel,5,2.1,5));
    }
    room.userData.kind=b.kind;room.userData.entry={x:45+i*25,z:72};room.userData.exit={x:45+i*25,z:72};
    staticBox(b.x,b.z,12,9,.3);staticBox(b.x,b.z-9,12,.2,4);staticBox(b.x,b.z+9,12,.2,4);staticBox(b.x-12,b.z,.2,9,4);staticBox(b.x+12,b.z,.2,9,4);
  }
  let active:BusinessKind|null=null;
  return {
    entrances,
    get active(){return active;},
    nearby(x:number,z:number){return entrances.find(g=>Math.hypot(g.position.x-x,g.position.z-z)<3.5)||null;},
    enter(kind:BusinessKind){if(active)return;active=kind;for(const [k,g] of interiors)g.visible=k===kind;const b=branches.find(x=>x.kind===kind)!;return {x:b.x,z:b.z+5};},
    exit(){if(!active)return null;const room=interiors.get(active)!;room.visible=false;active=null;const b=branches.find(x=>x.kind===room.userData.kind)!;return {x:b.x,z:b.z+5};},
    dispose(){for(const g of entrances)scene.remove(g);for(const g of interiors.values())scene.remove(g);}
  };
}

export function createVehicle(scene:THREE.Scene){
  const root=new THREE.Group();const bodyMat=new THREE.MeshStandardMaterial({color:'#3e7294',metalness:.35,roughness:.48});
  root.add(box(2.1,.65,4.1,bodyMat,0,.75,0));root.add(box(1.65,.85,2.1,new THREE.MeshStandardMaterial({color:'#9fb7c3',metalness:.2,roughness:.2,transparent:true,opacity:.75}),0,1.42,-.25));
  const wheelMat=new THREE.MeshStandardMaterial({color:'#17191c',roughness:1});const wheels:THREE.Mesh[]=[];for(const x of [-1.05,1.05])for(const z of [-1.35,1.35]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.22,16),wheelMat);w.rotation.z=Math.PI/2;w.position.set(x,.43,z);w.castShadow=true;root.add(w);wheels.push(w)}
  root.position.set(9,0,17);scene.add(root);let fuel=100,speed=0,wear=100;let occupied=false;
  return {root,wheels,get fuel(){return fuel},get speed(){return speed},get wear(){return wear},get occupied(){return occupied},near(x:number,z:number){return Math.hypot(root.position.x-x,root.position.z-z)<3.4},enter(){occupied=true;return true},exit(){occupied=false;speed=0},drive(dt:number,forward:number,steer:number){if(!occupied)return;const throttle=forward;speed+=throttle*dt*9;speed*=Math.pow(.985,dt*60);speed=Math.max(-7,Math.min(18,speed));if(fuel>0){root.rotation.y+=steer*dt*(.55+Math.abs(speed)*.045)*Math.sign(speed||1);root.position.x+=Math.sin(root.rotation.y)*speed*dt;root.position.z+=Math.cos(root.rotation.y)*speed*dt;fuel=Math.max(0,fuel-Math.abs(speed)*dt*.0025)}else speed*=.96;for(const w of wheels)w.rotation.x+=speed*dt*1.8;if(Math.abs(speed)>13)wear=Math.max(0,wear-dt*.03)},refuel(amount:number){if(!Number.isFinite(amount)||amount<=0||fuel>=100)return false;fuel=Math.min(100,fuel+amount);return true},repair(){wear=100;speed=0}};
}
