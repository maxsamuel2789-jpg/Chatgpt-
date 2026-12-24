import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {buildWorld,load,fit} from './world';
import {state,buy,reprice,customer,save as saveEconomy} from './economy';
import {reset} from './economy';
import {buildShop,IN} from './shop';
import {makeCharacter,defaults} from './character';
import {cfg,createMenu} from './menu';
import {createMobileControls} from './mobile-controls';
import {loadSave,saveGame,advanceSimulation,newSave,completeBusinessTask} from './systems';
import {createSystemsPanel} from './systems-ui';
import {MultiplayerClient, type MultiplayerMessage} from './multiplayer';
import {createBusinessWorlds,createVehicle} from './business-worlds';
import {playIntro} from './intro';
import {createDialogue} from './dialogue';
import {createCafeOwner} from './cafe';
import {CAFE_MENU, purchaseCafeDrink, type CafeMenuItem} from './cafe-orders';
import {startMusic,playSfx,setAudioVolume,setMusicVolume} from './audio';
await RAPIER.init();
const $=(id:string)=>document.getElementById(id)!;
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();renderer.toneMappingExposure=.42;
const cam=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,1500);
addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
const phys=new RAPIER.World({x:0,y:-9.81,z:0});
const animate=await buildWorld(scene,phys,renderer);
async function actor(file:string){const g=await load(file+'.glb'),root=clone(g.scene);root.traverse((o:any)=>{if(/knife|crossbow|throwable|sword|shield|axe|staff|wand|spellbook|mug/i.test(o.name))o.visible=false});
 fit(root,1.8);const mix=new THREE.AnimationMixer(root);let cur:any;
 const play=(n:string)=>{const c=THREE.AnimationClip.findByName(g.animations,n);if(!c)return;const a=mix.clipAction(c);if(a===cur)return;a.reset().fadeIn(.2).play();cur?.fadeOut(.2);cur=a};
 play('Idle');scene.add(root);return{root,mix,play}}
const hero={root:new THREE.Group(),body:null as any,mix:{update(dt:number){this.c?.mix.update(dt)},c:null as any},play(n:string){this.mix.c?.play(n)}};scene.add(hero.root);
function dress(){if(hero.body)hero.root.remove(hero.body);hero.mix.c=makeCharacter({...defaults(),...cfg.look},cfg.name);hero.body=hero.mix.c.root;hero.root.add(hero.body)}
const body=phys.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(5,1,13));
const col=phys.createCollider(RAPIER.ColliderDesc.capsule(.55,.35),body);
const cc=phys.createCharacterController(.02);cc.enableAutostep(.35,.2,true);cc.enableSnapToGround(.3);
const keys=new Set<string>();let yaw=0,pitch=.32,vy=0,near=false;
const door=new THREE.Vector3(15,0,-8);
const store=buildShop(scene,phys,hero.root);
const cafeOwner=createCafeOwner(scene);
const dialogueRoot=$('dialogue');
const dialogue=createDialogue(dialogueRoot,()=>{dialogueRoot.hidden=true;cafeOrder=null;});
let cafeOrder:CafeMenuItem|null=null;
const businessWorlds=createBusinessWorlds(scene,phys);const vehicle=createVehicle(scene);let driving=false;
const profile=loadSave(localStorage);
profile.playerName=cfg.name||profile.playerName;profile.companyName=cfg.company||profile.companyName;state.money=profile.personalBalance;saveEconomy();
advanceSimulation(profile,Date.now()-profile.lastTickAt,Date.now());saveGame(localStorage,profile);
const systemsPanel=createSystemsPanel(profile,()=>{state.money=profile.personalBalance;saveEconomy();saveGame(localStorage,profile)});
const remotePlayers=new Map<string,THREE.Group>();let multiplayerRoom='';let mpSequence=0;let mpLastSend=0;let mpReady=false;
const mpClient=new MultiplayerClient({
 onStatus:(status,detail)=>{const el=$('mp-status');el.textContent=`${status==='connected'?'Verbunden':status==='connecting'?'Verbinde…':status==='reconnecting'?'Verbindung wird wiederhergestellt…':status==='error'?'Fehler':'Offline'}${detail?' · '+detail:''}`;},
 onError:error=>{$('mp-status').textContent=error;},
 onMessage:(m:MultiplayerMessage)=>{
  if(m.type==='session.joined'){multiplayerRoom=String(m.roomCode||'');($('mp-code') as HTMLInputElement).value=multiplayerRoom;$('mp-status').textContent=`Raum ${multiplayerRoom} · verbunden`;renderMpPlayers((m.players||[]) as any[]);}
  if(m.type==='room.players')renderMpPlayers((m.players||[]) as any[]);
  if(m.type==='player.update'){const p=m.player as any;if(!p||typeof p.id!=='string')return;let g=remotePlayers.get(p.id);if(!g){g=new THREE.Group();const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(.35,.9,4,8),new THREE.MeshStandardMaterial({color:'#e4b85c'}));mesh.position.y=.9;mesh.castShadow=true;g.add(mesh);scene.add(g);remotePlayers.set(p.id,g);}g.position.set(Number(p.x)||0,0,Number(p.z)||0);g.rotation.y=Number(p.yaw)||0;}
  if(m.type==='room.players'){const active=new Set(((m.players||[]) as any[]).map(p=>p.id));for(const [id,g] of remotePlayers)if(!active.has(id)){scene.remove(g);remotePlayers.delete(id)}}
  if(m.type==='error')$('mp-status').textContent=String(m.message||'Serverfehler');
  if(m.type==='chat.message'){const entry=m.message as any;const line=document.createElement('p');line.textContent=`${entry.name}: ${entry.text}`;$('mp-chat-log').append(line);}
  if(m.type==='system'){const line=document.createElement('p');line.textContent=String(m.text||'');$('mp-chat-log').append(line);}
  if(m.type==='player.correct'){const p=m as any;body.setTranslation({x:Number(p.x)||5,y:1,z:Number(p.z)||13},true)}
 }
});
function renderMpPlayers(players:any[]){const ul=$('mp-players');ul.innerHTML='';for(const p of players){const li=document.createElement('li');li.textContent=`${String(p.name||'Spieler')}${p.host?' · Host':''}${p.ready?' · bereit':''}`;ul.append(li)}$('mp-ready').toggleAttribute('disabled',mpClient.connectionStatus!=='connected');}
$('multiplayer-open').addEventListener('click',()=>{$('multiplayer').hidden=false;($('mp-name') as HTMLInputElement).value=cfg.name||'Spieler'});
$('mp-close').addEventListener('click',()=>{$('multiplayer').hidden=true});
$('mp-join').addEventListener('click',()=>{try{mpClient.connect(($('mp-endpoint') as HTMLInputElement).value,($('mp-code') as HTMLInputElement).value,($('mp-name') as HTMLInputElement).value||cfg.name||'Spieler')}catch(e){$('mp-status').textContent=e instanceof Error?e.message:'Verbindung fehlgeschlagen'}});
$('mp-ready').addEventListener('click',()=>{mpReady=!mpReady;mpClient.sendReady(mpReady);$('mp-ready').textContent=mpReady?'Bereit ✓':'Bereit'});
$('mp-leave').addEventListener('click',()=>{mpClient.leave();for(const g of remotePlayers.values())scene.remove(g);remotePlayers.clear();multiplayerRoom='';$('mp-players').innerHTML=''});
$('mp-chat-send').addEventListener('click',()=>{const input=$('mp-chat-text') as HTMLInputElement;if(input.value.trim()){mpClient.sendChat(input.value.trim());input.value=''}});
$('mp-chat-text').addEventListener('keydown',e=>{const key=e as KeyboardEvent;if(key.key==='Enter'){key.preventDefault();$('mp-chat-send').click()}key.stopPropagation()});
addEventListener('beforeunload',()=>{saveGame(localStorage,profile);mpClient.leave()});
const inside=()=>body.translation().x>IN-50;
const go=(x:number,z:number)=>{body.setTranslation({x,y:1,z},true);body.setNextKinematicTranslation({x,y:1,z})};
function interact(){
 const p=body.translation();if(dialogue.isOpen())return;if(!$('shop').hidden){$('shop').hidden=true;return}
 if(Math.hypot(p.x-cafeOwner.position.x,p.z-cafeOwner.position.z)<3.2){openCafe();document.exitPointerLock();return}
 if(businessWorlds.active){const b=profile.businesses.find(x=>x.kind===businessWorlds.active);if(!b){$('hint').textContent='Noch kein Betrieb dieser Art gegründet. Drücke B, um ihn zu gründen.';return}
  try{const earned=completeBusinessTask(profile,b.id);saveGame(localStorage,profile);$('hint').textContent=`${b.name}: Auftrag abgeschlossen · +${earned.toFixed(2)} € auf dem Geschäftskonto`;playSfx('cash')}
  catch(error){$('hint').textContent=error instanceof Error?error.message:'Auftrag nicht möglich.'}return;
 }
 if(!inside()){if(near){go(IN,5);yaw=0}return}
 const target=store.target(p);if(!target)return;if(target.text.includes('verlassen'))go(door.x,door.z+1.5);else if(target.text.includes('bestellen')){$('shop').hidden=false;shop();document.exitPointerLock()}else target.act();
}
function openCafe(){
 keys.clear();
 const name=cfg.name||profile.playerName||'Gast';
 const greeting=`Guten Morgen${name?`, ${name}`:''}! Schön, dass Sie da sind. Was darf es sein?`;
 dialogue.show({speaker:'Cafébesitzer',text:greeting,voiceKey:'cafeGreeting',meta:`Dein Guthaben: ${profile.personalBalance.toFixed(2).replace('.',',')} €`,choices:[
  {label:'Ich würde gern etwas bestellen.',action:()=>showCafeMenu()},
  {label:'Wie läuft das Geschäft heute?',action:()=>dialogue.show({speaker:'Cafébesitzer',text:'Ganz gut, danke! Morgens ist immer einiges los. Ein guter Kaffee macht den Tag gleich besser.',voiceKey:'cafeSmallTalk',choices:[{label:'Dann nehme ich einen Kaffee.',action:()=>showCafeMenu()},{label:'Schönen Tag noch!',action:()=>dialogue.close()}]})},
  {label:'Nichts, danke. Auf Wiedersehen.',action:()=>dialogue.close()}
 ]});
}
function showCafeMenu(){
 dialogue.show({speaker:'Café · Speisekarte',text:'Was möchten Sie trinken?',meta:`Dein Guthaben: ${profile.personalBalance.toFixed(2).replace('.',',')} €`,choices:[
  ...CAFE_MENU.map(item=>({label:`${item.name} · ${item.price.toFixed(2).replace('.',',')} €`,action:()=>selectCafeDrink(item)})),
  {label:'Doch nichts bestellen',action:()=>dialogue.close()}
 ]});
}
function selectCafeDrink(item:CafeMenuItem){
 cafeOrder=item;
 dialogue.show({speaker:'Cafébesitzer',text:`Ein ${item.name}, sehr gern. Das macht ${item.price.toFixed(2).replace('.',',')} €. Möchten Sie bezahlen?`,voiceKey:'cafeOrder',meta:`Dein Guthaben: ${profile.personalBalance.toFixed(2).replace('.',',')} €`,choices:[
  {label:`${item.price.toFixed(2).replace('.',',')} € bezahlen`,action:()=>payCafeOrder()},
  {label:'Zurück zur Auswahl',action:()=>showCafeMenu()},
  {label:'Bestellung abbrechen',action:()=>dialogue.close()}
 ]});
}
function payCafeOrder(){
 if(!cafeOrder)return;
 const payment=purchaseCafeDrink(profile.personalBalance,cafeOrder.id);
 if(payment.ok===false){
  const reason=payment.reason==='insufficient-funds'?'Dafür reicht dein aktuelles Guthaben leider nicht.':'Die Zahlung konnte nicht verarbeitet werden.';
  dialogue.show({speaker:'Cafébesitzer',text:`Das tut mir leid, ${cfg.name||'Freund'} – ${reason}`,voiceKey:'cafeInsufficient',meta:`Dein Guthaben: ${profile.personalBalance.toFixed(2).replace('.',',')} €`,choices:[{label:'Etwas Günstigeres wählen',action:()=>showCafeMenu()},{label:'Dann ein anderes Mal.',action:()=>dialogue.close()}]});return;
 }
 const order=payment.order;profile.personalBalance=payment.balance;state.money=profile.personalBalance;saveEconomy();saveGame(localStorage,profile);cafeOrder=null;playSfx('cash');
 dialogue.show({speaker:'Cafébesitzer',text:`Vielen Dank! Hier ist dein ${order.name}. Lass es dir schmecken!`,voiceKey:'cafeSuccess',meta:`Neues Guthaben: ${profile.personalBalance.toFixed(2).replace('.',',')} €`,choices:[{label:'Danke! Auf Wiedersehen.',action:()=>dialogue.close()}]});
}
function toggleVehicle(){
 if(driving){driving=false;vehicle.exit();playSfx('door');const p=vehicle.root.position;body.setTranslation({x:p.x+2,y:1,z:p.z+2},true);return}
 if(businessWorlds.active){const p=businessWorlds.exit();if(p)go(p.x,p.z);playSfx('door');return}
 const p=body.translation(),branch=businessWorlds.nearby(p.x,p.z);if(branch){const pos=businessWorlds.enter(branch.userData.branch);if(pos)go(pos.x,pos.z);playSfx('door');return}
 if(vehicle.near(p.x,p.z)){driving=vehicle.enter();if(driving)playSfx('engine')}
}
function refuelVehicle(){if(!driving)return;if(profile.personalBalance>=100&&vehicle.refuel(25)){profile.personalBalance-=100;state.money=profile.personalBalance;saveEconomy();saveGame(localStorage,profile);$('hint').textContent='Getankt: +25% · 100 €'}else $('hint').textContent=profile.personalBalance<100?'Nicht genug Geld zum Tanken.':'Tank ist bereits voll.'}
function repairVehicle(){if(!driving)return;if(profile.personalBalance>=250){profile.personalBalance-=250;vehicle.repair();state.money=profile.personalBalance;saveEconomy();saveGame(localStorage,profile);$('hint').textContent='Fahrzeug repariert · 250 €'}else $('hint').textContent='Nicht genug Geld für die Reparatur.'}
const disposeMobile=createMobileControls({keys,interact,drop:()=>{playSfx('pickup');store.drop()},toggleVehicle,refuel:refuelVehicle,repair:repairVehicle,look:(dx,dy)=>{yaw-=dx*.0025*cfg.sens;pitch=Math.min(1.2,Math.max(.05,pitch+dy*.002*cfg.sens))}});
function shop(){const el=$('shop');el.innerHTML=`<b>${cfg.company}</b> · ${state.money.toFixed(2)} €<table>${state.items.map((p,i)=>`<tr><td>${p.name}</td><td>Regal ${p.stock} · Kartons ${state.boxes[i]} · unterwegs ${state.orders.filter(o=>o===i).length}</td><td><button data-b="${i}">5 bestellen (${(p.cost*5).toFixed(2)} €)</button></td><td><button data-d="${i}">−</button>${p.price.toFixed(2)} €<button data-u="${i}">+</button></td></tr>`).join('')}</table><small>E schließt</small>`}
$('shop').onclick=e=>{const d=(e.target as HTMLElement).dataset;if(d.b)buy(+d.b);if(d.d)reprice(+d.d,-.1);if(d.u)reprice(+d.u,.1);profile.personalBalance=state.money;saveGame(localStorage,profile);shop()};
function apply(){renderer.setPixelRatio([.75,1,Math.min(devicePixelRatio,1.5),Math.min(devicePixelRatio,2)][cfg.quality]);renderer.shadowMap.enabled=cfg.quality>0;scene.traverse((o:any)=>{if(o.material)o.material.needsUpdate=true});const f=scene.fog as THREE.Fog;f.near=cfg.view*.22;f.far=cfg.view}
dress();
const menu=createMenu({apply,newGame(){reset();Object.assign(profile,newSave(cfg.name,cfg.company));state.money=profile.personalBalance;saveEconomy();saveGame(localStorage,profile);store.drop();go(5,13)},play(){dress();keys.clear();$('shop').hidden=true;animate.setName(cfg.company);if(!localStorage.getItem('bw-intro-seen'))playIntro(()=>startMusic());else startMusic();setAudioVolume(cfg.volume);setMusicVolume(cfg.music)}});
apply();if(cfg.company)animate.setName(cfg.company);menu.open();
addEventListener('keydown',e=>{
 if(menu.isOpen)return;
 if(!$('multiplayer').hidden){if(e.code==='Escape')$('multiplayer').hidden=true;return}
 if(e.target instanceof HTMLElement&&e.target.closest('#multiplayer'))return;
 if(systemsPanel.isOpen()){if(e.code==='Escape')systemsPanel.close();return}
 if(dialogue.isOpen()){if(e.code==='Escape'||e.code==='KeyX'){dialogue.close();return}if(!e.repeat&&/^Digit[1-4]$/.test(e.code)){dialogue.choose(Number(e.code.slice(-1))-1);return}return}
 if(e.code==='KeyF'&&!e.repeat){toggleVehicle();return}
 if(driving&&e.code==='KeyR'&&!e.repeat){refuelVehicle();return}
 if(driving&&e.code==='KeyV'&&!e.repeat){repairVehicle();return}
 if(e.code==='KeyB'){keys.clear();document.exitPointerLock();systemsPanel.open();return}
 if(e.code==='KeyM'||e.code==='Escape'){keys.clear();document.exitPointerLock();menu.open();return}
 keys.add(e.code);if(e.code==='KeyT')animate.skip();if(e.code==='KeyE'&&!e.repeat){playSfx('click');interact()}if(e.code==='KeyG'){playSfx('pickup');store.drop()}
});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')renderer.domElement.requestPointerLock()});
addEventListener('mousemove',e=>{if(!document.pointerLockElement)return;yaw-=e.movementX*.0025*cfg.sens;pitch=Math.min(1.2,Math.max(.05,pitch+e.movementY*.002*cfg.sens))});
const npcs:any[]=[];for(const [i,f] of['Mage','Barbarian'].entries()){const a=await actor(f);a.root.position.set(40+i*9,0,-2);npcs.push({...a,leg:0,wait:0})}
const path=[[15,-2],[15,-8],[15,-2],[70,-2]];
function step(dt:number){
 const f=+keys.has('KeyW')-+keys.has('KeyS'),r=+keys.has('KeyD')-+keys.has('KeyA'),run=keys.has('ShiftLeft');
 if(driving){vehicle.drive(dt,f,r);const v=vehicle.root.position;body.setTranslation({x:v.x,y:1,z:v.z},true);hero.root.position.set(v.x,0,v.z);return}
 const dir=new THREE.Vector3(r,0,-f).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw).multiplyScalar((run?6.5:3)*dt);
 const ground=cc.computedGrounded();if(ground&&vy<0)vy=-1;if(ground&&keys.has('Space'))vy=4.5;vy-=12*dt;
 cc.computeColliderMovement(col,{x:dir.x,y:vy*dt,z:dir.z});const m=cc.computedMovement(),p=body.translation();
 body.setNextKinematicTranslation({x:p.x+m.x,y:p.y+m.y,z:p.z+m.z});phys.step();
 if(f||r){const t=Math.atan2(dir.x,dir.z),d=Math.atan2(Math.sin(t-hero.root.rotation.y),Math.cos(t-hero.root.rotation.y));hero.root.rotation.y+=d*Math.min(1,dt*12)}
 hero.play(vy>0?'Jump_Idle':f||r?(run?'Running_A':'Walking_A'):'Idle');
 for(const n of npcs){if(n.wait>0){n.wait-=dt;n.play('Idle');continue}const [x,z]=path[n.leg],v=new THREE.Vector3(x,0,z).sub(n.root.position),l=v.length();
  if(l<.15){if(n.leg==1){customer();profile.personalBalance=state.money;saveGame(localStorage,profile);n.wait=1.5;if(!$('shop').hidden)shop()}n.leg=(n.leg+1)%4;continue}
  if(v.setLength(1).dot(hero.root.position.clone().sub(n.root.position))>0&&n.root.position.distanceTo(hero.root.position)<1.2){n.play('Idle');continue}
  n.root.position.addScaledVector(v,Math.min(l,2.2*dt));n.root.rotation.y=Math.atan2(v.x,v.z);n.play('Walking_A')}
}
const clock=new THREE.Clock();let acc=0,time=0;
renderer.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.1);time+=dt;acc+=dt;while(acc>=1/60){if(!menu.isOpen&&!systemsPanel.isOpen()&&!dialogue.isOpen())step(1/60);acc-=1/60}
 const p=body.translation();hero.root.position.set(p.x,p.y-.92,p.z);if(mpClient.connectionStatus==='connected'&&time-mpLastSend>.1){mpLastSend=time;mpClient.sendPosition(++mpSequence,p.x,p.z,yaw)}if(hero.body)hero.body.userData.carry=store.carry!==null;hero.mix.update(dt);npcs.forEach(n=>n.mix.update(dt));const clockText=animate.update(time,hero.root.position);
 const head=new THREE.Vector3(p.x,p.y+(driving?2.1:.8),p.z),back=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
 const hit=phys.castRay(new RAPIER.Ray(head,back),7,true,undefined,undefined,col);cam.position.copy(head).addScaledVector(back,driving?9:(hit?Math.max(.6,hit.timeOfImpact-.3):7));cam.lookAt(head);
 near=Math.hypot(p.x-door.x,p.z-door.z)<3;if(!menu.isOpen&&!systemsPanel.isOpen())store.update(dt);const branchNear=businessWorlds.nearby(p.x,p.z);const cafeNear=Math.hypot(p.x-cafeOwner.position.x,p.z-cafeOwner.position.z)<3.2;const tip=driving?`F: Aussteigen · ${vehicle.speed.toFixed(0)} km/h · Tank ${vehicle.fuel.toFixed(0)}%`:dialogue.isOpen()?'':cafeNear?'E: Mit dem Cafébesitzer sprechen':businessWorlds.active?'F: Betrieb verlassen · E: Auftrag erledigen':branchNear?`F: ${String(branchNear.userData.branch).toUpperCase()} betreten`:vehicle.near(p.x,p.z)?`F: Fahrzeug fahren · Tank ${vehicle.fuel.toFixed(0)}%`:inside()?store.target(p)?.text:near?'E: Laden betreten':'';$('hint').textContent=tip||'';$('hint').hidden=!tip||!$('shop').hidden||dialogue.isOpen();
 $('hud').textContent=`${clockText} Uhr · ${state.money.toFixed(2)} € · ${cfg.name} · Ruf ${state.rep} · Verkäufe ${state.sales}${driving?' · Fahrzeug '+vehicle.fuel.toFixed(0)+'%':''}`;
 if(menu.isOpen){const touch=document.getElementById('mobile-controls');if(touch)touch.style.display='none';cam.position.set(Math.sin(time*.05)*42,17,Math.cos(time*.05)*42);cam.lookAt(0,3,0);$('hint').hidden=true}
 const touch=document.getElementById('mobile-controls');if(touch)touch.style.display=(!menu.isOpen&&!systemsPanel.isOpen()&&!dialogue.isOpen())?'':'none';renderer.render(scene,cam)});
(window as any).bw={pos:()=>body.translation(),state,profile,systemsPanel,teleport:(x:number,z:number)=>body.setTranslation({x,y:1,z},true),disposeMobile};
