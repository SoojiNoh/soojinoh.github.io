// 폰 센서. 회전값과 중력 뺀 가속도를 한 묶음으로 준다
import {qinv,rot,qmul,fromEuler,devToHand,axis,dot} from './math.js';
const TX=axis([1,0,0],-Math.PI/2);
export class Sensor{constructor(on){this.on=on;this.dev=null;this.sign=0;this.n=0;this.err='';this.g=9.81}
 async start(){ // 단추를 누른 그 순간에 부른다(아이폰 허락 창)
  if(!window.isSecureContext){this.err='안전한 주소(https)가 아니라 움직임 센서를 쓸 수 없어요';return false}
  try{const a=[];for(const E of[window.DeviceMotionEvent,window.DeviceOrientationEvent])if(E&&E.requestPermission)a.push(E.requestPermission());const r=await Promise.all(a);if(r.some(v=>v!=='granted')){this.err='움직임 센서 허락이 꺼져 있어요. 이 사이트를 닫았다가 다시 열고 「허용」을 눌러 주세요';return false}}catch(e){this.err='움직임 센서 허락을 받지 못했어요: '+e.message;return false}
  this.stop();this.o=e=>{if(e.alpha==null||e.beta==null||e.gamma==null)return;this.dev=fromEuler(e.alpha,e.beta,e.gamma);if(!this.motion||e.timeStamp-this.motion>200)this.out(e.timeStamp,[0,0,0])};
  this.m=e=>{const a=e.accelerationIncludingGravity;if(!a||a.x==null||!this.dev)return;this.motion=e.timeStamp;let v=[a.x,a.y,a.z];const up=rot(qinv(this.dev),[0,0,1]);
   // 아이폰과 안드로이드는 가속도 부호가 반대라 스스로 알아낸다
   this.sign+=(Math.sign(dot(v,up))-this.sign)*(this.sign?.02:1);const s=this.sign<0?-1:1,w=rot(this.dev,v.map(k=>k*s));if(Math.abs(Math.hypot(...w)-this.g)<.4)this.g+=(Math.hypot(...w)-this.g)*.02;w[2]-=this.g;this.raw=w;this.out(e.timeStamp,rot(TX,w))};
  addEventListener('deviceorientation',this.o);addEventListener('devicemotion',this.m);await new Promise(r=>setTimeout(r,700));if(!this.n){this.err='이 기기에서는 움직임 센서 값이 오지 않아요';return false}return true}
 stop(){if(this.o){removeEventListener('deviceorientation',this.o);removeEventListener('devicemotion',this.m)}}
 out(ms,a){this.n++;this.last=performance.now();this.on({t:ms/1000,q:devToHand(this.dev),a})}
 // 보는 폰: 화면을 바라보는 방향
 head(){if(!this.dev)return null;const r=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;return qmul(qmul(TX,this.dev),axis([0,0,1],-r))}}
export async function awake(){let l;const f=async()=>{try{l=await navigator.wakeLock.request('screen');window.dispatchEvent(new CustomEvent('awake',{detail:true}))}catch(e){window.dispatchEvent(new CustomEvent('awake',{detail:false}))}};document.addEventListener('visibilitychange',()=>{if(!document.hidden)f()});await f()}
