// 작은 벡터·쿼터니언 셈. 화면 없이도(시험에서도) 돈다. q=[x,y,z,w], 앞=-Z 위=+Y 오른쪽=+X, 미터
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a);
export const norm=a=>{const l=len(a)||1;return mul(a,1/l)},clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const qinv=q=>[-q[0],-q[1],-q[2],q[3]],qnorm=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)};
export const rot=(q,v)=>{const u=[q[0],q[1],q[2]],t=mul(cross(u,v),2);return add(add(v,mul(t,q[3])),cross(u,t))};
export const axis=(a,r)=>{const s=Math.sin(r/2);return[a[0]*s,a[1]*s,a[2]*s,Math.cos(r/2)]};
export const fromTo=(a,b)=>{const d=dot(a,b);if(d<-.999999)return[0,1,0,0];const c=cross(a,b);return qnorm([c[0],c[1],c[2],1+d])};
export const nlerp=(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1;return qnorm(a.map((v,i)=>v+(s*b[i]-v)*t))};
export const FWD=[0,0,-1],UP=[0,1,0],YAW=r=>axis(UP,r);
export const heading=q=>{const f=rot(q,FWD);if(Math.abs(f[1])>.95){const u=rot(q,f[1]>0?[0,-1,0]:UP);return Math.atan2(-u[0],-u[2])}return Math.atan2(-f[0],-f[2])};
// 폰을 리모컨처럼 쥔 방향: 폰 위쪽(+Y)이 앞, 화면이 하늘. 센서 방향(위=Z) -> 손 방향(위=Y)
const T=axis([1,0,0],-Math.PI/2),Ti=qinv(T);export const devToHand=d=>qmul(qmul(T,d),Ti);
// 센서 이벤트 각도 -> 센서 방향(규격의 Z-X'-Y'' 차례)
export const fromEuler=(a,b,g)=>{const R=Math.PI/180;return qmul(qmul(axis([0,0,1],a*R),axis([1,0,0],b*R)),axis([0,1,0],g*R))};
// 두 방향 사이 회전 속도(rad/s, 바깥 기준)
export const omega=(q0,q1,dt)=>{let d=qmul(q1,qinv(q0));if(d[3]<0)d=d.map(v=>-v);const s=Math.hypot(d[0],d[1],d[2]);if(s<1e-9)return[0,0,0];return mul([d[0]/s,d[1]/s,d[2]/s],2*Math.atan2(s,d[3])/dt)};
