'use strict';
const $=id=>document.getElementById(id), $$=sel=>[...document.querySelectorAll(sel)];
let all=rosterFrom(DISK_HEROES);
const byId=id=>all.find(h=>h.id===Number(id));
const rand=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>s.toLowerCase().replace(/[^a-z0-9а-яё]/g,'');
const get=(k,d)=>{try{return localStorage.getItem('de-'+k)??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('de-'+k,v)}catch{}};
function toast(t){
 clearTimeout(toast.timer);
 $('message').textContent=t;$('message').hidden=false;
 toast.timer=setTimeout(()=>$('message').hidden=true,3400);
}
function face(h){
 if(portraits.has(h.id))return '<span class="face pictured"><img loading="lazy" decoding="async" alt="" draggable="false" src="'+portraits.get(h.id)+'"></span>';
 const words=h.name.split(/[ -]+/).filter(w=>w!=='&'&&!['of','the'].includes(w));
 const distinct={65:'BT',13:'PK',14:'PD',45:'PG',27:'SH',19:'TY',29:'TH',34:'TK',98:'TS',126:'VO',25:'LN',31:'LH',26:'LI',54:'LS',28:'SR',93:'SL',131:'RM',58:'EC',128:'SA',35:'SN',120:'PN',92:'VG',50:'DZ',51:'CW',96:'CT',57:'OK',89:'NG',61:'BM',78:'BW',99:'BB',150:'BG',94:'MD',85:'UD',108:'UL',97:'MG',129:'MS',136:'MC',106:'EM',109:'TB'};
 const letters=distinct[h.id]||(words.length>1?words[0][0]+words[1][0]:h.name.slice(0,2));
 return '<span class="face" aria-hidden="true" style="--h:'+([6,132,211,268][h.a]+(h.id*11%36)-18)+'">'+safe(letters.toUpperCase())+'</span>';
}
function emptyPortrait(){
 return '<span class="portrait"><svg viewBox="0 0 20 20" shape-rendering="crispEdges" fill="currentColor"><path opacity=".32" d="M7 1h6v1h2v2h1v7h-1v2h-1v1h2v1h2v1h1v3H1v-3h1v-1h2v-1h2v-1H5v-2H4V4h1V2h2z"/><path d="M8 4h4v1h1v1h1v3h-2v1h-1v2H9V9h1V8h2V6H8v2H6V5h2zM9 13h2v2H9z"/></svg></span>';
}
function matches(h,q){
 if(!q)return true;
 const words=h.name.toLowerCase().split(/[ -]/);
 return norm(h.name).includes(q)||norm(h.k).includes(q)||words.map(w=>w[0]).join('')===q;
}
function updateDock(){
 $('dock').hidden=betting()||answered||$('check').getBoundingClientRect().bottom>8;
 $('toTop').textContent=solved()?'↑ К ответу':focus?(paired()?'↑ Кому?':'↑ Чей голос?'):'↑ Чья фраза?';
 $('quickCheck').disabled=$('check').disabled;
 $('quickCheck').textContent=$('check').textContent;
}
function openBox(title,html){
 $('modal').classList.remove('ledger','brief','paperRules');
 abort();$('tooltip').hidden=true;
 if(mode){$('play').disabled=!puzzle;setCaption()}
 $('modalTitle').textContent=title;$('body').innerHTML=html;
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0;
}
function closeBox(){audio.stop();$('modal').close()}
function volume(v){
 v=Math.max(0,Math.min(100,v));$('volume').value=v;audio.volume(v/100);save('volume',v);
 $('sound').innerHTML=$('mute').innerHTML=icon(v?'volume':'mute');
 $('mute').setAttribute('aria-label',v?'Выключить звук':'Включить звук');
}
let mode='',manual=false,friend=false,round=1,score=0,focus=0,chosen=[null,null],puzzle=null,answered=false,hint=null,log=[],recent=[],layout=get('layout','list'),processing=false,session=0;
const duo=()=>mode==='chameleon'||paired(), textOnly=()=>mode==='text';
const solved=()=>ending()?!!words(puzzle?.answer||''):!!(!betting()&&chosen[0]&&(!duo()||chosen[1])&&(!paired()||puzzle.event>=0));
const speakable=()=>all.filter(h=>lines(h).length);
const voices=()=>all.filter(h=>samplesFor(h).length>=4);
function authors(){
 if(textOnly())return all.filter(h=>h.en.length);
 if(specific())return all.filter(h=>poolOf(h).length);
 const candidates=mode==='chameleon'?all.filter(h=>chameleonRows(h).length):speakable();
 if(!duo())return candidates;
 const targets=voices();
 return candidates.filter(h=>targets.some(v=>v!==h));
}
const names={...Object.fromEntries(Object.entries(trials).map(([k,t])=>[k,t[0]])),classic:'Классика',chameleon:'Хамелеон',text:'Разминка по тексту'};
const topPage=()=>window.scrollTo({top:0,behavior:'instant'});
const heroSlug=h=>encodeURIComponent(h.name.replaceAll(' ','_'));
const wiki=h=>'https://liquipedia.net/dota2/'+heroSlug(h)+'/Responses';
const fandom=h=>'https://dota2.fandom.com/wiki/'+heroSlug(h)+'/Responses?oldid='+h.enRev;
function collection(){
 const n=Array.from(bank.values()).reduce((sum,items)=>sum+items.length,0);
 $('collection').innerHTML=n?'Героев с речью · '+speakable().length+' &nbsp; / &nbsp; Аудиофайлов в архиве · '+fmt(STEAM.unique):'Для звуковых раундов <button class="link" id="load">добавьте английские записи</button>';
 if($('load'))$('load').onclick=()=>library();
}
function abort(){
 session++;processing=false;audio.stop();$('message').hidden=true;
}
function home(){
 abort();mode='';manual=false;friend=false;puzzle=null;answered=false;
 $('menu').hidden=false;$('board').hidden=true;$('dock').hidden=true;$('tooltip').hidden=true;
 $('create').classList.remove('on');$('game').classList.add('on');collection();topPage();
}
function start(m,own=false,confirmed=false){
 if(m==='casino'&&!confirmed)return casinoBrief();
 audio.ready();
 mode=m;
 if(stake())resetWheel();
 if(!authors().length){
   mode=$('board').hidden?'':$('board').dataset.mode;
   library(m,own);return;
 }
 abort();mode=m;manual=own;friend=false;round=1;score=stake()?1000:0;log=[];recent=[];
 $('board').hidden=false;$('board').dataset.mode=mode;$('menu').hidden=true;
 $('game').classList.toggle('on',!own);$('create').classList.toggle('on',own);
 newRound();
}
const historyByHero=new Map();
function make(a,v,exclude){
 const pool=textOnly()?a.en:specific()?poolOf(a):mode==='chameleon'?chameleonRows(a):lines(a);
 const key=String(a.id)+mode;
 const used=historyByHero.get(key)||[];
 const fresh=pool.filter(x=>x!==exclude&&!used.includes(x));
 const row=rand(fresh)||rand(pool.filter(x=>x!==exclude))||rand(pool);
 historyByHero.set(key,[...used,row].slice(-Math.max(1,Math.min(25,pool.length-1))));
 return prepare({a,v,row});
}
function resetChoices(){
 abort();chosen=[null,null];focus=0;hint=null;answered=false;$('search').value='';$('tooltip').hidden=true;topPage();
}
function newRound(){
 resetChoices();
 if(manual)puzzle=null;
 else {
   const available=authors();
   const pool=available.filter(h=>!recent.includes(h.id));
   const a=rand(pool.length?pool:available);
   const prev=puzzle?.a===a?puzzle.row:null;
   puzzle=make(a,mode==='chameleon'?rand(voices().filter(x=>x!==a)):null,prev);
   recent.push(a.id);if(recent.length>=Math.min(11,available.length))recent.shift();
 }
 render();
 if(!manual&&!textOnly()&&!betting())play();
}
function setCaption(){
 if(!mode)return;
 const q=puzzle;
 const msg=answered&&!textOnly()?'Полная запись · EN':manual&&!q?'Выберите автора и голос':textOnly()?'Оригинальный текст · EN':q?.buffer?'Повторить фразу · EN':manual?'Нажмите Play для проверки':'Слушать фразу · EN';
 $('caption').textContent=msg;
 if(answered&&q&&q.row.source){$('caption').textContent=msg+' · '+cats[q.row.cat];return}
 if(answered&&q&&PAGE_IDS[q.a.id]){
    const lp=!textOnly()||q.a.lp.includes(q.row);
    $('caption').innerHTML=msg+' &nbsp; · &nbsp; <a href="'+(lp?wiki(q.a):fandom(q.a))+'" target="_blank" rel="noreferrer">'+(lp?'Liquipedia':'Dota 2 Wiki')+' ↗</a>';
 }
}
async function play(){
 if(!mode||textOnly()||!puzzle||processing||betting())return;
 if($('play').classList.contains('playing')){audio.stop();return}
 audio.stop();audio.ready();
 const seq=++session, q=puzzle;
 processing=true;$('play').disabled=true;
 const report=t=>{if(session===seq)$('caption').textContent=t};
 report('Подготовка записи…');
 try{
   const b=await renderClip(q,report,()=>session!==seq);
   if(session!==seq||!b)return;
   q.buffer=b;setCaption();
   const audible=playback(q,b);
   audio.play(audible,$('play'));if(!answered)q.listens=(q.listens||0)+1;
   if(mode==='fade'&&!answered)traceTime(audible.duration,q.stage);
   if(manual)extra();
   if(audio.level===0)toast('Громкость установлена на ноль.');
 }catch(error){
   if(seq===session&&error.badRow){
     toast('Недоступная запись исключена из игры.');
     if(friend){home();toast('Эта запись недоступна.')}else if(manual){resetChoices();puzzle=null;render()}
     else if(authors().length)newRound();
     else{const old=mode;home();library(old)}
     return;
   }
   if(seq===session){console.warn(error);report('Ошибка обработки. Повторите или выберите другую запись.')}
 }finally{
   if(seq===session){processing=false;$('play').disabled=false}
 }
}
function eligible(h,slot){
 if(!manual)return true;
 return slot===0?authors().includes(h):voices().includes(h);
}
function select(h,slot=focus){
 if(ending()||betting()||!h||answered||(!duo()&&slot===1))return;
 if(h===chosen[1-slot])return toast('Выберите двух разных героев.');
 if(!eligible(h,slot))return toast(slot?'Для этого героя нет подходящего профиля речи.':'У героя нет подходящих фраз для переноса тембра.');
 chosen[slot]=h;
 focus=duo()&&!solved()?1-slot:slot;
 $('search').value='';
 if(manual){
   abort();
   puzzle=solved()?(puzzle?.a===chosen[0]?{a:chosen[0],v:chosen[1],row:puzzle.row}:make(...chosen)):null;
 }
 render();
 if((solved()||manual)&&scrollY>200)topPage();
}
function submit(skip=false){
 if(answered){
   if(friend){start('chameleon',true);return}
   if(stake()?wheelOver():round>=10){finish();return}
   round++;newRound();return;
 }
 if(!skip&&!solved())return;
 if(manual){
   if(!puzzle||!solved()||processing)return;
   shareQuestion();return;
 }
 abort();answered=true;hint=null;$('search').value='';
 judge(skip);topPage();render();feedback(log.at(-1));
 if(['fade','ending','reverse'].includes(mode))play();
}
function render(){
 if(!mode)return;
 $('round').textContent=manual?'Своя загадка':friend?'Загадка друга':stake()?'Казино · Раунд '+round:(textOnly()?'Разминка':names[mode])+' · '+String(round).padStart(2,'0')+' / 10';
 const hits=answered?log.at(-1).hit.filter(Boolean).length:0;
 $('title').textContent=answered?(log.at(-1).skip?'Ответ':hits===log.at(-1).hit.length?'Верно!':hits?hits+' из '+log.at(-1).hit.length:'Не угадали'):roundLabel();
 $('quotation').hidden=!textOnly();$('quotation').textContent=textOnly()?'“'+puzzle.row+'”':'';
 document.querySelector('.wave').hidden=textOnly();
 $('play').disabled=!puzzle||processing;
 if(!processing)setCaption();
 $('s1').hidden=$('swap').hidden=!duo();
 $('swap').disabled=answered||!chosen.some(Boolean);
 document.querySelector('.choice').classList.toggle('single',!duo());
 for(let i=0;i<(duo()?2:1);i++){
   const slot=$('s'+i),b=slot.querySelector('.target');
   const h=answered?log.at(-1).right[i]:chosen[i];
   const active=focus===i&&!answered;
   slot.className='slot'+(active?' active':'')+(h?' filled':'')+(answered?(log.at(-1).hit[i]?' yes':' no'):'');
   b.disabled=answered;
   b.setAttribute('aria-pressed',active);
   b.innerHTML=(h?face(h):emptyPortrait())+'<span class="text"><strong>'+(paired()?(i?'Кому?':'Кто говорит?'):i?'Чей голос?':'Чья фраза?')+'</strong><span class="sub '+(h?'picked':'')+'">'+(h?safe(h.name):'Выберите героя')+'</span></span>'+(answered?'<span class="key">'+icon(log.at(-1).hit[i]?'check':'x')+'</span>':!h&&duo()?'<span class="key">['+(i+1)+']</span>':'');
   slot.querySelector('.remove').hidden=answered||!chosen[i];
 }
 $('hint').hidden=$('skip').hidden=answered;
 $('hint').classList.toggle('on',!!hint);
 $('hint').disabled=manual&&(!puzzle||lines(puzzle.a).length<2);
 $('hint').querySelector('span').textContent=manual?'Другая фраза':hint?'Все герои':'Подсказка';
 $('skip').querySelector('span').textContent=manual?'Случайно':'Пропустить';
 $('check').disabled=!answered&&!solved();
 $('check').textContent=answered?(friend?'Новая загадка':(stake()?wheelOver():round===10)?'Итоги':'Дальше'):manual?'Создать ссылку':'Проверить';
 $('score').hidden=manual||friend;
 $('score').innerHTML='<i>'+icon('trophy')+'</i> '+fmt(score)+' / '+fmt(scoreMax());
 extra();showRoundInfo();
 renderHeroes();dock();
}
function extra(){
 $('extra').hidden=!answered&&!manual;
 $('extra').textContent=answered?'Ваш выбор · '+chosen.slice(0,duo()?2:1).map(h=>h?.name||'—').join(' / '):'Создай ссылку или сохрани загадку отдельным файлом.';
 if(manual&&puzzle)pickPhrase();
 if(manual&&puzzle?.buffer){
   const saveFile=document.createElement('button');
   saveFile.id='saveRiddle';saveFile.innerHTML=icon('wave')+' Скачать WAV';
   saveFile.onclick=()=>exportRiddle(puzzle.buffer);
   $('extra').append(saveFile);
 }
}
function dock(){if(!mode){$('dock').hidden=true;return}updateDock()}
function renderHeroes(){
 const q=norm($('search').value);
 const shown=(hint||all).filter(h=>matches(h,q));
 const allowed=manual?new Set(focus?voices():authors()):null;
 $('count').textContent=shown.length;$('tooltip').hidden=true;
 $('grid').classList.toggle('on',layout==='grid');$('list').classList.toggle('on',layout==='list');
 $('teams').className=layout==='grid'?'compact':'';
 $('empty').hidden=!!shown.length;
 $('notice').hidden=!manual&&!hint;
 $('notice').textContent=manual?(focus?'Выберите героя с подходящим профилем речи.':'Выберите автора из героев с разборчивыми фразами.'):duo()?'Оба героя есть в этой подборке.':'Ответ есть в этой подборке.';
 $('teams').innerHTML=attrs.map(([name,color],i)=>{
  const group=shown.filter(h=>h.a===i);if(!group.length)return '';
  return '<section class="team" style="--attr:'+color+'"><h3>'+icon(i)+name+'<span></span><small>'+group.length+'</small></h3><div class="picks">'+group.map(h=>{
   const sel=!answered&&chosen.includes(h);
   return '<button class="card'+(sel?' chosen':'')+(allowed&&!allowed.has(h)?' unavailable':'')+'" data-id="'+h.id+'" aria-pressed="'+sel+'" draggable="'+!answered+'" aria-label="'+safe(h.name)+'" '+(answered?'disabled':'')+'>'+face(h)+'<span class="name">'+safe(h.name)+'</span></button>';
  }).join('')+'</div></section>';
 }).join('');
}

function library(request='',own=false){
 const need=request==='classic'?'Добавьте оригинальные английские записи героев. «Классика» воспроизводит их без изменения.':request?'Для фразы нужна запись одного героя, а для голоса — несколько разных записей другого.':'Добавьте английские реплики и портреты. Файлы останутся на устройстве.';
 openBox(request?(own?'Своя загадка':names[request]):'Библиотека','<p>'+need+'</p><div class="inline"><button class="option" id="fileChoice">Файлы или ZIP</button><button class="option" id="folderChoice">Загрузить папку</button><input id="filesOne" multiple hidden type="file" accept="image/*,audio/*,.zip"><input id="filesMany" multiple webkitdirectory hidden type="file"></div><label for="who" class="small">Для неизвестных имён файлов выберите героя вручную</label><select id="who"><option value="">Автоматически по имени или папке</option>'+all.map(h=>'<option value="'+h.id+'">'+safe(h.name)+'</option>').join('')+'</select><details><summary>Как подготовить записи</summary><p class="small">Подойдут английские аудиозаписи MP3, WAV, OGG, M4A, FLAC и OPUS длиной до 15 секунд, по одной реплике в файле. Для профиля подберите чистые фразы без музыки и разных вариантов озвучки. Добавляйте только материалы, которые вправе использовать.</p><p class="small">Можно выбрать ZIP, папку или отдельные файлы. Для автоматического импорта используйте имена из Wiki или папки с именами героев, например Sven и Axe. Назовите портрет Sven.png или поместите его в папку Sven. Поддерживаются PNG, WebP, JPG и AVIF.</p><p class="small">В «Хамелеоне» используются до 18 образцов основного голоса. На первом запуске анализ занимает время. Профиль сохраняется локально. Даже с большим числом образцов совпадение с актёром не гарантировано.</p></details><div id="importStatus" class="status" role="status"></div><div id="action"></div><input type="search" id="find" placeholder="Поиск по 128 героям" aria-label="Поиск в библиотеке"><div id="samples"></div>');
 const feedback=$('importStatus'),find=$('find'),manualId=$('who');
 find.placeholder='Поиск по героям';
 const stats=document.createElement('div');
 stats.className='fileStats';find.before(stats);
 const sync=()=>{
  if(!find.isConnected)return;
  stats.textContent='Портреты '+portraits.size+' / '+all.length+'     ·     Герои с аудио '+speakable().length+' / '+all.length+'     ·     В архиве '+fmt(STEAM.unique)+' аудио';
  const ok=request&&(request==='classic'?speakable().length:voices().length&&speakable().length>=2);
  $('action').innerHTML=ok?'<button class="gold" id="continue">Начать</button>':request?'<button id="textInstead" class="link">Разминка по тексту</button>':'';
  if($('continue'))$('continue').onclick=()=>{closeBox();start(request,own)};
  if($('textInstead'))$('textInstead').onclick=()=>{closeBox();start('text')};
  $('samples').innerHTML=all.filter(h=>matches(h,norm(find.value))).sort((a,b)=>lines(b).length-lines(a).length).map(h=>'<div class="row"><button class="pickFace" title="Загрузить портрет" aria-label="Портрет '+safe(h.name)+'" data-image="'+h.id+'">'+face(h)+'</button><strong>'+safe(h.name)+'</strong><button class="collectionLink" data-clips="'+h.id+'">'+(h.recordings?.length||0)+' записей</button>'+(lines(h).length?'<button class="icon" aria-label="Слушать '+safe(h.name)+'" data-preview="'+h.id+'">'+icon('volume')+'</button>':'')+'<a class="small" title="Liquipedia · '+safe(h.name)+'" target="_blank" rel="noreferrer" href="'+wiki(h)+'">Responses ↗</a></div>').join('')||'Нет совпадений';
 };
 sync();find.oninput=sync;
 const picture=document.createElement('input');picture.type='file';picture.accept='image/png,image/webp,image/jpeg,image/avif';picture.hidden=true;
 $('body').append(picture);
 picture.onchange=()=>add({target:picture},byId(picture.dataset.hero));
 $('samples').onclick=e=>{
  const clipButton=e.target.closest('[data-clips]');
  if(clipButton)return showClips(byId(clipButton.dataset.clips),request,own);
  const b=e.target.closest('[data-preview]');if(b)audio.audition(byId(b.dataset.preview),b);
  const img=e.target.closest('[data-image]');
  if(img&&!manualId.disabled){picture.dataset.hero=img.dataset.image;picture.click()}
 };
 $('fileChoice').onclick=()=>$('filesOne').click();$('folderChoice').onclick=()=>$('filesMany').click();
 async function add(e,selected){
   let list;
   try{list=await expandFiles(e.target.files)}catch(error){feedback.textContent=error.message;e.target.value='';return}
   if(!list.length){feedback.textContent='Нет поддерживаемых файлов. Загрузите папку с голосами или портретами.';e.target.value='';return}
   const fixed=selected||byId(manualId.value);
   let accepted=0,skipped=0,duplicates=0;
   const controls=[$('fileChoice'),$('folderChoice'),manualId];
   controls.forEach(el=>el.disabled=true);
   for(let i=0;i<list.length;i++){
     if(!feedback.isConnected||!$('modal').open)break;
     const entry=list[i];
     feedback.textContent='Проверка · '+(i+1)+' / '+list.length;
     const item=classify(entry.path,fixed);
     if(!item){skipped++;continue}
     const {h,image}=item;
     try{
       const f=await entry.read();
       if(image){
         const img=await createImageBitmap(f);img.close();
         await storage.put('img:'+h.id,f);
       }else{
         const digest=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());
         const key='line:'+h.id+':'+Array.from(new Uint8Array(digest)).join('.');
         if(lines(h).some(r=>r.key===key)){duplicates++;continue}
         const decoded=await audio.decode(f);
         if(decoded.duration<.4||decoded.duration>15||!decoded.getChannelData(0).some(s=>Math.abs(s)>.003)){skipped++;continue}
         await storage.put(key,f);
       }
       accepted++;
     }catch{skipped++}
   }
   controls.forEach(el=>el.disabled=false);
   feedback.textContent='Принято '+accepted+' · Повторов '+duplicates+' · Пропущено '+skipped+(storage.db?'':' · Только до перезагрузки');
   e.target.value='';sync();collection();if(mode)render();
 }
 $('filesOne').onchange=$('filesMany').onchange=add;
}
function rules(){
 openBox('Правила игры','<div class="paperText"><h3>Классика</h3><p>Слушай оригинальную запись. Выбери одного героя. За верный ответ получишь очко.</p><h3>Хамелеон</h3><p>Угадай, кто сказал фразу и чей голос слышен. Герои всегда разные. Каждый верный ответ даёт очко.</p><p>В партии 10 раундов. Нажимай на героев или перетаскивай их в поля. Можно менять ответы до проверки.</p><p>Пробел — повтор, / — поиск. Подсказка сократит список без штрафа.</p></div>');
 $('modal').classList.add('paperRules');
}
function init(){
 const heights=[11,22,12,27,43,25,56,72,43,28,38,18,24,14,28,50,37,25,16,30,20,11,14,24,31,13,18,9,13,7,5,10,5,3,4];
 $$('.bars').forEach((bar,side)=>heights.forEach((n,i)=>{
   const b=document.createElement('b');
   b.style.height=(side&&i%2?n*.75:n)+'px';b.style.opacity=String(Math.min(1,1.27-i*.03));
   b.style.animationDelay=-(i*53%430)+'ms';bar.append(b);
 }));
 $('modal').onclose=()=>{stopFinale();if($('modal').open)return;$('modal').classList.remove('paperRules','ledger','brief');if(!$('play').classList.contains('playing'))audio.stop()};
 $('close').onclick=closeBox;
 $('modal').onclick=e=>{const r=$('modal').getBoundingClientRect();if(e.target===$('modal')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeBox()};
 $('game').onclick=$('leave').onclick=home;
 $('library').onclick=$('files').onclick=()=>library();
 $('help').onclick=$('rules').onclick=gameRules;
 $('sources').onclick=()=>openBox('Источники','<p>Список героев и атрибуты — <a href="https://www.dota2.com/heroes/" target="_blank" rel="noreferrer">Valve</a>.</p><p>Тексты для разминки и указатель имён файлов — <a href="https://liquipedia.net/dota2/Portal:Heroes" target="_blank" rel="noreferrer">Liquipedia</a> и <a href="https://dota2.fandom.com/wiki/Category:Responses" target="_blank" rel="noreferrer">Dota 2 Wiki · Responses</a>. После ответа доступна ссылка на страницу героя.</p><p>Основные записи и портреты взяты из предоставленного архива Steam. Переозвучка выполняется на устройстве с помощью <a target="_blank" rel="noreferrer" href="https://huggingface.co/TigreGotico/voiceclonnx-openvoice-v2">OpenVoice V2</a> и ONNX Runtime Web. Модель меняет тембр, сохраняя интонацию исходной реплики.</p><p>Игра не связана с Valve. Изображения фона и свитка созданы в ImageGen.</p>');
 initModes();arcadeInit();$('invitation').onclick=enterQuestion;
 $$('[data-mode]').forEach(b=>b.onclick=()=>start(b.dataset.mode));
 $('create').onclick=()=>start('chameleon',true);
 $('practice').onclick=()=>start('text');
 $('play').onclick=play;$('check').onclick=$('quickCheck').onclick=()=>submit();
 $('toTop').onclick=topPage;
 $('swap').onclick=()=>{
  if(manual&&chosen[0]&&!eligible(chosen[0],1))return toast('Нужно несколько записей у обоих героев.');
  chosen.reverse();focus=1-focus;
  if(manual){abort();puzzle=solved()?make(...chosen):null}render();
 };
 $('hint').onclick=()=>{
   if(manual){abort();puzzle=make(...chosen,puzzle.row);render();play();return}
   if(hint)hint=null;
   else{
     const right=[puzzle.a,puzzle.v].filter(Boolean);
     puzzle.helped=true;hint=shuffle(right.concat(shuffle(all.filter(h=>!right.includes(h))).slice(0,duo()?6:3)));
   }
   $('search').value='';render();
 };
 $('skip').onclick=()=>{
   if(!manual){submit(true);return}
   abort();const a=rand(authors());chosen=[a,rand(voices().filter(h=>h!==a))];
   puzzle=make(...chosen);$('search').value='';render();play();
 };
 window.addEventListener('scroll',()=>{$('tooltip').hidden=true;dock()},{passive:true});
 window.addEventListener('resize',dock);

 $$('[data-target]').forEach(b=>{
   b.onclick=()=>{focus=+b.dataset.target;render()};
   const slot=b.parentElement;
   slot.ondragover=e=>{if(!answered){e.preventDefault();slot.classList.add('over')}};
   slot.ondragleave=e=>{if(!slot.contains(e.relatedTarget))slot.classList.remove('over')};
   slot.ondrop=e=>{e.preventDefault();slot.classList.remove('over');select(byId(e.dataTransfer.getData('text/plain')),+b.dataset.target)};
 });
 $$('[data-remove]').forEach(b=>b.onclick=()=>{
   if(manual){abort();puzzle=null}
   focus=+b.dataset.remove;chosen[focus]=null;render();
 });
 $('teams').onclick=e=>{const c=e.target.closest('[data-id]');if(c)select(byId(c.dataset.id))};
 $('teams').ondragstart=e=>{
   const c=e.target.closest('[data-id]');if(!c||answered)return;
   $('tooltip').hidden=true;e.dataTransfer.setData('text/plain',c.dataset.id);e.dataTransfer.effectAllowed='copy';
 };
 $('teams').onpointerover=e=>{
   const card=e.target.closest('[data-id]');
   if(e.pointerType==='touch'||!card||(layout!=='grid'&&!card.classList.contains('unavailable')))return;
   const h=byId(card.dataset.id), tip=$('tooltip');
   tip.textContent=h.name+(card.classList.contains('unavailable')?' · мало записей':'');
   tip.hidden=false;
   const box=card.getBoundingClientRect();
   tip.style.left=Math.max(5,Math.min(innerWidth-tip.offsetWidth-8,box.left+(box.width-tip.offsetWidth)/2))+'px';
   tip.style.top=(box.top<50?box.bottom+7:box.top-tip.offsetHeight-7)+'px';
 };
 $('teams').onpointerout=e=>{if(!e.target.closest('[data-id]')?.contains(e.relatedTarget))$('tooltip').hidden=true};
 for(const id of ['grid','list'])$(id).onclick=()=>{layout=id;save('layout',id);renderHeroes()};
 $('search').oninput=renderHeroes;
 $('reset').onclick=()=>{$('search').value='';renderHeroes()};
 $('volume').oninput=e=>volume(+e.target.value);
 let previous=85;
 $('mute').onclick=()=>{if(audio.level){previous=audio.level*100;volume(0)}else volume(previous)};
 $('sound').onclick=()=>{$('mixer').hidden=!$('mixer').hidden;$('sound').setAttribute('aria-expanded',!$('mixer').hidden)};
 document.addEventListener('click',e=>{if(!e.target.closest('.vol')){$('mixer').hidden=true;$('sound').setAttribute('aria-expanded',false)}});
 volume(+get('volume','86'));
 document.addEventListener('keydown',e=>{
   if(!mode||$('modal').open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
   if(e.target===$('search')){
     if(e.key==='Enter'){
       const found=$$('#teams .card');
       if(found.length===1){select(byId(found[0].dataset.id));$('search').blur()}
     }
     if(e.key==='Escape'){$('search').value='';$('search').blur();renderHeroes()}
     return;
   }
   if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;
   if(betting())return;
   if(e.key===' '){e.preventDefault();play()}
   if(e.key==='/'||e.code==='Slash'){e.preventDefault();$('search').focus()}
   if(e.key==='Enter'&&!e.target.closest('button,a')&&!$('check').disabled){e.preventDefault();submit()}
   if(!answered&&['1','2'].includes(e.key)){focus=duo()?+e.key-1:0;render()}
   if(e.key==='Escape'){$('mixer').hidden=true;$('tooltip').hidden=true;audio.stop()}
 });

 home();
 const controls=[$('create'),$('library'),$('practice'),$('files'),...$$('[data-mode]')];
 controls.forEach(el=>el.disabled=true);
 storage.init().catch(()=>toast('Хранилище недоступно. Записи останутся до закрытия страницы.'))
   .then(mountDisk).then(mountSteam).catch(()=>toast('Не удалось прочитать локальный каталог'))
   .finally(()=>{controls.forEach(el=>el.disabled=false);collection();if(mode)render();readQuestion()});
}
init();

