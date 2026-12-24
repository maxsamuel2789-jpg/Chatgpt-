import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const port = 27000 + Math.floor(Math.random()*1000);
const temp = await mkdtemp(path.join(os.tmpdir(),'bw-mp-'));
const child = spawn(process.execPath,['server/index.mjs'],{cwd:process.cwd(),env:{...process.env,BW_PORT:String(port),BW_DATA:path.join(temp,'worlds.json')},stdio:'ignore'});
const endpoint=`ws://127.0.0.1:${port}/ws`;
async function waitServer(){for(let i=0;i<80;i++){try{const r=await fetch(`http://127.0.0.1:${port}/health`);if(r.ok)return}catch{}await delay(100)}throw new Error('Server did not start')}
function client(){const ws=new WebSocket(endpoint);const messages=[];ws.addEventListener('message',e=>{try{messages.push(JSON.parse(e.data))}catch{}});return {ws,messages,async wait(type,timeout=3000,predicate=()=>true){const start=Date.now();while(Date.now()-start<timeout){const m=messages.find(x=>x.type===type&&predicate(x));if(m)return m;await delay(20)}throw new Error(`Missing message ${type}: ${JSON.stringify(messages)}`)}}}
try {
 await waitServer();
 const unknown=client();await once(unknown.ws,'open');unknown.ws.send(JSON.stringify({type:'session.join',roomCode:'ZZZZZZ',playerName:'Ghost'}));const rejected=await unknown.wait('error');assert.match(rejected.message,/nicht gefunden/);unknown.ws.close();
 const a=client();await once(a.ws,'open');a.ws.send(JSON.stringify({type:'session.join',roomCode:'NEW',playerName:'Alice'}));
 const joinedA=await a.wait('session.joined');assert.match(joinedA.roomCode,/^[A-Z0-9]{6}$/);
 const b=client();await once(b.ws,'open');b.ws.send(JSON.stringify({type:'session.join',roomCode:joinedA.roomCode,playerName:'Bob'}));
 const joinedB=await b.wait('session.joined');assert.equal(joinedB.players.length,2);
 b.ws.send(JSON.stringify({type:'player.input',sequence:1,x:5.2,z:13,yaw:.3}));
 const update=await a.wait('player.update');assert.equal(update.player.name,'Bob');assert.equal(update.player.x,5.2);
 b.ws.send(JSON.stringify({type:'player.input',sequence:2,x:100,z:100,yaw:0}));const corrected=await b.wait('player.correct');assert.equal(corrected.x,5.2,'server rejects impossible movement');
 b.ws.send(JSON.stringify({type:'player.ready',ready:true}));const roster=await a.wait('room.players',3000,m=>m.players?.some(p=>p.name==='Bob'&&p.ready));assert.equal(roster.players.find(p=>p.name==='Bob').ready,true);
 b.ws.send(JSON.stringify({type:'chat.send',text:'Hallo Alice'}));const chat=await a.wait('chat.message');assert.equal(chat.message.text,'Hallo Alice');
 a.ws.close();b.ws.close();await delay(100);const health=await (await fetch(`http://127.0.0.1:${port}/health`)).json();assert.equal(health.rooms,1,'empty rooms stay available for later rejoin');const stored=JSON.parse(await readFile(path.join(temp,'worlds.json'),'utf8'));assert.ok(stored[joinedA.roomCode].chat.some(m=>m.text==='Hallo Alice'),'chat is persisted on disk');console.log('PASS multiplayer: room creation, two clients, movement sync, anti-cheat correction, ready state, chat and disk persistence');
} finally {child.kill('SIGTERM');await delay(100);await rm(temp,{recursive:true,force:true});}
