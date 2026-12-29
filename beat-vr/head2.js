// 고개 방향. 센서 값은 처음부터 끝까지 쿼터니언으로만 다룬다.
import {Quaternion,Vector3} from './lib/three.module.js';
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1),R=Math.PI/180;
const UP=new Quaternion().setFromAxisAngle(X,-Math.PI/2), a=new Quaternion(),b=new Quaternion(),c=new Quaternion(),f=new Vector3();
export const screenAngle=()=>(screen.orientation&&typeof screen.orientation.angle==='number')?screen.orientation.angle:(window.orientation||0);
// 센서 이벤트(알파·베타·감마) -> 기기 방향 쿼터니언. 규격의 회전 차례 Z-X'-Y'' 그대로 곱한다.
export const fromEvent=(al,be,ga,o)=>o.setFromAxisAngle(Z,al*R).multiply(b.setFromAxisAngle(X,be*R)).multiply(c.setFromAxisAngle(Y,ga*R));
// 기기 방향(위=Z) -> 카메라 방향(위=Y), 화면이 돌아간 각도만큼 되돌림
export const toCamera=(dev,ang,o)=>o.copy(UP).multiply(dev).multiply(a.setFromAxisAngle(Z,-ang*R));
// 수평 방향만 뽑기. 거의 똑바로 위·아래를 볼 때는 머리 위쪽 방향으로 정한다.
export function heading(q){f.set(0,0,-1).applyQuaternion(q);if(Math.abs(f.y)>.9){const dn=f.y<0;f.set(0,dn?1:-1,0).applyQuaternion(q)}return Math.atan2(-f.x,-f.z)}
const why=n=>({NotReadableError:'이 기기에는 기울기 센서가 없어요',NotAllowedError:'기울기 센서가 막혀 있어요',SecurityError:'기울기 센서가 막혀 있어요'})[n]||'기울기 센서 오류('+n+')';
export const asks=typeof DeviceOrientationEvent!=='undefined'&&!!DeviceOrientationEvent.requestPermission; // 아이폰·아이패드
export class Head{
 constructor(){this.dev=new Quaternion();this.raw=new Quaternion();this.q=new Quaternion();this.kind='touch';this.n=0;this.last=0;this.rec=0;this.need=true;this.dy=0;this.dp=0;this.err='';this.live=false;this.turned=false;this.side=90;this.laid=0;this.gx=0}
 // 화면이 세로인데 그림을 눕혀 그릴 때(turned)는 화면 각도에 눕힌 쪽(90 또는 270)을 더한다
 get ang(){return screenAngle()+(this.turned?this.side:0)}
 // 중력으로 폰이 어느 쪽으로 누웠는지 본다. 거의 세로거나 바닥을 볼 때는 앞의 값을 그대로 쓴다
 lie(){f.set(0,0,1).applyQuaternion(c.copy(this.dev).invert());this.gx=f.x;const s=f.x>.5?90:f.x<-.5?270:0;if(!s||this.kind==='touch')return;if(s!==this.side&&this.turned){this.side=s;if(this.onside)this.onside()}}
 async start(){ // 반드시 단추를 누른 안에서 부른다(아이폰 허락 창)
  this.stop();this.need=true;this.laid=0;this.denied=false;this.err='';const t0=performance.now();
  if(!window.isSecureContext){this.err='안전한 주소(https 또는 localhost)가 아니라 기울기 센서를 쓸 수 없어요';return false}
  if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){try{if(await DeviceOrientationEvent.requestPermission()!=='granted'){this.err='기울기 센서 허락이 꺼져 있어요';this.denied=true;this.quick=performance.now()-t0<400;return false}}catch(e){this.err='기울기 센서 허락을 받지 못했어요';this.denied=true;this.quick=false;console.warn(e.message);return false}}
  if('RelativeOrientationSensor'in window&&await this.tryGeneric())return true;
  return await this.tryEvent()}
 tryGeneric(){return new Promise(ok=>{let s,done=false;const end=v=>{if(done)return;done=true;if(!v&&s)s.stop();ok(v)};try{s=new RelativeOrientationSensor({frequency:60});s.onreading=()=>{const v=s.quaternion;if(!v)return;this.dev.set(v[0],v[1],v[2],v[3]);this.hit('sensor');end(true)};s.onerror=e=>{this.err=why(e.error.name);if(done)this.live=false;end(false)};this.s=s;s.start()}catch(e){this.err=why(e.name);end(false)}setTimeout(()=>end(false),1500)})}
 tryEvent(){return new Promise(ok=>{this.h=e=>{if(e.alpha==null||e.beta==null||e.gamma==null)return;fromEvent(e.alpha,e.beta,e.gamma,this.dev);this.hit('event');ok(true)};window.addEventListener('deviceorientation',this.h);setTimeout(()=>{if(this.kind!=='event')this.err=this.err||'기울기 센서 값이 오지 않아요';ok(this.kind==='event')},1500)})}
 hit(k){if(this.kind!==k)this.first=performance.now();this.kind=k;this.n++;this.last=performance.now();this.live=true}
 stop(){if(this.s){this.s.onreading=null;this.s.stop();this.s=null}if(this.h){window.removeEventListener('deviceorientation',this.h);this.h=null}this.kind='touch';this.live=false}
 drag(dx,dy){this.dy+=dx*.0045;this.dp=Math.max(-1.45,Math.min(1.45,this.dp+dy*.0045))}
 recenter(){if(this.kind==='touch'){this.dy=0;this.dp=0}else this.rec=heading(this.raw)}
 // 바탕 방향(yaw)을 더한 최종 머리 방향
 update(yaw){if(this.kind==='touch')return this.q.setFromAxisAngle(Y,yaw+this.dy).multiply(b.setFromAxisAngle(X,this.dp));
  this.lie();toCamera(this.dev,this.ang,this.raw);if(this.need){this.recenter();const t=performance.now();if(this.turned&&Math.abs(this.gx)<.7&&t-this.first<12000)this.laid=t;if(t-Math.max(this.first,this.laid)>400)this.need=false}return this.q.setFromAxisAngle(Y,yaw-this.rec).multiply(this.raw)}
}
