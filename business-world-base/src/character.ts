import * as THREE from 'three';
export const OPTIONS:Record<string,[string,(string|number)[],string[]?]>={
 sex:['Geschlecht',['m','w'],['Männlich','Weiblich']],
 hair:['Frisur',[0,1,2,3,4],['Kurz','Lang','Zopf','Dutt','Glatze']],
 hairColor:['Haarfarbe',['#2b1b10','#6b4423','#d6b370','#111111','#8d2f1c','#aaaaaa'],['Dunkelbraun','Braun','Blond','Schwarz','Rot','Grau']],
 skin:['Hautfarbe',['#f1c9a5','#d9a066','#a86b3f','#6b4128','#ffdfc4'],['Hell','Gebräunt','Mittel','Dunkel','Sehr hell']],
 face:['Gesichtsform',[0,1,2],['Oval','Rund','Markant']],
 eyes:['Augenfarbe',['#4a2c17','#2e6da4','#3d7a46','#555555'],['Braun','Blau','Grün','Grau']],
 top:['Oberteil',[0,1,2],['T-Shirt','Pullover','Jacke']],
 topColor:['Farbe Oberteil',['#2e6da4','#b03a48','#3d6b4f','#e8e4da','#222831'],['Blau','Rot','Grün','Creme','Anthrazit']],
 pants:['Hose',[0,1],['Lang','Shorts']],
 pantsColor:['Farbe Hose',['#2c3e50','#4b5f7a','#7a6a53','#1a1a1a'],['Navy','Jeans','Beige','Schwarz']],
 shoes:['Schuhe',['#f2f2f2','#222222','#6b4423','#c0392b'],['Weiß','Schwarz','Braun','Rot']],
 acc:['Accessoire',[0,1,2,3],['Keins','Brille','Kappe','Rucksack']]};
export type Look=Record<string,string|number>;
export const defaults=():Look=>Object.fromEntries(Object.entries(OPTIONS).map(([k,v])=>[k,v[1][0]]));
export function makeCharacter(look:Look,name=''){
 const root=new THREE.Group(),w=look.sex==='w';
 const mat=(c:any)=>new THREE.MeshStandardMaterial({color:c,roughness:.75});
 const add=(g:THREE.BufferGeometry,c:any,x:number,y:number,z:number,p:THREE.Object3D=root)=>{const m=new THREE.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m};
 const cap=(r:number,l:number)=>new THREE.CapsuleGeometry(r,l,6,14),ball=(r:number)=>new THREE.SphereGeometry(r,24,18),cube=(x:number,y:number,z:number)=>new THREE.BoxGeometry(x,y,z);
 const limb=(x:number,y:number)=>{const g=new THREE.Group();g.position.set(x,y,0);root.add(g);return g};
 const legs=[-1,1].map(s=>{const g=limb(s*.11,.92);add(cap(.09,.68),look.pants?look.skin:look.pantsColor,0,-.42,0,g);
  if(look.pants)add(cap(.1,.22),look.pantsColor,0,-.18,0,g);add(cube(.17,.11,.3),look.shoes,0,-.86,.06,g);return g});
 add(cap(.16,.08),look.pantsColor,0,.95,0).scale.set(w?1.15:1,1,.75);
 const torso=add(cap(.19,.3),look.topColor,0,1.23,0);torso.scale.set(w?.95:1.2,1,.7);
 if(look.top===2){add(cube(.04,.46,.02),'#dddddd',0,1.23,w?.15:.14)}
 const arms=[-1,1].map(s=>{const g=limb(s*(w?.24:.29),1.43);add(cap(.06,.52),look.top?look.topColor:look.skin,0,-.29,0,g);
  if(!look.top)add(cap(.072,.12),look.topColor,0,-.08,0,g);add(ball(.062),look.skin,0,-.64,0,g);g.rotation.z=s*.07;return g});
 add(cap(.06,.06),look.skin,0,1.52,0);
 const head=limb(0,1.7);const f=[[.95,1.1],[1.06,1],[1.03,1.04]][+look.face];
 add(ball(.15),look.skin,0,0,0,head).scale.set(f[0],f[1],.95);
 if(look.face===2)add(cube(.19,.08,.17),look.skin,0,-.1,.025,head);
 for(const s of[-1,1]){add(ball(.027),'#ffffff',s*.055,.02,.128,head);add(ball(.015),look.eyes,s*.055,.02,.151,head);add(cube(.06,.012,.012),look.hairColor,s*.055,.065,.14,head);add(ball(.028),look.skin,s*.148,0,0,head)}
 add(ball(.022),look.skin,0,-.025,.145,head);add(cube(.06,.014,.01),w?'#b5555a':'#8a4b43',0,-.075,.132,head);
 const h=look.hairColor;
 if(look.hair!==4){add(new THREE.SphereGeometry(.163,24,14,0,Math.PI*2,0,Math.PI*.36),h,0,.012,-.005,head).scale.set(f[0],f[1],1);
  add(ball(.15),h,0,.025,-.035,head).scale.set(f[0],1,.95)}
 if(look.hair===1)add(cap(.11,.18),h,0,-.11,-.09,head).scale.set(1.35,1,.6);
 if(look.hair===2)add(cap(.05,.26),h,0,-.12,-.2,head).rotation.x=.35;
 if(look.hair===3)add(ball(.075),h,0,.13,-.11,head);
 if(look.acc===1){for(const s of[-1,1])add(new THREE.TorusGeometry(.038,.006,8,24),'#111111',s*.056,.02,.168,head);add(cube(.04,.008,.008),'#111111',0,.025,.17,head)}
 if(look.acc===2){add(new THREE.SphereGeometry(.172,24,12,0,Math.PI*2,0,Math.PI*.38),look.topColor,0,.025,0,head);add(cube(.16,.015,.11),look.topColor,0,.09,.18,head)}
 if(look.acc===3)add(cube(.3,.36,.14),'#5a4632',0,1.25,-.2);
 if(name){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d')!;x.font='bold 34px sans-serif';x.textAlign='center';x.lineWidth=6;x.strokeText(name,128,44);x.fillStyle='#fff';x.fillText(name,128,44);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c)}));s.scale.set(1.2,.3,1);s.position.y=2.12;root.add(s)}
 let anim='Idle',t=0;
 return{root,play(n:string){anim=n},mix:{update(dt:number){const run=anim==='Running_A',move=run||anim==='Walking_A';t+=dt*(run?11:move?7:2);
  const a=move?Math.sin(t)*(run?.8:.5):0;legs[0].rotation.x=a;legs[1].rotation.x=-a;
  arms.forEach((g,i)=>g.rotation.x=root.userData.carry?-1.2:(i?a:-a));torso.position.y=1.23+(move?0:Math.sin(t)*.004)}}}}
export function preview(canvas:HTMLCanvasElement,get:()=>Look){
 const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});r.setSize(260,360,false);
 const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(30,260/360,.1,20);c.position.set(0,1.25,4);c.lookAt(0,.98,0);
 const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(2,3,4);s.add(sun,new THREE.HemisphereLight(0xffffff,0x556070,1.5));
 let ch:ReturnType<typeof makeCharacter>|null=null,key='',a=0;
 r.setAnimationLoop(()=>{if(!canvas.isConnected){r.setAnimationLoop(null);r.dispose();return}
  const k=JSON.stringify(get());if(k!==key){key=k;if(ch)s.remove(ch.root);ch=makeCharacter(get());s.add(ch.root)}
  a+=.008;ch!.root.rotation.y=Math.sin(a)*.9;ch!.mix.update(1/60);r.render(s,c)})}
