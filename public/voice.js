const converted=new Map();
const engine={
 count:0, jobs:new Map(),
 ensure(){
   if(!this.launch)this.launch=new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     script.onerror=()=>reject(Error('Не найден файл модели'));
     script.onload=()=>{
       try{
         const worker=this.worker=window.startEngine();
         this.jobs.set(0,{resolve,reject});
         worker.onerror=e=>{
           for(const job of this.jobs.values())job.reject(Error(e.message||'Ошибка OpenVoice'));
           this.jobs.clear();this.launch=null;worker.terminate();
         };
         worker.onmessage=({data})=>{
           const job=this.jobs.get(data.id);
           this.jobs.delete(data.id);
           if(job)data.error?job.reject(Error(data.error)):job.resolve(data.result);
         };
       }catch(error){reject(error)}
     };
     
     Promise.all(["model/b8ab5116f1d6f5334c30.bin","model/080351ce1a7775116019.bin","model/10d611497ac115ba4d98.bin","model/e341082c4eba69557824.bin","model/0e7978c74da4f7d29821.bin","model/fbbe88ad80d0b05a9c44.bin"].map(async path=>{
       const res=await fetch(path);
       if(!res.ok)throw Error('Model '+res.status);
       return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).blob();
     })).then(parts=>{
       const url=URL.createObjectURL(new Blob(parts,{type:'text/javascript'}));
       script.addEventListener('load',()=>URL.revokeObjectURL(url));
       script.src=url;document.head.append(script);
     }).catch(reject);
   });
   return this.launch;
 },
 async process(cmd,data){
   await this.ensure();
   return new Promise((resolve,reject)=>{
     const id=++this.count;
     this.jobs.set(id,{resolve,reject});
     this.worker.postMessage({id,cmd,data});
   });
 },
 async mono(input,limit=15){
    const length=Math.round(Math.min(limit,input.duration)*22050);
    const c=new OfflineAudioContext(1,length,22050);
    const node=c.createBufferSource();
    node.buffer=input;node.connect(c.destination);node.start();
    const wav=(await c.startRendering()).getChannelData(0);
    let peak=0;
    for(const s of wav)peak=Math.max(peak,Math.abs(s));
    if(peak<.003)throw Error('Слишком тихая запись');
    for(let i=0;i<wav.length;i++)wav[i]*=.92/peak;
    return wav;
 },
 async sample(file){
   audio.ready();
   const buffer=await audio.ctx.decodeAudioData(await file.arrayBuffer());
   if(buffer.duration<1)throw Error('Нужна хотя бы секунда речи');
   const wav=await this.mono(buffer);
   const vector=await this.process('encode',wav);
   if(vector.length!==256||!vector.every(Number.isFinite))throw Error('Не удалось получить образец');
   return vector;
 },
 async swap(buffer,target,key){
   if(converted.has(key))return converted.get(key);
   const wav=await this.mono(buffer);
   // Silence at both ends keeps consonants away from the model boundary.
   const margin=3072,padded=new Float32Array(Math.ceil((wav.length+2*margin)/256)*256);
   padded.set(wav,margin);
   const full=await this.process('convert',{wav:padded,target});
   const out=full.slice(margin,margin+wav.length);
   if(out.length!==wav.length)throw Error('Неполная дорожка');
   for(let i=0;i<110;i++){out[i]*=i/110;out[out.length-i-1]*=i/110}
   const result=audio.ctx.createBuffer(1,out.length,22050);
   result.copyToChannel(out,0);
   if(converted.size>24)converted.delete(converted.keys().next().value);
   converted.set(key,result);
   return result;
 }
};
