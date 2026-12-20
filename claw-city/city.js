'use strict';
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const english = params.get('lang') === 'en' || (!params.has('lang') && !navigator.language.toLowerCase().startsWith('ko'));
const t = (ko,en) => english ? en : ko;
const base = 'https://psleon24.github.io/claw-city/';
if(english){
  document.documentElement.lang='en';
  document.title="Claw City | 3D claw machines and arcades in Hongdae";
  document.querySelectorAll('[data-en]').forEach(n=>{n.textContent=n.dataset.en});
  document.querySelectorAll('[data-alt]').forEach(n=>{n.alt=n.dataset.alt});
  $('language').textContent='한국어';
  $('language').lang='ko';
  for(const [id,title] of Object.entries({close:'Close video',loop:'Gameplay in a claw arcade',prev:'Previous scene',next:'Next scene',copy:'Meetup link'})) $(id).setAttribute('aria-label',title);
  $('movie').querySelector('video').setAttribute('aria-label','Claw City, Korean gameplay trailer');
}
$('language').onclick=()=>{
  const url=new URL(location.href);
  url.searchParams.set('lang', english?'ko':'en');
  location.assign(url);
};
const campaign=params.get('from');
if (['friend','reel','meet','calendar'].includes(campaign)){
  for (const link of document.querySelectorAll('[data-install]')) {
    const url=new URL(link.href);
    url.searchParams.set('referrer','utm_source=claw_city&utm_medium='+campaign+'&utm_campaign=hongdae9');
    link.href=url;
  }
}
const loop=$('loop'), dialog=$('movie'), clip=dialog.querySelector('video');
const films = [...document.querySelectorAll('.movies video')];
for(const film of films){
  if(english)film.querySelector('track[srclang="en"]').default=true;
  film.addEventListener('play',()=>{
    for(const other of films)if(other!==film)other.pause();
  });
}
clip.addEventListener('play',()=>films.forEach(film=>film.pause()));
let resume=false;
const toggle=$('toggle');
function updateToggle(){
  toggle.hidden=false;
  toggle.classList.toggle('resume',loop.paused);
  toggle.setAttribute('aria-label',loop.paused?t('재생','Play loop'):t('일시정지','Pause loop'));
}
loop.addEventListener('play',updateToggle);
loop.addEventListener('pause',updateToggle);
loop.addEventListener('error',()=>{toggle.hidden=true});
function animate(){loop.play().catch(updateToggle)}
toggle.onclick=()=>loop.paused ? animate() : loop.pause();
updateToggle();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) animate();
$('trailer').onclick=()=>{
  if(!dialog.showModal){location.assign(clip.src);return}
  resume=!loop.paused;
  loop.pause();
  dialog.showModal();
  clip.play().catch(()=>{});
};
dialog.addEventListener('close',()=>{
  clip.pause();
  clip.currentTime=0;
  if(resume)animate();
});
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
$('close').onclick=()=>dialog.close();
let current=0, start=null;
const photos=[...$('shots').children], cards=[...$('steps').children];
function show(offset){
  current=(current+offset+photos.length)%photos.length;
  photos.forEach((photo,i)=>{photo.hidden=cards[i].hidden=(i!==current)});
  $('pos').textContent=String(current+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0');
}
$('prev').onclick=()=>show(-1);
$('next').onclick=()=>show(1);
$('shots').onpointerdown=e=>{start=e.clientX};
$('shots').onpointerup=e=>{if(start!==null&&Math.abs(start-e.clientX)>45)show(Math.sign(start-e.clientX));start=null};
$('shots').onpointercancel=()=>{start=null};
// Saturday 12:00 UTC equals 21:00 Seoul time, including across year boundaries.
function meeting(now){
  const d=new Date(now);
  let target=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+(6-d.getUTCDay()),12);
  if(now>=target+1800000) target+=604800000;
  return target;
}
const timestamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
let last=0;
function schedule(){
  const now=Date.now(), next=meeting(now), live=now>=next;
  const mins=Math.ceil((next+(live?1800000:0)-now)/60000);
  const when=new Intl.DateTimeFormat(english?'en-US':'ko-KR',{month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Seoul'}).format(next);
  $('date').textContent=when;
  const days=Math.floor(mins/1440),hours=Math.floor(mins/60%24),minutes=mins%60;
  const left=days?t(days+'일',days+'d')+(hours?t(' '+hours+'시간',' '+hours+'h'):'')
    :(hours?t(hours+'시간 ',hours+'h '):'')+t(minutes+'분',minutes+'m');
  $('count').textContent=live?t('지금 모임 시간','Meetup time'):left+t(' 남음',' left');
  if(next===last)return;
  last=next;
  const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Claw City//Hongdae//KO','BEGIN:VEVENT',
    'UID:clawcity9-'+next+'@psleon24.github.io','DTSTAMP:'+timestamp(now),'DTSTART:'+timestamp(next),'DTEND:'+timestamp(next+1800000),
    'SUMMARY:'+t('도시 속 인형뽑기 · 게임 안에서 만나요','Claw City in-game meetup'),
    'LOCATION:'+t('게임 속 홍대입구역 9번 출구','In-game Hongik Univ. Station Exit 9'),
    'URL:'+base+'?from=calendar','END:VEVENT','END:VCALENDAR',''].join('\r\n');
  if($('calendar').href.startsWith('blob:')) URL.revokeObjectURL($('calendar').href);
  $('calendar').href=URL.createObjectURL(new Blob([data],{type:'text/calendar;charset=utf-8'}));
}
schedule();
setInterval(schedule,10000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
$('invite').onclick=async ()=>{
  const url=base+'?from=friend'+(english?'&lang=en':'');
  const date=new Intl.DateTimeFormat(english?'en-US':'ko-KR',{month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Seoul'}).format(meeting(Date.now()));
  const text=t('도시 속 인형뽑기 같이 할래? '+date+' 밤 9시(한국 시간)에 게임 속 홍대입구역 9번 출구에서 만나자!','Play Claw City together? Meet at Exit 9 of Hongik Univ. Station in the game on '+date+' at 9 PM Seoul time.');
  $('msg').textContent='';
  $('copy').hidden=true;
  if(navigator.share){
    try{await navigator.share({title:t('도시 속 인형뽑기','Claw City'),text,url});return}
    catch(e){if(e.name==='AbortError')return}
  }
  try{
    await navigator.clipboard.writeText(text+'\n'+url);
    $('msg').textContent=t('약속 시간과 초대 링크를 복사했어요.','Copied the time and invite link.');
  }catch{
    $('copy').value=url;
    $('copy').hidden=false;
    $('copy').select();
    $('msg').textContent=t('선택된 링크를 복사해 주세요.','Copy the selected link.');
  }
};
