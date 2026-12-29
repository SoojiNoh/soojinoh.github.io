// 흉내 낸 센서 값. 실제 사람 자료가 아니다. 손의 자리와 방향을 시간 함수로 만들고 거기서 회전과 가속도를 셈한다.
import {add,mul,qmul,axis,YAW,rot} from './math.js';
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const G=r=>Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(6.2831853*r()),mj=t=>{t=t<0?0:t>1?1:t;return t*t*t*(10-15*t+6*t*t)},bump=t=>t<.5?mj(t*2):mj(2-t*2);
const key=(t,K)=>{for(let i=1;i<K.length;i++)if(t<=K[i][0]){const u=mj((t-K[i-1][0])/(K[i][0]-K[i-1][0]));return K[i-1].slice(1).map((v,j)=>v+(K[i][j+1]-v)*u)}return K[K.length-1].slice(1)};
// 돌려주는 값: [yaw,pitch,roll(rad), x,y,z(m)], t=0..1. 앞=-Z
export const DEMO={
 '휘두르기':{T:.65,f:t=>key(t,[[0,0,0,0,0,0,0],[.28,.75,.35,-.3,.12,.1,.05],[.72,-.95,-.35,.45,-.3,-.12,-.12],[1,0,0,0,0,0,0]])},
 '찌르기':{T:.6,f:t=>key(t,[[0,0,0,0,0,0,0],[.42,0,.06,0,-.03,.05,-.38],[1,0,0,0,0,0,0]])},
 '동그라미':{T:1.15,f:t=>{const u=mj(t)*.35+t*.65,a=u*6.2832,w=Math.min(1,Math.min(t,1-t)*8);return[-.38*Math.sin(a)*w,.38*(1-Math.cos(a))*w-.2*w,0,.12*Math.sin(a)*w,.12*(1-Math.cos(a))*w,0]}},
 '들어 올리기':{T:.9,f:t=>key(t,[[0,0,0,0,0,0,0],[.6,0,.95,0,-.03,.42,-.05],[.75,0,.95,0,-.03,.42,-.05],[1,0,.75,0,-.02,.36,-.04]])},
 '붓으로 쓰기':{T:1.5,f:t=>{const s=Math.min(1,Math.min(t,1-t)*10),n=3*t%1,g=n<.6?mj(n/.6):1-mj((n-.6)/.4);return[(.28-.56*g)*s,(-.12*t*2-(n<.6?.1:0)*Math.sin(n/.6*3.1416))*s,.15*s,(-.08+.16*g)*s,-.06*t*s,-.02*s]}},
 '활 당기기':{T:1.7,f:t=>key(t,[[0,0,0,0,0,0,0],[.5,.18,.12,.5,.08,.1,.4],[.78,.18,.12,.5,.08,.1,.41],[.88,-.05,.25,.3,.16,.12,.3],[1,0,0,0,0,0,0]])}};
// 미리 익히기에 쓰는 아무렇게나 만든 동작(보기 6개와 다른 식으로 만든다)
export function randomKind(r){const n=2+Math.floor(r()*4),K=[[0,0,0,0,0,0,0]],rA=.2+r()*1.1,pA=r()*.45,sel=[r()<.6,r()<.6,r()<.35,r()<.5,r()<.5,r()<.5];if(!sel.some(Boolean))sel[0]=true;let t=0;const g=[];for(let i=0;i<n;i++)g.push(.4+r());const s=g.reduce((a,b)=>a+b);for(let i=0;i<n;i++){t+=g[i]/s;const back=i===n-1&&r()<.7;K.push([i===n-1?1:t,...[0,1,2,3,4,5].map(j=>back||!sel[j]?0:(r()*2-1)*(j<3?rA:pA))])}
 const wob=r()<.35?[1+Math.floor(r()*3),r()*.5,r()*.5]:null;return{T:.45+r()*1.2,f:t=>{const v=key(t,K);if(wob){const w=Math.min(1,Math.min(t,1-t)*8),a=t*wob[0]*6.2832;v[0]+=wob[1]*Math.sin(a)*w;v[1]+=wob[2]*(1-Math.cos(a))*w}return v}}}
// 아무 동작도 아닌 움직임. a 묶음은 배우기 재료, b 묶음은 시험에만 쓴다
export const NONE={
 a:{걷기:r=>({T:1+r(),p:1,f:(t,T)=>{const a=t*T*6.28*(1.6+.5*r.k);return[.06*Math.sin(a/2),.05*Math.sin(a),0,.02*Math.sin(a/2),.035*Math.sin(a),.02*Math.cos(a)]}}),
  손목돌리기:r=>({T:.5+r(),f:t=>[0,0,(1+r.k)*bump(t),0,0,0]}),
  둘러보기:r=>({T:1+r(),f:t=>[(r.k-.5)*3*mj(t),.1*bump(t),0,(r.k-.5)*.2*mj(t),0,0]}),
  내려놓기:r=>({T:.6+r()*.7,f:t=>[.2*(r.k-.5)*mj(t),-.9*mj(t),.2*mj(t),0,-.35*mj(t),0]}),
  아무렇게:r=>randomKind(r)},
 b:{전화받기:r=>({T:.7+r()*.6,f:t=>[(.6+r.k*.5)*mj(t),1.1*mj(t),(1+r.k*.5)*mj(t),-.05*mj(t),.45*mj(t),.2*mj(t)]}),
  머리긁기:r=>({T:1.1+r()*.6,f:t=>{const w=Math.min(1,Math.min(t,1-t)*5);return[.15*Math.sin(t*38)*w,.8*w,.4*w,.02*Math.sin(t*38)*w,.4*w,.15*w]}}),
  떨구다잡기:r=>({T:.4+r()*.2,f:t=>[0,(-.4-r.k*.3)*bump(t),.3*bump(t),0,-.15*bump(t),0]}),
  손흔들기:r=>({T:1+r()*.6,f:t=>{const w=Math.min(1,Math.min(t,1-t)*6);return[.1*w,.7*w,(.5+.3*r.k)*Math.sin(t*22)*w,.08*Math.sin(t*22)*w,.1*w,0]}}),
  주머니:r=>({T:.8+r()*.5,f:t=>[-.4*mj(t),-1.4*mj(t),.5*mj(t),.1*mj(t),-.4*mj(t),.15*mj(t)]}),
  앉기:r=>({T:.9+r()*.5,f:t=>[.05*bump(t),-.25*bump(t),0,0,-.45*mj(t),-.1*mj(t)]})}};
// 사람마다 다른 버릇
export const person=r=>({speed:Math.exp(G(r)*.22),amp:Math.exp(G(r)*.2),ax:[0,1,2,3,4,5].map(()=>1+G(r)*.18),tilt:[G(r)*.15,G(r)*.2,G(r)*.35],mix:[0,1,2].map(()=>G(r)*.12),trem:.002+r()*.006,tf:7+r()*4,skew:G(r)*.12,face:r()*6.28});
const bend=(t,k)=>Math.pow(t,Math.exp(k));
// 동작 하나를 초당 60개 센서 값으로. 앞뒤에 쉬는 시간이 붙는다
export function play(kind,p,r,o={}){const v=o.vary??1,T=kind.T/p.speed*Math.exp(G(r)*.1*v),amp=p.amp*Math.exp(G(r)*.1*v),pre=o.pre??.5,post=o.post??.5,h=1/60,N=Math.round((pre+T+post)/h);
 const jit=[0,1,2,3,4,5].map(()=>1+G(r)*.07*v),hold=[G(r)*.08*v,G(r)*.08*v,G(r)*.1*v],sk=p.skew+G(r)*.05*v,ph=r()*9,ph2=r()*9,yaw=p.face+(o.turn||0)+G(r)*.15*v,regrip=o.regrip||0;
 const pose=t=>{let u=(t-pre)/T;const c=kind.f(u<=0?0:u>=1?1:bend(u,sk),T).map((x,i)=>x*amp*p.ax[i]*jit[i]);const y=c[0]+p.mix[0]*c[1],pi=c[1]+p.mix[1]*c[0],ro=c[2]+p.mix[2]*c[0],w=6.2832*p.tf;
  const q=qmul(qmul(qmul(YAW(yaw+y+hold[0]+.02*Math.sin(t*.9+ph)),axis([1,0,0],pi+p.tilt[1]+hold[1]+p.trem*Math.sin(w*t+ph))),axis([0,0,-1],ro+p.tilt[2]+hold[2]+regrip)),[0,0,0,1]);
  const P=rot(YAW(yaw),[c[3]+.004*Math.sin(t*1.3+ph2),c[4]+p.trem*.06*Math.sin(w*t+ph2),c[5]]);return[q,add(P,rot(q,[0,0,-.12]))]};
 const out=[],e=.004,bias=[G(r)*.04,G(r)*.04,G(r)*.04];for(let i=0;i<N;i++){const t=i*h+G(r)*.0008,[q,P]=pose(t),A=pose(t-e)[1],B=pose(t+e)[1],a=[0,1,2].map(k=>(A[k]-2*P[k]+B[k])/(e*e)+bias[k]+G(r)*.09),n=[G(r),G(r),G(r)];out.push({t:i*h,q:qmul(axis([1,0,0],n[0]*.0012),qmul(axis([0,1,0],n[1]*.0012),q)),a})}return out}
export const noneKind=(set,r)=>{const K=Object.keys(NONE[set]),n=K[Math.floor(r()*K.length)];r.k=r();const k=NONE[set][n](r);k.name=n;return k};
