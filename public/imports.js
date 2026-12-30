// Читаем только изображения и аудио внутри обычного ZIP. Файлы на диск не распаковываются.
async function browseZip(zip) {
 const tail=new DataView(await zip.slice(Math.max(0,zip.size-65557)).arrayBuffer());
 let end=tail.byteLength-22;
 while(end>=0 && tail.getUint32(end,true)!==0x06054b50)end--;
 if(end<0||tail.getUint16(end+4,true)!==0)throw Error('Архив повреждён или состоит из нескольких частей.');
 const count=tail.getUint16(end+10,true),size=tail.getUint32(end+12,true),start=tail.getUint32(end+16,true);
 if(count===65535||size>20e6||start+size>zip.size)throw Error('Для большого архива используйте загрузку папки.');
 const dir=new DataView(await zip.slice(start,start+size).arrayBuffer()),decoder=new TextDecoder('utf-8');
 let at=0,total=0;
 const files=[];
 for(let i=0;i<count;i++){
  if(dir.getUint32(at,true)!==0x02014b50)throw Error('Не удалось прочитать список файлов.');
  const encrypted=dir.getUint16(at+8,true)&1, method=dir.getUint16(at+10,true),packed=dir.getUint32(at+20,true),length=dir.getUint32(at+24,true);
  const offset=dir.getUint32(at+42,true),n=dir.getUint16(at+28,true);
  const path=decoder.decode(new Uint8Array(dir.buffer,at+46,n)).replaceAll('\\','/');
  at+=46+n+dir.getUint16(at+30,true)+dir.getUint16(at+32,true);
  if(!/\.(mp3|wav|ogg|flac|m4a|opus|webp|png|jpg|jpeg|avif)$/i.test(path)||path.includes('__MACOSX')||path.includes('/.')||path.startsWith('.'))continue;
  if(encrypted)throw Error('Сначала откройте защищённый архив на компьютере и выберите папку.');
  if(![0,8].includes(method)||length>24e6||packed>24e6||!length)continue;
  total+=length;
  if(total>6e9)throw Error('Для такой коллекции загрузите файлы по папкам.');
  files.push({path,read:async()=>{
    const header=new DataView(await zip.slice(offset,offset+30).arrayBuffer());
    if(header.getUint32(0,true)!==0x04034b50)throw Error('Повреждённая запись');
    const pos=offset+30+header.getUint16(26,true)+header.getUint16(28,true);
    if(pos+packed>start)throw Error('Ошибка границ файла');
    const entry=zip.slice(pos,pos+packed);
    const chunks=[];
    if(!method)chunks.push(entry);
    else {
      const reader=entry.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      let bytes=0;
      while(true){
        const {done,value}=await reader.read();if(done)break;
        bytes+=value.length;
        if(bytes>length){await reader.cancel();throw Error('Неверный размер');}
        chunks.push(value);
      }
    }
    const name=path.split('/').pop(),ext=name.split('.').pop().toLowerCase();
    const type=({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',avif:'image/avif',mp3:'audio/mpeg',wav:'audio/wav',flac:'audio/flac',opus:'audio/ogg',ogg:'audio/ogg',m4a:'audio/mp4'})[ext];
    const f=new File(chunks,name,{type});
    if(f.size!==length)throw Error('Неверная длина файла');
    return f;
  }});
 }
 return files;
}
async function expandFiles(items){
 const output=[];
 for(const f of items){
   if(f.name.toLowerCase().endsWith('.zip')){
      for(const entry of await browseZip(f))output.push(entry);
   }else output.push({path:f.webkitRelativePath||f.name,read:async()=>f});
 }
 return output;
}
