'use strict';
const portraits=new Map(), bank=new Map(), voiceModels=new Map();
const lines=h=>bank.get(h?.id)||[];
const audio={
 level:.86,token:0,
 ready(){
   if(!this.ctx){this.ctx=new AudioContext();this.out=this.ctx.createGain();this.out.gain.value=this.level;this.out.connect(this.ctx.destination)}
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
 },
 volume(n){this.level=n;if(this.out)this.out.gain.setTargetAtTime(n,this.ctx.currentTime,.01)},
 stop(){
   this.token++;
   if(this.node){this.node.onended=null;this.node.stop();this.node=null}
   document.querySelectorAll('.playing').forEach(x=>x.classList.remove('playing'));
 },
 async decode(blob){this.ready();return this.ctx.decodeAudioData(await blob.arrayBuffer())},
 play(buffer,btn){
    this.stop();this.ready();
    const source=this.ctx.createBufferSource();
    this.node=source;source.buffer=buffer;source.connect(this.out);
    btn?.classList.add('playing');
    if(btn?.id==='play')document.querySelector('.wave').classList.add('playing');
    source.onended=()=>{if(this.node===source)this.stop()};
    source.start();
 },
 async audition(h,b){
   if(b.classList.contains('playing'))return this.stop();
   this.stop();const token=this.token;
   try{
     const decoded=await decodeLine(h,rand(lines(h)));
     if(this.token===token&&b.isConnected)this.play(decoded,b);
   }catch{b.textContent='Ошибка'}
 }
};
const storage={
 async init(){
  const db=await new Promise((ok,fail)=>{
    const req=indexedDB.open('EchoEnglish',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('files');
    req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
  });
  this.db=db;
  await new Promise((ok,fail)=>{
    const op=db.transaction('files').objectStore('files').openCursor();
    op.onsuccess=()=>{
      const c=op.result;
      if(!c){ok();return}
      this.use(c.key,c.value);c.continue();
    };op.onerror=()=>fail(op.error);
  });
 },
 use(k,data){
  const [type,n]=k.split(':'),id=+n;
  if(type==='img'){
    if(portraits.has(id))URL.revokeObjectURL(portraits.get(id));
    portraits.set(id,URL.createObjectURL(data));
  }else if(type==='model')voiceModels.set(id,data);
  else {
    if(!bank.has(id))bank.set(id,[]);
    bank.get(id).push({key:k,data});
  }
 },
 async put(k,data){
   if(this.db)await new Promise((ok,fail)=>{
     const tx=this.db.transaction('files','readwrite');
     tx.objectStore('files').put(data,k);
     tx.oncomplete=ok;tx.onabort=()=>fail(tx.error);
   });
   this.use(k,data);
 }
};
function classify(path,forced){
 const parts=path.toLowerCase().split(/[\\/]/);
 const name=parts.pop().replace(/\.[^.]+$/,'');
 const image=/\.(png|jpe?g|webp|avif)$/i.test(path);
 const sound=/\.(mp3|wav|ogg|m4a|opus|flac)$/i.test(path);
 if(!image&&!sound)return null;
 let h=forced;
 const base=norm(name.replace(/^\d+px[-_ ]/,'').replace(/^npc_dota_hero_/,'').replace(/([_ -](portrait|icon|full|minimap|hero|avatar|dota2|small|large|\d+x\d+))+$/,''));
 // Общие диалоги события содержат голоса разных участников.
 if(!h&&sound&&/^vo[_ -](event|econ|announcer|efforts|battlepass)[_ -]/.test(name))return null;
 if(!h&&sound)h=byId(FILE_IDS[norm(name)]);
 const lookup=s=>all.find(h=>norm(h.name)===s||norm(h.k)===s);
 if(!h)h=lookup(base)||lookup(norm(name));
 if(!h&&image&&/^\d+$/.test(base))h=byId(base);
 if(!h)for(const dir of parts.reverse()){h=lookup(norm(dir));if(h)break}
 if(!h&&sound)h=all.find(h=>[h.name,h.k].some(s=>name.replace(/^vo_/,'').replaceAll(' ','_').startsWith(s.toLowerCase().replaceAll(' ','_')+'_')));
 if(!h)return null;
 return {h,image};
}
function corpus(h){return 'rank2:'+samplesFor(h).map(x=>x.key).sort().join(';')}
async function buildProfile(h,report,cancel){
 const key=corpus(h);
 const stored=voiceModels.get(h.id);
 if(stored?.corpus===key)return stored.value;
 const examples=samplesFor(h);
 if(examples.length<2)throw Error('Для целевого голоса нужны минимум две реплики.');
 const vectors=[];
 for(let i=0;i<examples.length;i++){
   if(cancel())return null;
   report('Анализ образцов · '+(i+1)+' / '+examples.length);
   const decoded=await decodeLine(h,examples[i]);
   const samples=await engine.mono(decoded);
   const vector=await engine.process('encode',samples);
   if(vector.length===256&&vector.every(Number.isFinite))vectors.push(vector);
 }
 if(cancel())return null;
 if(vectors.length<2)throw Error('Недостаточно подходящих образцов');
 // Trim timbre outliers before computing a weighted centroid.
 const norm=v=>Math.sqrt(v.reduce((s,x)=>s+x*x,0))||1;
 const normalized=vectors.map(v=>{const n=norm(v);return v.map(x=>x/n)});
 const ranks=normalized.map((v,i)=>({i,similarity:normalized.reduce((s,u)=>s+v.reduce((a,x,k)=>a+x*u[k],0),0)/vectors.length}));
 const stable=ranks.sort((a,b)=>b.similarity-a.similarity).slice(0,Math.max(2,Math.ceil(.75*ranks.length)));
 const mean=new Float32Array(256);
 let sum=0;
 for(const {i,similarity} of stable){
   const weight=Math.exp(3*(similarity-1));sum+=weight;
   for(let j=0;j<256;j++)mean[j]+=vectors[i][j]*weight;
 }
 for(let j=0;j<256;j++)mean[j]/=sum;
 await storage.put('model:'+h.id,{corpus:key,value:mean});
 return mean;
}
async function renderClip(q,report,cancel){
 if(q.buffer)return q.buffer;
 const clean=await decodeLine(q.a,q.row);
 if(!q.v||paired())return clean;
 const target=await buildProfile(q.v,report,cancel);
 if(!target||cancel())return null;
 report('Переозвучка на устройстве…');
 const key=q.row.key+'_'+q.v.id+'_'+corpus(q.v);
 return engine.swap(clean,target,key);
}
// Сохранение готовой загадки без имён героев и других метаданных.
function riddleWav(buffer){
 const data=buffer.getChannelData(0),hz=buffer.sampleRate;
 const file=new DataView(new ArrayBuffer(44+data.length*2));
 const word=(n,v)=>file.setUint16(n,v,true),long=(n,v)=>file.setUint32(n,v,true);
 const tag=(n,s)=>{for(let i=0;i<s.length;i++)file.setUint8(n+i,s.charCodeAt(i))};
 tag(0,'RIFF');long(4,file.byteLength-8);tag(8,'WAVEfmt ');long(16,16);
 word(20,1);word(22,1);long(24,hz);long(28,hz*2);word(32,2);word(34,16);
 tag(36,'data');long(40,data.length*2);
 for(let i=0;i<data.length;i++)file.setInt16(44+i*2,Math.round(32767*Math.max(-1,Math.min(1,data[i]))),true);
 return new Blob([file],{type:'audio/wav'});
}
function exportRiddle(buffer){
 const a=document.createElement('a');
 a.download='Dota-Echo.wav';a.href=URL.createObjectURL(riddleWav(buffer));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
