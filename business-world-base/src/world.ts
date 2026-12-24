import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Sky} from 'three/examples/jsm/objects/Sky.js';
const loader=new GLTFLoader();
export const load=(f:string)=>loader.loadAsync('/assets/'+f);
export function fit(o:THREE.Object3D,h:number){const b=new THREE.Box3().setFromObject(o);o.scale.multiplyScalar(h/(b.max.y-b.min.y));o.traverse((m:any)=>{if(m.isMesh)m.castShadow=true});return o}
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=(a:any[])=>a[rnd()*a.length|0],PI=Math.PI,V=THREE.Vector3,M4=THREE.Matrix4;
type G=CanvasRenderingContext2D;
function canvas(draw:(g:G)=>void){const c=document.createElement('canvas');c.width=c.height=512;draw(c.getContext('2d')!);return c}
function tex(c:HTMLCanvasElement,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
function bump(c:HTMLCanvasElement,k:number){const d=c.getContext('2d')!.getImageData(0,0,512,512).data,h=(x:number,y:number)=>d[(((y+512)%512)*512+(x+512)%512)*4]/255;
 return tex(canvas(g=>{const o=g.createImageData(512,512);for(let y=0;y<512;y++)for(let x=0;x<512;x++){const n=new V((h(x-1,y)-h(x+1,y))*k,(h(x,y+1)-h(x,y-1))*k,1).normalize(),i=(y*512+x)*4;o.data.set([n.x*127+128,n.y*127+128,n.z*127+128,255],i)}g.putImageData(o,0,0)}),false)}
const speck=(g:G,base:string,cols:string[],n=9000,s=4)=>{g.fillStyle=base;g.fillRect(0,0,512,512);for(let i=0;i<n;i++){g.fillStyle=pick(cols);g.fillRect(rnd()*512,rnd()*512,1+rnd()*s,1+rnd()*s)}};
function mat(draw:(g:G)=>void,k=2,o:any={}){const c=canvas(draw);return new THREE.MeshStandardMaterial({map:tex(c),normalMap:bump(c,k),roughness:.9,...o})}
const bricks=(g:G)=>{speck(g,'#b5ab9a',['#a89e8d']);for(let r=0;r<16;r++)for(let x=-64;x<512;x+=64){g.fillStyle=pick(['#8e4a38','#9a5540','#7f4234','#a2604a']);g.fillRect(x+(r%2)*32+3,r*32+3,59,27)}};
const tiles=(a:string[])=>(g:G)=>{speck(g,'#2c1c18',['#241612']);for(let r=0;r<16;r++)for(let x=-32;x<512;x+=32){g.fillStyle=pick(a);g.beginPath();g.roundRect(x+(r%2)*16+1,r*32,30,31,[0,0,14,14]);g.fill()}};
const cobble=(g:G)=>{speck(g,'#55514a',['#45423c']);for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.fillStyle=pick(['#8d877d','#9a948a','#7b766d','#a39c90']);g.beginPath();g.ellipse(x*32+16+rnd()*6-3,y*32+16+rnd()*6-3,14,12+rnd()*3,rnd(),0,7);g.fill()}};
export async function buildWorld(scene:THREE.Scene,phys:RAPIER.World,renderer:THREE.WebGLRenderer){
 const plaster=mat(g=>speck(g,'#e9e2d2',['#ded6c4','#f1ebde','#d5ccb8']),.6),tint=(c:string)=>{const m=plaster.clone();m.color.set(c);return m};
 const walls=[plaster,tint('#e8c58f'),tint('#c9d3c1'),tint('#d9a892'),mat(bricks,3)];
 const roofs=[mat(tiles(['#8d3f2c','#9c4a33','#7c3526','#a4563c']),3),mat(tiles(['#3d4248','#4a5057','#33383d']),3,{roughness:.7})];
 const stone=mat(cobble,4),wood=mat(g=>{speck(g,'#5a3b24',['#4a2f1c','#6b482d'],2000);for(let i=0;i<400;i++){g.fillStyle=pick(['#3f2817','#70492c']);g.fillRect(rnd()*512,rnd()*512,2,60)}}),
  metal=new THREE.MeshStandardMaterial({color:'#5d666d',metalness:.7,roughness:.45}),white=new THREE.MeshStandardMaterial({color:'#e6e1d6',roughness:.6}),
  cloth=new THREE.MeshStandardMaterial({color:'#7c2f2b',roughness:1}),glass=new THREE.MeshStandardMaterial({color:'#1d2b36',metalness:.9,roughness:.08,emissive:'#ffb95e',emissiveIntensity:0}),
  lamp=new THREE.MeshStandardMaterial({color:'#fff2cc',emissive:'#ffcf7a',emissiveIntensity:0}),
  asphalt=mat(g=>speck(g,'#4b4b4d',['#404042','#57575a','#626265'],20000,3),1.5),dirt=mat(g=>speck(g,'#8a6f4d',['#7a6142','#9b805c','#6e573b']),2),crop=mat(g=>{speck(g,'#a9893f',['#8f7234','#c2a352']);g.fillStyle='#6d5530';for(let x=0;x<512;x+=48)g.fillRect(x,0,12,512)},3);
 const bins=new Map<THREE.Material,THREE.BufferGeometry[]>();
 function part(m:THREE.Material,geo:THREE.BufferGeometry,x:number,y:number,z:number,T=new M4(),rx=0){const g=geo.index?geo.toNonIndexed():geo;g.rotateX(rx);g.translate(x,y,z);
  const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));b>=a&&b>=c?u.setXY(i,p.getX(i)/2,p.getZ(i)/2):u.setXY(i,(a>c?p.getZ(i):p.getX(i))/2,p.getY(i)/2)}
  g.applyMatrix4(T);if(!bins.has(m))bins.set(m,[]);bins.get(m)!.push(g)}
 const box=(m:THREE.Material,w:number,h:number,d:number,x:number,y:number,z:number,T?:THREE.Matrix4,rx=0)=>part(m,new THREE.BoxGeometry(w,h,d),x,y,z,T,rx);
 const solid=(x:number,z:number,hx:number,hz:number,h=4)=>phys.createCollider(RAPIER.ColliderDesc.cuboid(hx,h/2,hz).setTranslation(x,h/2,z));
 function sign(text:string,x:number,y:number,z:number,ry=0){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d')!,draw=(t:string)=>{g.fillStyle='#22302a';g.fillRect(0,0,512,96);g.fillStyle='#e8d9a8';g.font='600 46px Georgia';g.textAlign='center';g.fillText(t,256,62,490)};draw(text);
  const s=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.64),new THREE.MeshStandardMaterial({map:tex(c)}));s.position.set(x,y,z);s.rotation.y=ry;scene.add(s);return(t:string)=>{draw(t);s.material.map!.needsUpdate=true}}
 let own=(_t:string)=>{};
 function building(x:number,z:number,w:number,d:number,f:number,ry=0,o:{name?:string,hall?:boolean,timber?:boolean,wall?:THREE.Material}={}){
  const T=new M4().makeRotationY(ry).setPosition(x,0,z),H=f*3,top=.5+H,wall=o.wall||pick(walls),roof=pick(roofs);
  box(stone,w+.2,.5,d+.2,0,.25,0,T);box(wall,w,H,d,0,.5+H/2,0,T);
  if(o.hall){box(metal,w+.6,.35,d+.6,0,top+.17,0,T);box(metal,4,3.6,.2,0,2.3,d/2+.05,T)}else{
   const rh=d*.38,a=Math.atan2(rh,d/2),L=(d/2+.5)/Math.cos(a),s=new THREE.Shape([new THREE.Vector2(-d/2,0),new THREE.Vector2(d/2,0),new THREE.Vector2(0,rh)]);
   part(wall,new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false}).translate(0,0,-w/2).rotateY(PI/2),0,top,0,T);
   for(const k of[-1,1]){box(roofs.includes(roof)?roof:roofs[0],w+.8,.16,L,0,top+rh-L/2*Math.sin(a)+.1,k*L/2*Math.cos(a),T,k*a);box(metal,w+.8,.12,.14,0,top+rh-L*Math.sin(a)+.02,k*L*Math.cos(a),T)}
   box(walls[4],.7,1.8,.7,w*.28,top+rh*.8,-d*.15,T)}
  for(const [q,off,span] of[[0,d/2,w],[PI,d/2,w],[PI/2,w/2,d],[-PI/2,w/2,d]]){const F=T.clone().multiply(new M4().makeRotationY(q)),n=Math.max(1,Math.floor(span/2.5));
   if(o.timber){for(let i=0;i<=f;i++)box(wood,span,.18,.08,0,.5+i*3,off+.02,F);for(let k=0;k<=n;k++)box(wood,.16,H,.08,k*span/n-span/2,.5+H/2,off+.02,F)}
   for(let i=0;i<f;i++)for(let k=0;k<n;k++){const px=(k+.5)*span/n-span/2,y=2.1+i*3;if(q==0&&i==0&&(o.hall||Math.abs(px)<1.5))continue;
    box(white,1.15,1.45,.1,px,y,off+.04,F);box(glass,.95,1.25,.06,px,y,off+.08,F);box(white,.06,1.25,.04,px,y,off+.12,F);box(white,.95,.06,.04,px,y+.15,off+.12,F);box(stone,1.35,.12,.25,px,y-.8,off+.1,F)}}
  if(!o.hall){box(white,1.5,2.55,.1,0,1.77,d/2+.04,T);box(wood,1.2,2.35,.12,0,1.68,d/2+.08,T);box(metal,.08,.08,.1,.4,1.6,d/2+.18,T);box(stone,2,.2,1,0,.1,d/2+.5,T)}
  if(o.name){box(cloth,3.8,.08,1.3,0,3.15,d/2+.65,T,.3);const p=new V(0,3.75,d/2+.2).applyMatrix4(T);const set=sign(o.name,p.x,p.y,p.z,ry);if(o.name==='DEIN LADEN')own=set}
  else if(f>1&&rnd()<.5){box(stone,3,.15,1,0,3.5,d/2+.5,T);for(let i=-1.45;i<1.5;i+=.29)box(metal,.04,.9,.04,i,4,d/2+.95,T);box(metal,3,.06,.06,0,4.45,d/2+.95,T)}
  const c=Math.abs(Math.cos(ry))>.5;solid(x,z,(c?w:d)/2,(c?d:w)/2,top)}
 // Zentrum
 building(15,-13,9,8,2,0,{name:'DEIN LADEN',timber:true,wall:plaster});building(-14,-13,10,8,2,0,{name:'CAFÉ',wall:walls[1]});building(-28,-14,11,9,3,0,{name:'RATHAUS',wall:walls[4]});
 building(28,-13,11,9,1,0,{name:'SUPERMARKT'});building(-15,14,11,8,2,PI,{name:'GASTHAUS',timber:true,wall:plaster});building(16,14,9,8,2,PI,{name:'WERKSTATT'});building(30,14,8,8,3,PI,{name:'BÜRO'});building(-31,14,9,8,2,PI);
 // Wohngebiet, Gewerbe
 for(let x=-42;x<=58;x+=14)if(Math.abs(x)>6){building(x,39,7+rnd()*2,7,1+(rnd()*2|0),0,{timber:rnd()<.3});building(x,58,7+rnd()*2,7,1+(rnd()*2|0),PI)}
 for(const x of[24,48,72,96]){building(x,-62,17,13,2,0,{hall:true,wall:x%48?walls[4]:walls[2]});for(let i=0;i<5;i++)box(wood,1.1,1.1,1.1,x-7+i*1.3,.55,-53);solid(x-4.4,-53,3.2,.6,1.1)}
 sign('GROSSHANDEL & LAGER',24,6.3,-55.4);
 // Wege, Platz, Felder, Grundstücke
 box(asphalt,230,.04,7,0,.02,0);box(asphalt,6,.05,170,0,.025,0);box(asphalt,135,.04,5,8,.02,48.5);box(asphalt,95,.04,6,58,.02,-47);
 for(const z of[-4.6,4.6])box(stone,110,.08,2.2,0,.04,z);box(stone,24,.09,16,-15,.045,-1);box(stone,24,.09,16,15,.045,-1);
 for(let i=0;i<4;i++)box(i%2?dirt:crop,22,.06,26,-30+i*25,.03,86);
 for(const x of[52,74,96]){box(dirt,18,.05,16,x,.025,24);for(let k=-9;k<=9;k+=3)for(const z of[16,32])box(wood,.15,1,.15,x+k,.5,z);for(const z of[16,32])box(wood,18,.1,.08,x,.8,z);sign('FREIES GRUNDSTÜCK',x,1.5,16,PI)}
 // Markt, Bänke, Brunnen, Laternen
 for(const x of[-22,-17,22]){box(wood,3,1,1.4,x,.5,6.8);for(const k of[-1.4,1.4])box(wood,.1,2.6,.1,x+k,1.3,6.8);box(x%2?cloth:white,3.4,.1,2,x,2.65,6.8,undefined,-.15);solid(x,6.8,1.6,.8,1)}
 for(const x of[-20,-8,8,20]){box(wood,2,.12,.6,x,.55,-5);box(wood,2,.5,.08,x,.95,-5.3);for(const k of[-.8,.8])box(metal,.1,.55,.5,x+k,.28,-5);solid(x,-5,1,.35,.8)}
 part(stone,new THREE.CylinderGeometry(2.2,2.4,.7,32),-10,.35,6.5);part(stone,new THREE.CylinderGeometry(.3,.45,2.2,12),-10,1.4,6.5);solid(-10,6.5,1.8,1.8,.7);
 for(let x=-49;x<=104;x+=17)for(const z of[-3.9,3.9]){if(Math.abs(x)<4)continue;part(metal,new THREE.CylinderGeometry(.07,.11,4,8),x,2,z);part(lamp,new THREE.SphereGeometry(.24,12,8),x,4.15,z);solid(x,z,.12,.12)}
 const lights=[-24,-6,9,24].map(x=>{const l=new THREE.PointLight('#ffc476',0,22);l.position.set(x,4,0);scene.add(l);return l});
 // Fluss und Brücke
 const water=new THREE.Mesh(new THREE.PlaneGeometry(10,260),new THREE.MeshStandardMaterial({color:'#24505c',metalness:.6,roughness:.12,normalMap:bump(canvas(g=>{for(let i=0;i<900;i++){const v=rnd()*255|0;g.fillStyle=`rgba(${v},${v},${v},.25)`;g.beginPath();g.ellipse(rnd()*512,rnd()*512,30,9,0,0,7);g.fill()}}),2)}));
 water.material.normalMap!.repeat.set(2,30);water.rotation.x=-PI/2;water.position.set(-60,.07,0);scene.add(water);
 for(const k of[-1,1]){for(const x of[-65.3,-54.7])box(stone,.8,.45,126,x,.2,k*67);solid(-60,k*67,5.5,63,2);box(wood,13,1,.15,-60,.9,k*3.7);solid(-60,k*3.7,6.5,.1,2)}box(wood,13,.14,7.4,-60,.1,0);
 for(const s of[-1,1]){solid(s*118,0,1,120,8);solid(0,s*108,120,1,8)}solid(0,0,0,0,0);phys.createCollider(RAPIER.ColliderDesc.cuboid(130,.5,130).setTranslation(0,-.5,0));
 for(const [m,list] of bins){const mesh=new THREE.Mesh(mergeGeometries(list),m);mesh.castShadow=m!==asphalt;mesh.receiveShadow=true;scene.add(mesh)}
 // Gelände
 const land=new THREE.PlaneGeometry(600,600,150,150).rotateX(-PI/2),P=land.attributes.position,col:number[]=[];
 for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),r=Math.max(Math.abs(x),Math.abs(z));P.setY(i,r>122&&Math.abs(x+60)>14?(r-122)/100*(14+10*Math.sin(x*.031)+8*Math.cos(z*.043)):-.01);const v=.82+.14*Math.sin(x*.07)*Math.cos(z*.053)+rnd()*.1;col.push(v,v,v*.95)}
 land.setAttribute('color',new THREE.Float32BufferAttribute(col,3));land.computeVertexNormals();
 const gm=mat(g=>speck(g,'#55682f',['#47592a','#687c3a','#76803f','#3f5226'],24000,3),2,{vertexColors:true});gm.map!.repeat.set(150,150);gm.normalMap!.repeat.set(150,150);
 const ground=new THREE.Mesh(land,gm);ground.receiveShadow=true;scene.add(ground);
 // Vegetation
 const alpha=(draw:(g:G)=>void)=>new THREE.MeshStandardMaterial({map:tex(canvas(draw)),alphaTest:.5,side:THREE.DoubleSide,roughness:1});
 const leaf=alpha(g=>{for(let i=0;i<650;i++){g.fillStyle=pick(['#34501f','#48682a','#5b7b31','#2b421b','#6d8a39']);const a=rnd()*7,r=Math.sqrt(rnd())*240;g.beginPath();g.ellipse(256+Math.cos(a)*r,256+Math.sin(a)*r,17,8,rnd()*3,0,7);g.fill()}});
 const blade=alpha(g=>{for(let i=0;i<70;i++){g.strokeStyle=pick(['#5d7a2e','#748f3a','#4a6325']);g.lineWidth=7;g.beginPath();const x=40+rnd()*430;g.moveTo(x,512);g.quadraticCurveTo(x,300,x+rnd()*120-60,120+rnd()*250);g.stroke()}});
 const crown=mergeGeometries(Array.from({length:70},()=>{const g=new THREE.PlaneGeometry(1.7,1.7).rotateX(rnd()*3).rotateY(rnd()*6),v=new V(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize().multiplyScalar(.6+rnd()*1.5);g.translate(v.x,v.y*1.15+4.6,v.z);const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const t=new V(p.getX(i),p.getY(i)-4.2,p.getZ(i)).normalize();n.setXYZ(i,t.x,t.y,t.z)}return g}));
 const trees:number[][]=[];while(trees.length<520){const x=rnd()*360-180,z=rnd()*360-180;if(Math.abs(x+60)>8&&Math.abs(z)>8&&(x<-72||x>122||Math.abs(z)>104))trees.push([x,z])}
 for(let x=-49;x<=62;x+=14)if(Math.abs(x)>8)trees.push([x,30],[x+1,68]);
 const q=new THREE.Quaternion(),up=new V(0,1,0),put=(m:THREE.InstancedMesh,i:number,x:number,z:number,s:number)=>m.setMatrixAt(i,new M4().compose(new V(x,0,z),q.setFromAxisAngle(up,rnd()*6),new V(s,s,s)));
 const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.14,.28,4.4,8).translate(0,2.2,0),wood,trees.length),tops=new THREE.InstancedMesh(crown,leaf,trees.length);
 trees.forEach(([x,z],i)=>{const s=.8+rnd()*.8;put(trunk,i,x,z,s);put(tops,i,x,z,s);if(Math.abs(x)<116&&Math.abs(z)<106)solid(x,z,.25,.25)});trunk.castShadow=tops.castShadow=true;scene.add(trunk,tops);
 const tuft=mergeGeometries([0,1,2].map(i=>new THREE.PlaneGeometry(.7,.42).translate(0,.2,0).rotateY(i*PI/3))),grass=new THREE.InstancedMesh(tuft,blade,7000);
 for(let i=0;i<7000;){const x=rnd()*220-110,z=rnd()*200-100;if(Math.abs(z)<10||Math.abs(x)<5||Math.abs(x+60)<7||Math.abs(z-48)<14||(Math.abs(z+52)<20&&x>8)||(Math.abs(z+13)<9&&Math.abs(x)<36)||(Math.abs(z-13)<9&&Math.abs(x)<38)||(z>72&&x>-42&&x<58))continue;put(grass,i++,x,z,.6+rnd()*.8)}scene.add(grass);
 // Himmel und Tageszeit
 const sky=new Sky();sky.scale.setScalar(1200);const u=sky.material.uniforms;u.turbidity.value=3;u.rayleigh.value=1.4;u.mieCoefficient.value=.004;u.sunPosition.value.set(.3,.8,.4);
 scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new THREE.Scene().add(sky),0,.1,2000).texture;scene.add(sky);
 const sun=new THREE.DirectionalLight('#fff1dc',3),hemi=new THREE.HemisphereLight('#bcd4f0','#4d4a35',1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;
 Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:220});scene.add(sun,sun.target,hemi);scene.fog=new THREE.Fog('#b9c6cf',90,420);let shift=0;
 return{setName:(t:string)=>own(t.toUpperCase()),skip:()=>shift+=3,update(t:number,at:THREE.Vector3){const h=(9.5+shift+t/25)%24,a=(h-6)/12*PI,s=new V(Math.cos(a),Math.sin(a)*.85,.35).normalize(),day=Math.min(1,Math.max(0,s.y*3+.2)),night=day<.5;
  u.sunPosition.value.copy(s);sun.position.copy(at).addScaledVector(s,90);sun.target.position.copy(at);sun.intensity=2.7*day;sun.color.setHSL(.09,.8,.62+.3*Math.max(0,s.y));hemi.intensity=.25+.3*day;scene.environmentIntensity=.06+.16*day;
  (scene.fog as THREE.Fog).color.set('#0b1220').lerp(new THREE.Color('#b9c6cf'),day);sky.visible=s.y>-.12;scene.background=new THREE.Color("#0b1220");glass.emissiveIntensity=night?.9:0;lamp.emissiveIntensity=night?4:0;lights.forEach(l=>l.intensity=night?40:0);water.material.normalMap!.offset.y=t*.02;
  return `${String(h|0).padStart(2,'0')}:${String((h%1*60)|0).padStart(2,'0')}`}}}
