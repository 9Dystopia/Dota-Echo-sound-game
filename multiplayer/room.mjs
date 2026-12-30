export const MODES=['classic','chameleon','fade','context','laugh','reverse','ending','casino'];
const fail=s=>{throw Error(s)};
const random=list=>list[Math.floor(Math.random()*list.length)];
const fresh=()=>({ready:false,score:0,wins:0,misses:0,streak:0,best:0,bkb:false});
const eligible=(p,m)=>p.online&&(m!=='casino'||p.score>=50);
const catalogs=new WeakMap();
function draw(catalog,s){
 const mode=s.rules.mode;
 if(!catalogs.has(catalog)){
   const voices=[...new Set(catalog.chameleon.map(r=>r.a))];
   catalogs.set(catalog,voices);
 }
 const pool=catalog[mode];if(!pool?.length)fail('Нет подходящих реплик');
 let q=random(pool);
 for(let i=0;i<40&&(s.used.includes(q.key)||s.q?.a===q.a);i++)q=random(pool);
 q=structuredClone(q);
 if(mode==='chameleon'){q.v=random(catalogs.get(catalog).filter(v=>v!==q.a));q.right=[q.a,q.v];}
 s.used.push(q.key);s.q=q;
}
export class Room{
 constructor(s){this.s=s||{phase:'lobby',players:[],host:'',rules:{mode:'classic',rounds:-3,seconds:60},confirmed:false,round:0,history:[],used:[],serial:0};}
 player(id){return this.s.players.find(p=>p.id===id)||fail('Сначала войдите в комнату')}
 join(id){
  const s=this.s;let p=s.players.find(p=>p.id===id);
  if(!p){
   if(s.phase!=='lobby')fail('Партия уже началась');
   if(s.players.length>=8)s.players=s.players.filter(x=>x.online);
   if(s.players.length>=8)fail('В таверне нет свободных мест');
   p={id,name:'',avatar:0,...fresh()};s.players.push(p);
  }
  p.online=true;if(!s.players.some(p=>p.id===s.host&&p.online))s.host=id;
  return p;
 }
 disconnect(id,explicit=false){
  const s=this.s,p=s.players.find(p=>p.id===id);
  if(!p)return;
  p.online=p.ready=false;
  if(s.phase==='lobby'&&explicit)s.players=s.players.filter(x=>x!==p);
  if(s.host===id)s.host=s.players.find(p=>p.online)?.id||'';
  if(s.phase==='play'){
   if(s.loading)this.sync();
   if(s.players[s.turn].id===id)s.deadline=Math.min(s.deadline,Date.now()+(explicit?250:10000));
  }
 }
 sync(){
  const s=this.s;
  if(!s.players.filter(p=>p.online).every(p=>s.loaded.includes(p.id)))return;
  this.beginSound();
 }
 beginSound(){
  const s=this.s;s.loading=false;s.playAt=Date.now()+700;s.deadline=s.playAt+s.rules.seconds*1000;s.replay++;
 }
 load(){
  const s=this.s;s.loaded=[];s.loading=true;s.playAt=0;s.deadline=Date.now()+(s.rules.mode==='chameleon'?180000:20000);
 }
 chooseTurn(from,catalog){
  const s=this.s,n=s.players.length,m=s.rules.mode;
  for(let j=0;j<n;j++){
   const i=(from+j)%n,p=s.players[i];
   if(!eligible(p,m)||s.tried.includes(p.id))continue;
   s.turn=i;s.bet=null;s.curse=0;s.serial++;
   if(m==='casino'){
    draw(catalog,s);s.stage=0;s.loading=false;s.playAt=0;s.deadline=Date.now()+s.rules.seconds*1000;
   }else if(!s.tried.length){draw(catalog,s);this.load()}
   else this.beginSound();
   return;
  }
  this.reveal();
 }
 question(catalog){
  const s=this.s;s.round++;s.stage=0;s.tried=[];s.phase='play';s.replay=0;s.result=null;s.final=false;
  this.chooseTurn((s.round-1)%s.players.length,catalog);
 }
 reveal(){
  const s=this.s;s.phase='reveal';s.loading=false;s.deadline=0;
  s.final=s.round>=s.total||s.rules.mode==='casino'&&(s.players.some(p=>p.score>=1000000)||s.players.every(p=>!eligible(p,'casino')));
 }
 tick(catalog){
  const s=this.s;if(s.phase!=='play'||Date.now()<s.deadline)return false;
  if(s.loading&&s.players[s.turn].online){this.beginSound();return true}
  this.judge(s.players[s.turn],{type:'timeout'},catalog);return true;
 }
 judge(p,a,catalog){
  const s=this.s,m=s.rules.mode,answer=s.q.right,got=a.type==='answer'&&Array.isArray(a.answer)?a.answer:[];
  if(got.length>3||got.some(x=>typeof x!=='number'&&(typeof x!=='string'||x.length>100)))fail('Неверный ответ');
  const hit=answer.length===got.length&&answer.every((v,i)=>v===got[i]);
  const delta=m==='casino'?(hit?s.bet*([10,5,3,2,1.5][s.stage]-1):-p.score):hit?(m==='fade'?1000-200*s.stage:1000):0;
  p.score+=delta;
  if(hit){p.wins++;p.best=Math.max(p.best,++p.streak)}else{p.misses++;p.streak=0}
  s.history.push({round:s.round,id:p.id,hit,delta,stage:s.stage,answer:got,timeout:a.type==='timeout',right:answer,hero:s.q.a,steal:hit&&s.tried.length>0});
  s.tried.push(p.id);s.result={id:p.id,hit,delta};
  if(hit)this.reveal();else this.chooseTurn(s.turn+1,catalog);
 }
 action(id,a,catalog){
  const s=this.s,p=this.player(id),m=s.rules.mode;
  if(!p.online)fail('Соединение потеряно');
  if(a.serial!==undefined&&a.serial!==s.serial)fail('Этот ход уже завершён');
  if(a.type==='profile'){
   if(s.phase!=='lobby')fail('Партия уже началась');
   const name=String(a.name||'').trim();
   if(!name||name.length>20||/[\x00-\x1f]/.test(name))fail('Ник от 1 до 20 символов');
   if(s.players.some(other=>other!==p&&other.online&&other.name.toLowerCase()===name.toLowerCase()))fail('Этот ник уже занят. Введи другой ник.');
   if(!catalog.avatars.includes(+a.avatar))fail('Выберите портрет');
   p.name=name;p.avatar=+a.avatar;p.ready=false;
  }else if(a.type==='rules'){
   if(id!==s.host||s.phase!=='lobby')fail('Настройки доступны хозяину таверны');
   if(!MODES.includes(a.mode)||![-2,-3,-5,5,10,15,20].includes(+a.rounds)||![30,60,90].includes(+a.seconds))fail('Неверные правила');
   s.rules={mode:a.mode,rounds:+a.rounds,seconds:+a.seconds};s.confirmed=true;s.players.forEach(p=>p.ready=false);
  }else if(a.type==='ready'){
   if(s.phase!=='lobby'||!s.confirmed||!p.name||!p.avatar)fail('Сначала профиль и подтверждение правил');
   p.ready=!p.ready;const active=s.players.filter(p=>p.online);
   if(active.length>=2&&active.every(p=>p.ready)){s.players=active;s.total=s.rules.rounds<0?-s.rules.rounds*active.length:s.rules.rounds;for(const p of active)p.score=m==='casino'?1000:0;this.question(catalog)}
  }else if(a.type==='again'){
   if(id!==s.host||s.phase!=='results')fail('Возврат доступен хозяину');
   s.phase='lobby';s.round=0;s.history=[];s.used=[];s.q=null;s.players=s.players.filter(p=>p.online);s.players.forEach(p=>Object.assign(p,fresh()));
  }else if(a.type==='next'){
   if(id!==s.host||s.phase!=='reveal')fail('Раунд ещё идёт');
   if(s.final)s.phase='results';else this.question(catalog);
  }else{
   if(s.phase!=='play')fail('Сейчас нет активного хода');
   if(this.tick(catalog))return;
   if(a.type==='loaded'){if(s.loading&&!s.loaded.includes(id)){s.loaded.push(id);this.sync()}return}
   if(id!==s.players[s.turn].id)fail('Сейчас ход другого игрока');
   if(s.loading)fail('Ждём подготовку звука');
   if(a.type==='replay'){
    if(m==='casino'&&!s.bet)fail('Сначала ставка');
    if(Date.now()-(s.lastReplay||0)<900)fail('Подожди секунду');
    s.lastReplay=Date.now();s.playAt=s.lastReplay+250;s.replay++;return;
   }
   if(a.type==='more'){if(m!=='fade'||s.stage>=4)fail('Фрагмент уже открыт');s.stage++;s.playAt=Date.now()+250;s.replay++;return}
   if(a.type==='buy'){if(m!=='casino'||s.bet||p.bkb||p.score<100050)fail('После покупки нужно оставить 50 на ставку');p.bkb=true;p.score-=100000;return}
   if(a.type==='bkb'){if(!p.bkb||!s.curse)fail('Нет BKB или помехи');s.curse=0;s.playAt=Date.now()+250;s.replay++;return}
   if(a.type==='bet'){
    if(m!=='casino'||s.bet)fail('Ставка уже сделана');
    if(!Number.isInteger(a.wager)||a.wager<50||a.wager%50||a.wager>p.score||!Number.isInteger(a.stage)||a.stage<0||a.stage>4)fail('Неверная ставка');
    s.bet=a.wager;s.stage=a.stage;s.curse=p.score>100000&&Math.random()<.12?1+Math.floor(Math.random()*3):0;this.load();return;
   }
   if(!['answer','pass'].includes(a.type))fail('Неизвестное действие');
   if(m==='casino'&&!s.bet&&a.type==='answer')fail('Сначала ставка');
   this.judge(p,a,catalog);
  }
 }
 view(id){
  const s={...this.s,me:id,now:Date.now()};delete s.used;delete s.lastReplay;
  if(s.phase==='play'){
   const q=s.q;
   s.q=s.rules.mode==='casino'&&!s.bet?null:{part:q.part,index:q.index,options:q.options,voice:s.rules.mode==='chameleon'?q.v:null};
  }
  if(s.phase!=='results')s.history=[];
  return structuredClone(s);
 }
}
