'use strict';
const trials={
 classic:['Классика','Угадай героя по оригинальной английской реплике.','1 герой · 1 очко','helmet'],
 chameleon:['Хамелеон','Чужой голос произносит фразу. Найди автора и героя, чей тембр слышишь.','2 героя · 2 очка','lizard'],
 fade:['Затухание','Узнай голос за 0,3 секунды. Каждый новый фрагмент уменьшает награду на 200 очков.','До 1 000 за раунд','hour'],
 context:['Кто кому?','Выбери говорящего, адресата и событие. За каждый верный ответ получишь очко.','3 ответа · 3 очка','talk'],
 laugh:['Последний смех','Узнай героя без слов. Слушай смех, вздохи, крики и звуки боли.','1 герой · 1 очко','skull'],
 reverse:['Реверс','Угадай героя по реплике, которая звучит задом наперёд. После ответа послушай оригинал.','1 герой · 1 очко','reverse'],
 ending:['Закончи фразу','Продолжи английскую фразу. Выбери одну из четырёх концовок. После ответа увидишь портрет героя.','4 варианта · 1 очко','quill'],
 casino:['Казино','Выбери ставку и длину записи. Короткий звук даёт больший выигрыш. Ошибка сжигает банк.','Цель · 1 000 000','dice']
};
const events=['Встреча союзника','Убийство соперника','Сюжетный диалог'];
const timings=[.3,.6,1,2,Infinity];
const paired=()=>mode==='context';
const stake=()=>mode==='casino';
const ending=()=>mode==='ending';
const betting=()=>stake()&&puzzle&&!puzzle.locked;
const scoreMax=()=>({fade:10000,context:30,chameleon:20,ending:10}[mode]||10);
const fmt=v=>v.toLocaleString('ru-RU');
const words=s=>s.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const glyphs={
 hour:['gggggggggggg','ydyyyyyyyydy','..c......c..','..cyyyyyyc..','...cyyyyc...','....cyyc....','.....gc.....','....cyyc....','...c.y..c...','..c.yyy..c..','..cyyyyyyc..','ydyyyyyyyydy','gggggggggggg'],
 talk:['.cccccccc...','cwwwwwwwwc..','cwccccccwc..','cwwwwwwwwc..','cwccccwwwcgg','cwwwwwwwwc.y','.ccwccccc..y','..cc..yyyy.y','......gggggy','........ygg.','.........y..'],
 skull:['...wwwww...','..wwwwwww..','.wwwwwwwww.','wwwwwwwwwww','wwwwwwwwwww','wc..www..cw','wc..www..cw','.wwww.wwww.','..ww...ww..','..cwwwwwc..','..cw.w.wc..','..cw.w.wc..'],
 reverse:['.....c.....c','....wc....wc','...wwc...wwc','..wwwc..wwwc','.wwwwc.wwwwc','wwwwwcwwwwwc','cwwwwccwwwwc','.cwwwc.cwwwc','..cwwc..cwwc','...cwc...cwc','....cc....cc'],
 quill:['.......wwwww','......wwwwwc','.....wwwywc.','....wwwywc..','...wwwywc...','...wwywc....','..wwywcc....','..cyccc.....','..yc........','.g..........','g...yyyyyyyy'],
 dice:['.wwwwwwwww.','wwwwwwwwwwc','wwggwwwggwc','wwggwwwggwc','wwwwwwwwwwc','wwwwggwwwwc','wwwwggwwwwc','wwwwwwwwwwc','wwggwwwggwc','wwggwwwggwc','.ccccccccc.']
};
function emblem(key){
 const g=glyphs[key];
 if(!g)return '<img src="assets/'+key+'.svg" alt="">';
 return '<svg aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 12 13">'+g.map((line,y)=>[...line].map((v,x)=>v==='.'?'':'<path fill="'+({g:'#963c21',w:key==='dice'?'#ff8266':'#fff1cf',y:'#ffc05c',c:key==='dice'?'#9a2931':key==='skull'?'#8b799b':'#459ea1',d:'#622b18'})[v]+'" d="M'+x+' '+y+'h1v1h-1z"/>').join('')).join('')+'</svg>';
}
function initModes(){
 const deck=$('deck');
 const keys=Object.keys(trials);
 deck.innerHTML=keys.map(k=>'<button class="rune" data-pick="'+k+'">'+emblem(trials[k][3])+'<span>'+trials[k][0]+'</span><b>›</b></button>').join('');
 const pick=k=>{
   for(const b of deck.children)b.setAttribute('aria-pressed',b.dataset.pick===k);
   const [name,desc,reward,img]=trials[k];
   $('previewArt').innerHTML=emblem(img);
   $('previewName').textContent=name;
   $('previewDesc').textContent=desc;
   $('previewReward').textContent=reward;
   $('begin').dataset.mode=k;
   save('trial',k);
 };
 deck.onclick=e=>{const b=e.target.closest('[data-pick]');if(b)pick(b.dataset.pick)};
 const last=get('trial','classic');
 pick(keys.includes(last)?last:'classic');
}
const byMode=new Map(),endings=[];
const cats=STEAM.categories;
const potential=new Map();
function group(h,row,m){
 if(!byMode.has(m))byMode.set(m,new Map());
 const indexed=byMode.get(m);
 if(!indexed.has(h.id))indexed.set(h.id,[]);
 indexed.get(h.id).push(row);
}
function poolOf(h,m=mode){return (byMode.get(m)?.get(h.id)||[]).filter(r=>!r.bad)}
function mountSteam(){
 const pairs=new Map();
 for(const h of all)for(const r of STEAM.rows[h.id]||[]){
   const key=r[5].match(/_convo_([a-z]+\d+)_/i)?.[1];
   if(key&&!key.startsWith('misc')){
     if(!pairs.has(key))pairs.set(key,new Set());
     pairs.get(key).add(h.id);
   }
 }
 const namesMap=new Map(all.map(h=>[h.name,h.id]));
 const heroRE=new RegExp('(?:^|, |! |\\? |\\. )('+all.map(h=>h.name.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|')+')(?=,|!|\\?|\\.|$)','g');
 for(const h of all){
   if(!portraits.has(h.id))portraits.set(h.id,'collection/portraits/'+h.k+'.png');
   const entries=[];
   for(const [part,index,ms,cat,variant,source,text,startByte,endByte] of STEAM.rows[h.id]||[]){
     const row={startByte,endByte,part,index,ms,cat,variant,source,text,key:'steam:'+part+':'+index};
     entries.push(row);
     const label=cats[cat];
     const pure=/_(laugh|grunt|sigh|moan|pain|anger|taunt|death|scream|happy|respain|hurt|gasp|cry)_/i.test(source)
        &&text.length>0&&text.toLowerCase().replace(/<(?:laughs?|laughter|sighs?|groans?|grunts?|screams?)>|\[(?:laughs?|sighs?|grunts?|groans?)\]/g,'').split(/[^a-z]+/).filter(Boolean).every(w=>/^(?:[ahoeiuygmrwf]+|s+|laughs?|laughter|sighs?|groans?|grunts?|screams?)$/.test(w)&&!['i','a','me','my','heir','here','am','you','ohio','more','away','woe','we','who','how','why','where','go','fire','war','your','for','of','are','hero','ever','my','were','fie','aye','fair','fear','or','if','for','ohm','our','him','her','from','have','haire','ever','grow','four'].includes(w));
     if(pure||['wisp','marci','primal_beast','phoenix'].includes(h.k)){if(!variant&&ms>=200)group(h,row,'laugh');continue}
     if(!spokenLine(row,h))continue;
     if(label==='Взаимодействия: сюжетные диалоги'){
       const id=source.match(/_convo_([a-z]+\d+)_/i)?.[1];
       const targets=pairs.get(id);
       if(targets?.size===2&&text&&ms>800&&ms<12000){
         row.to=[...targets].find(x=>x!==h.id);row.event=2;group(h,row,'context');
       }
     }
     if(variant||ms<260||ms>15000)continue;
     if(label.startsWith('Взаимодействия: ')&&/_(ally|rival)_/.test(source)){
       const addressed=[...new Set([...text.matchAll(heroRE)].map(x=>namesMap.get(x[1])).filter(x=>x!==h.id))];
       if(addressed.length===1){
         row.to=addressed[0];row.event=+source.includes('_rival_');group(h,row,'context');
       }
     }
     if(ms<550)continue;
     group(h,row,'speech');
     if(ms>=2250)group(h,row,'fade');
     if(ms>=2250)group(h,row,'casino');
     if(ms>2600&&ms<9000&&!/[<>\[\]#\d]/.test(text)){
       const match=text.match(/^(.{6,}?[.!?,;])\s+([A-Za-z][^.!?]{4,48}[.!?]?)$/);
       if(match&&match[1].split(/\s+/).length>=3&&match[2].split(/\s+/).length>=2){
         const ratio=match[1].length/text.length;
         if(ratio>.34&&ratio<.77){
           row.prefix=match[1];row.tail=match[2];row.ratio=ratio;
           const k=words(row.prefix);
           if(!potential.has(k))potential.set(k,[]);
           potential.get(k).push([h,row]);
         }
       }
     }
   }
   h.recordings=entries;
   const base=poolOf(h,'speech');
   bank.set(h.id,[...lines(h),...base]);
   h.clean=base.filter(r=>QUALITIES[h.id]?.[r.source]!=null).sort((a,b)=>QUALITIES[h.id][b.source]-QUALITIES[h.id][a.source]);
 }
 for(const list of potential.values()){
   if(new Set(list.map(([,r])=>words(r.tail))).size>1)continue;
   const [h,r]=list[0];
   group(h,r,'ending');endings.push(r.tail);
 }
 potential.clear();
}
async function sampleBytes(row){
 if(row.data)return row.data.arrayBuffer();

 const {part,startByte:a,endByte:b}=row;
 const res=await fetch(sourcesWeb[part],{headers:{Range:'bytes='+a+'-'+(b-1)}});
 if(!res.ok)throw Error('Audio '+res.status);
 const raw=await res.arrayBuffer();
 const clip=res.status===206?raw:raw.slice(a,b);
 if(clip.byteLength!==b-a)throw Error('Incomplete audio');
 return clip;
}
function spokenLine(row,h){
 const t=row.text;
 if(['wisp','phoenix','marci','primal_beast'].includes(h.k)||!t||/[<>\[\]♪]/.test(t))return false;
 if(/_(?:laugh|laughter|chuckle|giggle|grunt|sigh|snarl|moan|pain|anger|taunt|death|scream|happy|respain|hurt|gasp|cry|roar|whistle|growl|screech|whimper|groan|rage|howl|effort|whine|yell|shriek)/i.test(row.source))return false;
 if(/\b(?:huh+|guffaw|hoo+|ha+|heh+|hee+|ho+|hah+|(?:a?h[aeoiu]){2,}h*|laugh\w*|chuckl\w*|snicker\w*|giggl\w*|roar\w*|hahah\w*|snarl\w*|scream\w*|growl\w*|shriek\w*|giggles|grr+\w*|ar+gh\w*|woo+h\w*|ugh+|a+hh*|o+h+|hmm+|sigh\w*)\b|([a-z])\1\1/i.test(t))return false;
 return words(t).split(' ').length>=3&&/[bcdfjklnpstvxz]/i.test(t);
}
function samplesFor(h){return (h.clean||[]).filter(r=>!r.bad).slice(0,18)}
function chameleonRows(h){return samplesFor(h).slice(0,12)}
function cutAt(b,ratio=puzzle.row.ratio){
 const sr=b.sampleRate,d=b.getChannelData(0),expected=b.duration*ratio;
 let pos=expected,min=Infinity;
 for(let t=Math.max(.6,expected-b.duration*.18);t<Math.min(b.duration-.6,expected+b.duration*.16);t+=.01){
   let energy=0;
   for(let i=Math.floor(sr*t);i<sr*(t+.08);i+=8)energy+=d[i]*d[i];
   const cost=Math.log(energy+.00005)+Math.abs(t-expected)*4;
   if(cost<min){pos=t;min=cost}
 }
 return pos;
}
function clip(b,seconds,backward=false){
 if(!backward&&seconds>=b.duration)return b;
 const n=Math.min(b.length,Math.floor(seconds*b.sampleRate));
 const result=audio.ctx.createBuffer(b.numberOfChannels,n,b.sampleRate);
 for(let c=0;c<b.numberOfChannels;c++){
   const out=result.getChannelData(c);
   out.set(b.getChannelData(c).subarray(0,n));
   if(backward)out.reverse();
   else for(let i=0;i<100;i++)out[n-1-i]*=i/100;
 }
 return result;
}
function playback(q,b){
 if(answered)return b;
 if(mode==='fade')return clip(b,timings[q.stage]);
 if(mode==='reverse')return q.backwards??=clip(b,Infinity,true);
 if(ending())return clip(b,q.cut??=cutAt(b));
 if(stake())return wheelClip(q,b);
 return b;
}
