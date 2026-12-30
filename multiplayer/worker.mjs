import {Room} from './room.mjs';
import catalog from './catalog.json';
export default {fetch(){return new Response('Dota Echo rooms',{status:404})}};
export class Tavern {
 constructor(ctx){
  this.ctx=ctx;
  ctx.blockConcurrencyWhile(async()=>{this.room=new Room(await ctx.storage.get('room'))});
 }
 async fetch(req){
  const u=new URL(req.url),token=req.headers.get('Sec-WebSocket-Protocol');
  if(!/^[a-f0-9]{48}$/.test(token||''))return new Response('Invalid session',{status:403});
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,'0')).join('');
  if(!this.room.s.players.length&&u.searchParams.get('create')!=='1')return new Response('Room not found',{status:404});
  try{this.room.join(id)}catch(e){return new Response(e.message,{status:409})}
  for(const old of this.ctx.getWebSockets())if(old.deserializeAttachment()?.id===id)old.close(4001,'Reconnected');
  const pair=new WebSocketPair();this.ctx.acceptWebSocket(pair[1]);pair[1].serializeAttachment({id,last:0,count:0});
  await this.persist();
  return new Response(null,{status:101,webSocket:pair[0],headers:{'Sec-WebSocket-Protocol':token}});
 }
 async persist(){
  const s=this.room.s;
  await this.ctx.storage.put('room',s);
  await this.ctx.storage.setAlarm(s.phase==='play'?s.deadline:Date.now()+4*3600000);
  for(const ws of this.ctx.getWebSockets())try{ws.send(JSON.stringify(this.room.view(ws.deserializeAttachment().id)))}catch{}
 }
 async webSocketMessage(ws,msg){
  const auth=ws.deserializeAttachment();
  try{
   if(typeof msg!=='string'||msg.length>2048)throw Error('Слишком большой запрос');
   if(Date.now()-auth.last>1000){auth.count=0;auth.last=Date.now()}
   if(++auth.count>12)throw Error('Слишком часто');
   ws.serializeAttachment(auth);
   const a=JSON.parse(msg);
   if(a.type==='leave'){ws.close(1000,'Left');this.room.disconnect(auth.id,true)}
   else this.room.action(auth.id,a,catalog);
   await this.persist();
  }catch(e){ws.send(JSON.stringify({error:e.message}))}
 }
 async webSocketClose(ws){
  const id=ws.deserializeAttachment()?.id;
  if(!this.room.s.players.some(p=>p.id===id&&p.online)||this.ctx.getWebSockets().some(x=>x!==ws&&x.deserializeAttachment()?.id===id))return;
  this.room.disconnect(id);await this.persist();
 }
 async webSocketError(ws){await this.webSocketClose(ws)}
 async alarm(){
  if(this.room.s.phase==='play'){this.room.tick(catalog);await this.persist()}
  else{for(const ws of this.ctx.getWebSockets())ws.close(1000,'Room expired');await this.ctx.storage.deleteAll();this.room=new Room()}
 }
}
