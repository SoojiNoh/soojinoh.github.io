// 핸들 폰: 기울기로 비트를 걷게 한다. 벽 쪽 약속(M;좌우;앞뒤;돌기;보기;시각)은 막대 조종과 똑같다.
import {Head} from './head2.js';
import {Studio} from './link2.js';
import {Quaternion,Vector3} from './lib/three.module.js';
import {lean,from,curve,ease,FULL,DEAD} from './tilt.js';
const $=i=>document.getElementById(i),now=()=>performance.now();
const HOST=(location.hash.match(/^#((?:\d{1,3}\.){3}\d{1,3}:58\d{3})$/)||[])[1];
const Z=['키보드 · 여행 시작','0과 1','1역 USB 포트','길 · 회로 선','2역 칩셋','칩셋이 이어 주는 곳','3역 전원부','4역 CPU','5역 RAM','6역 SSD','7역 그래픽카드','8역 모니터 출력','9역 LAN','시작 · BIOS','시계 · CMOS 건전지','정리 · 비트의 길'];
const cfg={turn:false,sens:2};let saveBad=false;
try{const o=JSON.parse(localStorage.getItem('beathandle')||'{}');if(typeof o.turn==='boolean')cfg.turn=o.turn;if(FULL[o.sens])cfg.sens=o.sens}catch(e){saveBad=true}
const save=()=>{try{localStorage.setItem('beathandle',JSON.stringify(cfg))}catch(e){saveBad=true}};
const txt=(e,t)=>{if(e.textContent!==t)e.textContent=t};
// ---- 이음. 기울기 값은 강의실 컴퓨터와 바로 이어졌을 때만 보낸다(조종 화면을 거치면 그 화면의 「멈춤」 값과 섞인다)
class Link extends Studio{
 up(m){if(m!=='V;1')super.up(m)} // 비트 자리 값은 안 받는다
 get direct(){return !!(this.dc&&this.dc.readyState==='open'&&this.v2)}
 get can(){return this.direct&&this.driver&&this.live}
 move(v){if(!this.direct||!this.driver)return false;if(this.dc.bufferedAmount>400)return false;this.dc.send('M;'+v.map(x=>Math.round(x*1000)).join(';')+';'+now().toFixed(1));return true}
 lost(){this.rejoin=true;halt();super.lost()}
 msg(m){if(m[0]==='X'||m[0]==='Q'||m[0]==='N')halt();if(m[0]==='X')this.rejoin=true;super.msg(m);if(m[0]==='S')this.role()}
 // 처음 시작할 때, 또는 내가 조종하다 끊겼다 이어졌을 때만 조종을 다시 가져온다. 다른 폰이 일부러 가져갔으면 빼앗지 않는다
 role(){if(!run||!this.direct)return;if(this.driver){this.drove=true;this.rejoin=false}else if(this.st&&this.st.role!=='driver'){if(this.rejoin&&(this.drove||!this.asked)){this.asked=true;this.up('C;take')}else{this.drove=false;halt()}this.rejoin=false}show()}
}
let link=null,run=false,zero=null,val=[0,0],amt=0,out=[0,0,0,0],lastT=now(),why='';const held=new Map(),head=new Head();window.__h={get out(){return out},get link(){return link},head,held,cfg,get zero(){return zero},get why(){return why},sent:0};
const inv=new Quaternion(),U=new Vector3();
// 크롬은 폰이 가만히 있으면 방향 값을 새로 안 준다. 그래서 늘 오는 움직임 값(devicemotion)으로 센서가 살아 있는지 본다. 그 값이 없는 폰은 5초까지 기다린다
let beat=0;addEventListener('devicemotion',e=>{const a=e.accelerationIncludingGravity;if(a&&a.x!=null)beat=now()});
function tilt(){if(!head.live||now()-Math.max(head.last,beat)>(beat?700:5000))return null;head.lie();U.set(0,0,1).applyQuaternion(inv.copy(head.dev).invert());return lean([U.x,U.y,U.z],head.ang)}
// 멈춤은 부드럽게 하지 않고 그 자리에서 0
function halt(){for(const g of held.values())g.classList.remove('on');held.clear();still()}
function still(){val=[0,0];amt=0;out=[0,0,0,0];if(link)link.move(out)}
function tick(){if(!run)return;const t=now(),dt=Math.min(.2,(t-lastT)/1000);lastT=t;const l=tilt();let d=[0,0];if(l){if(!zero&&(held.size||!shownZero)){zero=l;shownZero=true}if(zero)d=from(l,zero)}
 why=document.hidden?'화면이 가려짐':!link.can?'조종 못 함':!l?'기울기 값 없음':!held.size?'손을 뗌':'';
 if(why){if(out.some(x=>x))still();else{val=[0,0];amt=0;link.move(out)}}
 else{const F=FULL[cfg.sens];amt=Math.min(1,amt+dt/.2);val=[ease(val[0],curve(d[0],F)*amt,dt),ease(val[1],curve(d[1],F)*amt,dt)].map(x=>Math.abs(x)<.004?0:x);out=cfg.turn?[0,val[1],val[0]*.8,0]:[val[0],val[1],0,0];if(link.move(out))__h.sent++}
 const k=44/FULL[cfg.sens],x=d[0]*k,y=-d[1]*k,m=Math.hypot(x,y),c=m>44?44/m:1;$('pt').setAttribute('transform',`translate(${(x*c).toFixed(1)} ${(y*c).toFixed(1)})`);$('pt').setAttribute('fill',why?'#8d9ad0':'#D97757');$('dead').setAttribute('r',DEAD*k);show(l)}
let shownZero=false;setInterval(tick,40);
function recenter(){zero=null;shownZero=false;val=[0,0]}
let note='',noteT=0;const tell=s=>{note=s;noteT=now()+2500};
function show(l){const s=link.st,drv=link.driver,ok=link.can;let m;
 if(link.end)m=link.state;else if(!link.live)m=link.why&&!link.direct?link.why:link.state==='연결됨'?'다시 잇는 중':link.state;else if(!link.direct)m='강의실 컴퓨터와 바로 잇는 중. 조금만 기다려 주세요';else if(!s.game)m='비트를 켜는 중이에요';else if(!drv)m='다른 폰이 조종 중이에요';else if(l===null)m='기울기 값이 오지 않아요. 나갔다 다시 시작해 주세요';else m=held.size?'움직이는 중':'이 폰이 핸들이에요';
 if(note&&now()<noteT)m=note;txt($('msg'),m);$('dot').className=ok&&l!==null?'ok':link.live?'wait':'';$('pl').classList.toggle('off',!ok);
 const w=$('where'),a=s&&s.zone>=0?Z[s.zone]||'':'준비 중',b=!s?'':s.paused?'잠시 멈췄어요':cfg.turn?'좌우로 기울이면 돌아요':'좌우로 기울이면 옆으로 가요';if(w.dataset.k!==a+b){w.dataset.k=a+b;w.textContent=a;const e=document.createElement('small');e.textContent=b;w.append(e)}
 const other=!!(link.live&&link.direct&&s.game&&!drv);$('take').style.display=other?'block':'none';$('go').style.display=other?'none':'';
 for(const e of document.querySelectorAll('[data-c],#pause,#cap'))e.disabled=!drv;const v=!!s&&s.vol!==undefined;$('vd').disabled=$('vu').disabled=!drv||!v;txt($('vt'),v?'소리 '+s.vol:'소리는 벽PC 에서');txt($('pause'),s&&s.paused?'이어서':'멈춤');txt($('cap'),s&&s.hud===2?'자막 켜기':'자막 끄기')}
function face(){txt($('turn'),cfg.turn?'좌우 기울기: 돌기':'좌우 기울기: 옆으로 걷기');txt($('sens'),'빠르기: '+['','천천히','보통','빠르게'][cfg.sens])}face();
// ---- 손잡이: 누르고 있는 동안만 움직인다
for(const g of[$('gl'),$('gr')]){const up=e=>{if(held.get(e.pointerId)!==g)return;held.delete(e.pointerId);if(![...held.values()].includes(g))g.classList.remove('on');if(!held.size)still()};
 g.addEventListener('pointerdown',e=>{e.preventDefault();if(!link||!link.can)return;try{g.setPointerCapture(e.pointerId)}catch(x){console.warn(x.name)}if(!held.size)amt=0;held.set(e.pointerId,g);g.classList.add('on')});for(const n of['pointerup','pointercancel','lostpointercapture'])g.addEventListener(n,up)}
for(const n of['blur','pagehide','freeze'])addEventListener(n,halt);document.addEventListener('freeze',halt);
document.addEventListener('visibilitychange',()=>{halt();if(!document.hidden&&run)keep()});
for(const n of['contextmenu','gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
// ---- 단추
for(const b of document.querySelectorAll('[data-c]')){let t=0;const old=b.textContent,rest=()=>{clearTimeout(t);t=0;b.classList.remove('sure');b.textContent=old};b.onclick=()=>{if(b.dataset.ask&&!t){b.classList.add('sure');b.textContent=b.dataset.ask;t=setTimeout(rest,3000);return}if(t)rest();link.cmd(b.dataset.c)}}
$('pause').onclick=()=>link.cmd(link.st&&link.st.paused?'resume':'pause');$('cap').onclick=()=>link.cmd('hud'+(link.st&&link.st.hud===2?0:2));const vol=d=>link.cmd('vol'+Math.max(0,Math.min(100,link.st.vol+d)));$('vd').onclick=()=>vol(-10);$('vu').onclick=()=>vol(10);
$('take').onclick=()=>link.up('C;take');$('rec').onclick=()=>{recenter();tell('지금 각도를 가운데로 맞췄어요')};$('more').onclick=()=>{halt();$('sheet').classList.add('on')};$('close').onclick=()=>$('sheet').classList.remove('on');
$('turn').onclick=()=>{halt();cfg.turn=!cfg.turn;save();face();if(saveBad)tell('이 폰에는 설정이 저장되지 않아요')};$('sens').onclick=()=>{cfg.sens=cfg.sens%3+1;save();face();if(saveBad)tell('이 폰에는 설정이 저장되지 않아요')};
// ---- 화면: 늘 가로. 폰이 세로로 잠겨 있으면 그림을 돌려 그린다
function size(){const w=innerWidth,h=innerHeight,t=run&&h>w,v=$('pl').style;head.turned=t;v.width=(t?h:w)+'px';v.height=(t?w:h)+'px';v.transform=!t?'none':head.side===90?`translateX(${w}px) rotate(90deg)`:`translateY(${h}px) rotate(-90deg)`}
const turned=()=>{halt();recenter();size()};let was='';addEventListener('resize',()=>{const k=innerWidth>innerHeight;if(k!==was){was=k;turned()}else size()});head.onside=turned;if(screen.orientation)screen.orientation.addEventListener('change',turned);
let wake=null;async function keep(){if(!('wakeLock'in navigator)){tell('화면 자동 꺼짐 시간을 늘려 주세요');return}try{wake=await navigator.wakeLock.request('screen')}catch(e){tell('화면 꺼짐 막기를 켜지 못했어요')}}
// 폰이 실제로 눕혀진 뒤에 그쪽으로 붙잡는다. 너무 일찍 붙잡으면 세로로 굳는다(S9 에서 실제로 그랬다)
async function side(){for(let i=0;i<30&&!screen.orientation.type.startsWith('landscape');i++)await new Promise(r=>setTimeout(r,50));if(screen.orientation.type.startsWith('landscape'))await screen.orientation.lock(screen.orientation.type)}
async function start(){const perm=head.start(); // 누른 그 순간에 허락을 묻는다. 앞에 기다림을 두면 아이폰이 거절한다
 $('start').disabled=true;txt($('err'),'');const el=document.documentElement;let full=null;if(el.requestFullscreen)full=el.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation.lock('landscape')).then(side).catch(e=>console.warn('가로 전체 화면 안 됨',e.name));
 const ok=await perm;$('start').disabled=false;if(!ok){if(document.fullscreenElement)document.exitFullscreen();txt($('err'),head.denied?(head.quick?'허락 창이 뜨지 않고 막혔어요. 사파리를 완전히 껐다 켠 뒤 다시 열고 「허용」을 눌러 주세요.':'「핸들 시작」을 다시 누르고 「허용」을 눌러 주세요.'):head.err+'. 이 폰은 핸들로 쓸 수 없어요.');return}
 await full;run=true;link.rejoin=true;link.asked=false;link.drove=false;recenter();$('menu').style.display='none';$('pl').classList.add('on');was=innerWidth>innerHeight;size();keep();show()}
function leave(){halt();run=false;head.stop();$('sheet').classList.remove('on');$('pl').classList.remove('on');$('menu').style.display='flex';if(wake){wake.release();wake=null}if(document.fullscreenElement)document.exitFullscreen()}
document.addEventListener('fullscreenchange',()=>{halt();if(!document.fullscreenElement&&run)leave()});
$('start').onclick=start;const back=()=>{leave();link.bye();window.close();txt($('sst'),'이 창을 닫고 조종 화면으로 돌아가 주세요')};$('back').onclick=$('back2').onclick=back;
if(HOST&&window.opener){const s=t=>txt($('sst'),t==='연결됨'?'● 스튜디오와 이어졌어요':t);link=new Link(HOST,s);s('스튜디오와 잇는 중…')}
else{$('start').style.display=$('back').style.display='none';txt($('sst'),'비트 폰 조종 화면에서 「핸들로 쓰기」를 눌러 열어 주세요.')}
