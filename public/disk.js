'use strict';
// file:// cannot fetch JSON or audio bytes. The indexer also writes a JS mirror
// and small, lazy audio packs, so opening index.html directly still works.
function rosterFrom(records){
 return records.map(h=>{
   const text=HEROES.find(x=>x.id===h.id);
   return {en:[],lp:[],...text,...h,k:h.slug,a:h.primaryAttr};
 }).sort((a,b)=>a.name.localeCompare(b.name,'en'));
}

const packs=new Map();
function readPack(path){
 if(!/^(?:data\/audio\/[a-f0-9]{64}|collection\/audio\/\d+)\.js$/.test(path))throw Error('Неверное имя пакета');
 if(!packs.has(path)){
    const p=new Promise((ok,fail)=>{
      const script=document.createElement('script');
      script.src=path;
      script.onload=()=>{
        const data=window.echoAudioPack;
        delete window.echoAudioPack;
        script.remove();
        data?ok(data):fail(Error('Пустой пакет'));
      };
      script.onerror=()=>{script.remove();fail(Error('Нет файла с репликами'))};
      document.head.append(script);
    });
    packs.set(path,p);
    if(packs.size>4)packs.delete(packs.keys().next().value);
 }
 return packs.get(path);
}
function playable(path){
 return new Promise((ok,fail)=>{
    const el=new Audio();
    const timeout=setTimeout(()=>finish(false),8000);
    function finish(success){
      clearTimeout(timeout);
      el.onloadedmetadata=el.onerror=null;
      el.removeAttribute('src');
      el.load();
      success?ok():fail(Error('Файл не найден или повреждён'));
    }
    el.preload='metadata';
    el.onloadedmetadata=()=>finish(true);
    el.onerror=()=>finish(false);
    el.src=path;
 });
}
function asHex(buffer){return Array.from(new Uint8Array(buffer),v=>v.toString(16).padStart(2,'0')).join('')}
function diskRow(h,url){
 const meta=DISK_AUDIO[url];
 if(!meta||!url.startsWith('/assets/heroes/'+h.slug+'/voices/'))return null;
 const data={async arrayBuffer(){
   const local='.'+url;
   let bytes;
   if(location.protocol==='file:'){
     await playable(local);
     const content=await readPack(meta.pack);
     bytes=Uint8Array.from(atob(content[meta.hash]),s=>s.charCodeAt(0)).buffer;
   }else{
     const res=await fetch(local,{cache:'no-store'});
     if(!res.ok)throw Error('Не удалось открыть '+url);
     bytes=await res.arrayBuffer();
   }
   if(asHex(await crypto.subtle.digest('SHA-256',bytes))!==meta.hash)throw Error('Файл изменён');
   return bytes;
 }};
 const id=meta.hash.match(/../g).map(n=>parseInt(n,16)).join('.');
 return {data,key:'line:'+h.id+':'+id};
}
async function mountDisk(){
 if(location.protocol!=='file:'){
    try{
      const res=await fetch('data/heroes.json',{cache:'no-store'});
      if(res.ok)all=rosterFrom(await res.json());
    }catch{toast('Открыта сохранённая копия каталога')}
 }
 const checks=[];
 for(const h of all){
   if(h.portrait&&!portraits.has(h.id)){
     const im=new Image();
     im.src='.'+h.portrait;
     checks.push(im.decode().then(()=>{
       if(!portraits.has(h.id))portraits.set(h.id,im.src);
     }).catch(()=>{}));
   }
   if(!h.voices.length)continue;
   const list=lines(h),keys=new Set(list.map(r=>r.key));
   for(const path of h.voices){
     const row=diskRow(h,path);
     if(row&&!keys.has(row.key)){keys.add(row.key);list.push(row)}
   }
   bank.set(h.id,list);
 }
 await Promise.all(checks);
}
async function decodeLine(h,row){
 try{audio.ready();return await audio.ctx.decodeAudioData(await sampleBytes(row))}
 catch(error){
   row.bad=true;bank.set(h.id,lines(h).filter(r=>r!==row));
   collection();
   throw Object.assign(new Error('Реплика недоступна'),{badRow:true,cause:error});
 }
}
