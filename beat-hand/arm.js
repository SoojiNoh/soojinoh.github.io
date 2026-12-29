// 회전값만으로 팔을 어림한다.
// 팔꿈치·손목·손 자리 셈은 Google GVR Unity SDK 의 GvrArmModel(Copyright 2016 Google Inc., Apache License 2.0)의 방법과 숫자를 따랐다.
// 바꾼 점: 오른손 좌표(앞=-Z)로 옮김, 키에 따라 크기 바꿈, 뼈 길이가 안 늘어나도록 팔꿈치를 다시 구함(손 자리는 그대로).
import {add,sub,mul,dot,cross,len,norm,clamp,qmul,qinv,rot,axis,fromTo,nlerp,FWD,UP,YAW,heading} from './math.js';
const BASE=1.75,UPPER=.31,FORE=.27; // 기준 키와 뼈 길이(m)
export class Arm{
 constructor(o={}){this.hand=o.hand||'R';this.height=o.height||1.65;this.torso=0;this.bend=.6}
 // 몸통은 손을 크게 움직일 때만 고개 쪽으로 천천히 따라온다. now=true 면 바로 맞춤
 turn(head,gyro,now,dt=1/60){const h=heading(head);if(now){this.torso=h;return}let d=(h-this.torso)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;const k=clamp((gyro-.2)/45,0,.1);this.torso+=d*(1-Math.pow(1-k,dt*60))}
 // q: 손 폰 방향(세상 기준), neck: 목 자리. 관절 자리와 방향을 준다
 solve(q,neck=[0,0,0]){
  const S=this.height/BASE,m=this.hand==='R'?1:-1,T=YAW(this.torso),v=(x,y,z)=>[x*S*m,y*S,-z*S];
  const r=qmul(qinv(T),q),f=rot(r,FWD),pitch=Math.asin(clamp(f[1],-1,1))*180/Math.PI,xy=fromTo(FWD,f);
  const ext=clamp((pitch-7)/53,0,1),total=2*Math.acos(clamp(Math.abs(xy[3]),0,1))*180/Math.PI;
  const k=((1-this.bend)+this.bend*ext*.4)*(1-Math.pow(total/180,6)),L=nlerp([0,0,0,1],xy,k);
  const eq=qmul(qmul(T,qinv(L)),xy),wq=qmul(eq,L);
  const e0=add(neck,rot(T,add(v(.195,-.5,.005),mul(v(-.13,.14,.08),ext))));
  const wrist=add(e0,rot(eq,[0,0,-.25*S])),grip=add(wrist,rot(wq,[0,0,-.05*S])),shoulder=add(neck,rot(T,v(.17,-.2,-.03)));
  // 뼈 길이를 지키는 팔꿈치
  let sw=sub(wrist,shoulder),d=len(sw);const a=UPPER*S,b=FORE*S,D=clamp(d,Math.abs(a-b)+.001,a+b-.001),n=norm(sw),x=(a*a-b*b+D*D)/(2*D),h=Math.sqrt(Math.max(0,a*a-x*x));
  let hint=sub(e0,shoulder);hint=sub(hint,mul(n,dot(hint,n)));if(len(hint)<.02)hint=sub([0,-1,0],mul(n,-n[1]));
  const elbow=add(shoulder,add(mul(n,d>D?x*d/D:x),mul(norm(hint),h)));
  return{shoulder,elbow,elbowRaw:e0,wrist,grip,q,torso:this.torso,ext,stretch:d-D}}
}
