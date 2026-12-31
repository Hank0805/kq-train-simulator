// すれ違う電車。運転中と乗車中に、自分と違う形式(2100形・新1000形・1500形のうち、いま使っていない電車)が反対の線路を走ってくる。1500形は6両なので「普通」、ほかは8両。このファイルを消せば、なしで動く
// 走るのは、2本の線路が並んでいる区間だけ(三浦海岸〜京急長沢の手前、京急久里浜〜横浜)。単線の区間では出さない
// 作り物・推定: 来る間隔、速さ(最高 88 km/h。カーブは横向きの加速度 1.2 m/s2 まで)、駅を通過すること、音。ダイヤは調べていない
(()=>{const K=KQR,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),TOP=88/3.6,LAT=1.2,BR=.62,GAP=950;
// A: drive.js の中身 {D, X, LN, V1, V2, V3, homeAt(電車) 三崎口での線路, reset() 影の描き直し}
K.pass=A=>{const{D,X,LN,V1,V2,V3,homeAt}=A,S=X.S,P={on:false,d:0,run:0,v:null,dir:1,lane:'1',sp:0,close:false,want:true,hid:'',n:0};try{P.want=localStorage.getItem('kq_pass')!=='0';}catch{}P.set=on=>{P.want=on;if(!on)P.home();try{localStorage.setItem('kq_pass',on?'1':'0');}catch{}};let was=false,wait=20,keep=null,tv=0,tt=0,lu=null,C=null;
  // 2本の線路が 3.3 m 以上離れている所の番号。10 m ごと。続いている区間は同じ番号、単線は 0
  let DB=null;const run=s=>{const L=LN();if(!DB){const n=Math.floor((L.S1-L.S0)/10);DB=new Uint8Array(n+1);let k=0,b=0;for(let i=0;i<=n;i++){const a=L.at('main',L.S0+i*10),c=L.at('1',L.S0+i*10),w=Math.hypot(a[0]-c[0],a[1]-c[1])>3.3;if(w&&!b)k++;b=w;DB[i]=w?k:0;}}const i=Math.round((s-L.S0)/10);return i<0||i>=DB.length?0:DB[i];};
  const same=(a,b)=>{const r=run(a);if(!r)return false;const e=Math.sign(b-a)*10;for(let s=a;(b-s)*e>0;s+=e)if(run(s)!==r)return false;return run(b)===r;};
  const at=u=>LN().at(P.lane,LN().su(P.lane,u));at.dk=u=>LN().dk?LN().dk(P.lane,LN().su(P.lane,u)):1;
  const ends=()=>P.dir>0?[P.v.HEAD+P.d,P.v.F0+P.d]:[P.v.F0+P.d,P.v.HEAD+P.d];      // [先頭, 最後尾] 線路に沿った長さ
  // カーブで出せる速さ。先頭から最後尾までと、少し先(ブレーキの分だけ余裕がある)のいちばん低い値
  const bend=u=>{const a=at(u-15),b=at(u),c=at(u+15),k=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]),t=Math.abs(Math.atan2(Math.sin(k),Math.cos(k)))/15;return t>1/4000?Math.sqrt(LAT/t):TOP;};
  const goal=()=>{const[h]=ends(),U=LN().us(P.lane,LN().S1-1);let v=TOP;for(let i=0;i<=4;i++)v=Math.min(v,bend(h-P.dir*i*36));for(const q of[30,70,120,180]){const u=h+P.dir*q;if(u<U)v=Math.min(v,Math.sqrt(bend(u)**2+2*BR*q));}return v;};
  P.home=()=>{if(P.sh){P.sh.stop();P.sh=null;}if(!P.on)return;const v=P.v;P.on=P.close=false;P.hid='';if(A.rest)A.rest(v);else{v.place(0,homeAt(v));v.lead(1);(v===V2?K.trB:K.trA).value.copy(keep.tr);}S[v.dt]=keep.dt;S[v.dr]=clamp(keep.dt+(keep.dt?-.004:.004),0,1);A.reset();mute();if(!wait||wait<20)wait=30;};
  let lastV=null;const spawn=()=>{const C5=[V2,V1,V3].filter(v=>v&&v!==D.V&&v.ok()),o=P.only&&C5.includes(P.only)?P.only:C5[(C5.indexOf(lastV)+1)%C5.length],L=LN();if(!o)return false;const LEN=o.HEAD-o.F0+2.5;const a=L.su(D.lane,D.V.F0+D.d),b=L.su(D.lane,D.V.HEAD+D.d),[h,t]=D.dir>0?[b,a]:[a,b],sl=h+D.dir*GAP,e=sl+D.dir*(LEN+25);if(e<L.S0||e>L.S1-5||!same(t,e))return false;
    lastV=o;const tr=(o===V2?K.trB:K.trA).value;keep={dt:S[o.dt],tr:tr.clone()};S[o.dt]=0;S[o.dr]=.004;P.v=o;P.hid=o.id;P.dir=-D.dir;P.lane=P.dir>0?'main':'1';const u=L.us(P.lane,sl);P.d=u-(P.dir>0?o.HEAD:o.F0);P.on=true;P.n++;P.sp=goal();tt=0;P.run=0;lu=null;o.lead(P.dir);o.under(5000);o.place(P.d,at);if(o===V3){const n=X.N5();n.sgk='p';n.sign({ty:3,dest:P.dir>0?0:2});}else if(K.info)K.info.set(P.hid,{dir:P.dir,st:0,i:1});return true;};P.spawn=spawn;
  // p: 場所。そこを相手の電車が通っているか、もうすぐ通るか
  P.over=p=>{if(!P.on)return false;const L=LN(),u=L.us(P.lane,L.so(p.x,-p.z)[0]),[h,t]=ends();return(u-h)*P.dir<Math.max(30,P.sp*2.4)&&(t-u)*P.dir<14;};
  P.tick=dt=>{if(!LN())return;dt=Math.min(dt,.2);if(D.on!==was){was=D.on;if(was&&!P.on)wait=18+Math.random()*22;}
    if(!P.on){if(!D.on||!P.want)return;wait-=dt;if(wait>0)return;wait=spawn()?0:2.5;return;}
    if(D.on&&(D.V===P.v||D.dir===P.dir)){P.home();return;}
    tt-=dt;if(tt<=0){tt=.25;tv=goal();}P.sp+=clamp(tv-P.sp,-BR*dt,.5*dt);const m=P.dir*P.sp*dt;P.d+=m;P.run+=Math.abs(m);const L=LN(),[h,t]=ends(),U=L.us(P.lane,L.S1-1);
    if(P.dir>0?h>U-2:h<U_0()){gone();return;}P.v.place(P.d,at);
    // カメラから見て、通り過ぎて遠くへ行ったら消す
    const c=X.cam.position,s=L.so(c.x,-c.z)[0],uc=L.us(P.lane,s),past=(t-uc)*P.dir,front=(uc-h)*P.dir;P.close=past<130&&front<150;if(P.run>25&&(past>680||front>1700||s<1200)){gone();return;}
    // 音: 先頭が来たときの風、通る間のごう音、台車ごとの音
    const near=Math.max(0,past,front),out=!(S.at&&S.at.w==='car')||D.out;const rel=P.sp+Math.abs(D.v),SD=D.SD,pv=P.v.snd;if(SD&&!P.sh&&front<82&&front>-4&&P.sp>3)P.sh=SD.passby(pv,front,rel,out);if(P.sh)P.sh.set(front,rel,out);      // 音声集の通過音。無ければ下の計算の音
    sound(near,rel,out);
    const k=(h-uc)*P.dir;if(lu!==null&&S.snd&&P.sp>3&&!P.sh){if(lu<0&&k>=0)X.noise(.35,out?420:190,out?.16:.10);for(let i=0;i<P.v.N;i++)for(const y of[3.2,15.2]){const z=i*18+y;if(lu<z&&k>=z)X.noise(.05,out?700:300,out?.045:.02);}}lu=k;};
  const U_0=()=>LN().us(P.lane,LN().S0+40),gone=()=>{P.home();wait=55+Math.random()*60;};
  // ---- 音(計算で作った物)
  const mute=()=>{if(C)C.g.gain.setTargetAtTime(0,C.c.currentTime,.12);};P.mute=mute;
  const sound=(near,v,out)=>{const c=X.AC();if(!c)return;if(!C){const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=l*.9+(Math.random()*2-1)*.1;a[i]=l*3.4;}const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.loop=true;f.type='lowpass';g.gain.value=0;s.connect(f).connect(g).connect(c.destination);s.start();C={c,f,g};}
    const t=c.currentTime,q=S.snd&&!P.sh?1:0,w=1/(1+(near/16)**2);C.f.frequency.setTargetAtTime(out?500+1500*w:260+260*w,t,.06);C.g.gain.setTargetAtTime(q*w*Math.min(1,v/36)*(out?.34:.17),t,.05);};
  return P;};
})();
