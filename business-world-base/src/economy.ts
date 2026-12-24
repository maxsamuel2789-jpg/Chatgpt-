export type Product={name:string;cost:number;price:number;stock:number};
const fresh=()=>({money:500,rep:50,sales:0,orders:[] as number[],boxes:[0,0,0,0],items:[{name:'Äpfel',cost:.4,price:.8,stock:0},{name:'Brot',cost:1.5,price:2.8,stock:0},{name:'Milch',cost:.9,price:1.6,stock:0},{name:'Käse',cost:3,price:5.5,stock:0}] as Product[]});
export const state=(()=>{try{return JSON.parse(localStorage.getItem('bw1')!)||fresh()}catch{return fresh()}})() as ReturnType<typeof fresh>;
state.orders??=[];state.boxes??=[0,0,0,0];
export const save=()=>localStorage.setItem('bw1',JSON.stringify(state));
const cent=(n:number)=>Math.round(n*100)/100;
export function reset(){Object.assign(state,fresh());save()}
export function buy(i:number){const p=state.items[i],n=state.boxes[i]+state.orders.filter(o=>o===i).length;if(state.money<p.cost*5||p.stock+(n+1)*5>40)return;state.money=cent(state.money-p.cost*5);state.orders.push(i);save()}
export function arrive(){for(const i of state.orders)state.boxes[i]++;state.orders=[];save()}
export function shelve(i:number){if(state.boxes[i]<1)return;state.boxes[i]--;state.items[i].stock+=5}
export function reprice(i:number,d:number){const p=state.items[i];p.price=Math.max(.1,cent(p.price+d));save()}
export function customer(){const have=state.items.filter(p=>p.stock>0);const p=have[Math.random()*have.length|0];
 if(!p||Math.random()>Math.min(1,Math.max(0,(3-p.price/p.cost)/1.2))){state.rep=Math.max(0,state.rep-1)}else{p.stock--;state.money=cent(state.money+p.price);state.sales++;state.rep=Math.min(100,state.rep+1)}save()}
