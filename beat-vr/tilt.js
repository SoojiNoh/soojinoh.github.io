// 기울기 -> 걷기 값. 중력 방향만 쓰므로 나침반처럼 옆으로 흘러가지 않는다. 숫자만 다루는 부분이라 따로 시험할 수 있다
const D=180/Math.PI,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DEAD=6,FULL={1:36,2:28,3:20}; // 가운데 6도는 안 움직임. 이 각도에서 가장 빠름(약하게·보통·세게)
// up = 폰에서 본 하늘 쪽 [x,y,z], ang = 화면이 돌아간 각도. 오른쪽이 내려가면 roll +, 윗변을 앞으로 눕히면 pitch +
export function lean(up,ang){const a=ang/D,c=Math.cos(a),s=Math.sin(a),r=up[0]*c-up[1]*s,u=up[0]*s+up[1]*c;if(Math.hypot(up[2],u)<.35)return null;return{roll:-Math.asin(cl(r,-1,1))*D,pitch:Math.atan2(up[2],u)*D}}
const wrap=a=>((a+180)%360+360)%360-180;
export const from=(l,z)=>[wrap(l.roll-z.roll),wrap(l.pitch-z.pitch)];
export function curve(d,full){const g=cl((Math.abs(d)-DEAD)/(full-DEAD),0,1);return Math.sign(d)*(g*g*.45+g*.55)}
// 부드럽게: 0.09초쯤 뒤따라간다
export const ease=(v,to,dt)=>v+(to-v)*(1-Math.exp(-dt/.09));
