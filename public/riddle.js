'use strict';
function pickPhrase(){
 const select=document.createElement('select');
 select.id='lineChoice';select.setAttribute('aria-label','Фраза героя');
 const pool=chameleonRows(puzzle.a);
 for(const row of pool)select.add(new Option(row.text,row.key,false,row===puzzle.row));
 select.onchange=()=>{abort();puzzle=prepare({a:chosen[0],v:chosen[1],row:pool[select.selectedIndex]});render()};
 $('extra').prepend(select);
}
function toCode(q){
 return btoa([2,q.a.id,q.v.id,q.row.part,q.row.index].join('.')).replace(/=+$/,'');
}
function readQuestion(value=location.hash){
 if(typeof value!=='string'||!value.includes('#echo='))return;
 try{
   const [version,id,second,part,index]=atob(value.split('#echo=')[1].trim()).split('.').map(Number);
   const a=byId(id),v=byId(second),row=chameleonRows(a).find(r=>r.part===part&&r.index===index);
   if(!row||a===v||version!==2||!voices().includes(v))throw Error();
   closeBox();abort();mode='chameleon';manual=false;friend=true;log=[];score=0;
   $('menu').hidden=true;$('board').hidden=false;$('board').dataset.mode=mode;
   resetChoices();puzzle={a,v,row};render();
   $('caption').textContent='Нажми ▶ и угадай обоих героев';
 }catch{toast('Ссылка не подходит для этой версии игры.')}
}
addEventListener('hashchange',()=>readQuestion());
function enterQuestion(){
 openBox('Загадка друга','<p>Вставь ссылку или код из Dota Echo.</p><input id="invite" autocomplete="off" placeholder="#echo=…"><button id="accept" class="gold">Открыть</button>');
 $('accept').onclick=()=>{const t=$('invite').value.trim();if(t.includes('#riddle='))return readRiddle(t.slice(t.indexOf('#riddle=')));readQuestion(t.includes('#echo=')?t:'#echo='+t)};
}
function shareQuestion(){
 const q=puzzle,code='#echo='+toCode(q),link=location.href.split('#')[0]+code;
 const offline=location.protocol==='file:';
 openBox('Загадка готова','<p>'+(offline?'Эта ссылка открывается на данном компьютере. Друг с копией игры может вставить её в «Загадку друга». Если игры у него нет, отправь ему файл ниже.':'Отправь ссылку другу. Он откроет игру и услышит выбранную фразу.')+'</p><input readonly id="shareURL"><div class="inline"><button class="option" id="copyLink">Копировать ссылку</button><button class="option" id="solve">Проверить</button></div><button class="gold" id="sendHTML">Сохранить игру для друга</button><p id="preparing"></p>');
 $('shareURL').value=link;
 $('copyLink').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('copyLink').textContent='Скопировано'}catch{$('shareURL').select();document.execCommand('copy')}};
 $('solve').onclick=()=>readQuestion(code);
 $('sendHTML').onclick=async e=>{
  const button=e.currentTarget,status=$('preparing'),seq=session;
  button.disabled=true;
  try{
   audio.ready();
   q.buffer=await renderClip(q,t=>status.textContent=t,()=>session!==seq);
   if(!q.buffer||session!==seq)return;
   if(!window.riddleCards)await new Promise((resolve,reject)=>{
     const s=document.createElement('script');s.src='collection/cards.js';s.onload=resolve;s.onerror=reject;document.head.append(s);
   });
   const src=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(riddleWav(q.buffer))});
   if(seq!==session)return;
   const html=portable(q,src);
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));a.download='Dota-Echo-Riddle.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   status.textContent='Файл содержит звук и 128 портретов. Открывается без интернета.';
  }catch{status.textContent='Не удалось собрать файл. Повтори попытку.'}finally{button.disabled=false}
 };
}
function portable(q,src){
 const options=all.map(h=>'<option value="'+h.id+'">'+safe(h.name)+'</option>').join('');
 const cards=all.map(h=>'<button data-i="'+h.id+'"><img src="data:image/png;base64,'+window.riddleCards[h.k]+'">'+safe(h.name)+'</button>').join('');
 return '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dota Echo · Загадка</title><style>body{background:#0b1120;color:#ffdfa1;text-align:center;font:bold 16px monospace;margin:auto;max-width:1100px}header{background:#0b1120ef;position:sticky;top:0;padding:12px}button,select{background:#182237;color:#ffe8ba;border:1px solid #67543e;padding:8px;font:inherit;max-width:46vw}button:hover,select.on{border-color:gold}audio{max-width:96%;display:block;margin:10px auto}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(106px,1fr));gap:5px}main button{font-size:12px;padding:3px}img{width:100%}#ok{background:#f2af48;color:#201613}</style><header>◆ DOTA ECHO · Загадка друга ◆<audio controls src="'+src+'"></audio><select id="a" class="on"><option value="">Чья фраза?</option>'+options+'</select> <select id="v"><option value="">Чей голос?</option>'+options+'</select> <button id="ok">Проверить</button><div id="result"></div></header><main>'+cards+'</main><script>const a=document.querySelector("#a"),v=document.querySelector("#v");let active=a;function choose(x){active=x;a.classList.toggle("on",x===a);v.classList.toggle("on",x===v)}a.onfocus=()=>choose(a);v.onfocus=()=>choose(v);document.querySelector("main").onclick=e=>{active.value=e.target.closest("button")?.dataset.i;choose(active===a?v:a)};document.querySelector("#ok").onclick=()=>{if(!a.value||!v.value||v.value===a.value)return;document.querySelector("#result").textContent=((+a.value==='+q.a.id+'?1:0)+(+v.value==='+q.v.id+'?1:0))+" / 2 · "+'+JSON.stringify(q.a.name+' → '+q.v.name)+'};</script></html>';
}
