// 電車の音(2026-12-29)。利用者提供の音声集(1145編成と2100形。実車の録音を解析して作られた合成音で、録音そのものではない)を、走り方に合わせて鳴らす。このファイルか snd/ を消せば、前からの計算だけの音で動く
// 推定・作り物: カーブのきしみが出る所(半径 320 m より急)、コンプレッサーが動く時、発車の合図のブザーを鳴らす時、マスコンの段ごとの音の高さの差、視点ごとの音量
(()=>{const K=KQR,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
// 音量の割合。mot, run: 音声集の「車内版」に入っている割合に合わせた(モーターと惰行の音)
const MIX={k:{mot:1.15,run:1.0},t:{mot:.95,run:1.15}},ALL=.85;
// A: {D, X, V: いまの電車, mine(k)}
K.sound=A=>{const{D,X}=A,S=X.S,P={k:[{},{}],t:[{},{}]},U={n:{},log:[]};const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const f=()=>A.V().snd;let C=null,out,bus,fx,cp;
  // ---- 読み込み。q.m: 見出し、q.b: 解凍した音
  const load=(v,i)=>{const q=P[v][i];if(q.p)return q.p;return q.p=fetch(`snd/${v}${i}.bin`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(b=>{const d=new DataView(b);if(d.getUint32(0)!==0x4b515331)throw 0;const n=d.getUint32(4,true);q.m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n)));q.d=b;q.o=8+n;q.b={};q.w={};}).catch(()=>{q.bad=true;});};
  const dec=(v,i,k)=>{const q=P[v][i];if(!q.m||q.w[k])return;q.w[k]=1;const m=q.m[k];let c=C;if(m.lo&&O)try{c=new O(1,1,24000);}catch(e){}const one=(c,no)=>{const b=q.d.slice(q.o+m.o,q.o+m.o+m.n);const r=c.decodeAudioData(b,x=>{if(q.b)q.b[k]=x;},no);if(r&&r.catch)r.catch(()=>{});};one(c,()=>{if(c!==C)one(C,()=>{});});};
  const get=(v,i,k)=>{const q=P[v][i];if(!q.b)return null;if(!q.b[k])dec(v,i,k);return q.b[k]||null;};
  const warm=(v,i,L)=>{const q=P[v][i];if(q.m)for(const k of L||Object.keys(q.m))dec(v,i,k);};
  const has=(v,i)=>{const q=P[v][i];return!!q.m&&Object.keys(q.m).every(k=>q.b[k]);};
  U.ok=(k,v=f())=>!!(C&&P[v][0].b&&P[v][0].b[k]);U.doorOk=v=>U.ok('open',v)&&U.ok('close',v);U.run=()=>!!C&&has(f(),1);U.pack=()=>!!(P.k[0].m||P.t[0].m);U.P=P;
  const build=()=>{cp=C.createDynamicsCompressor();cp.threshold.value=-9;cp.ratio.value=6;cp.knee.value=6;out=C.createGain();out.gain.value=ALL;out.connect(cp).connect(C.destination);bus=C.createGain();bus.gain.value=0;bus.connect(out);fx=C.createGain();fx.connect(out);
    for(const k of['up','dn']){mg[k]=C.createGain();mg[k].gain.value=0;mg[k].connect(bus);}};
  const set=(p,v,t=.08)=>p.setTargetAtTime(v,C.currentTime,t);
  // 1回だけの音。o: {g 音量, r 速さ, at はじめる所(秒), len 長さ, wait 待つ(秒)}。返す値で、途中で弱めて止められる
  const shot=(k,o={},v=f())=>{if(!C||!S.snd||C.state!=='running'){U.n[k]=(U.n[k]||0)+1;return null;}const b=get(v,0,k);U.n[k]=(U.n[k]||0)+1;if(!b)return null;const s=C.createBufferSource(),g=C.createGain(),t=C.currentTime+(o.wait||0)+.002;s.buffer=b;s.playbackRate.value=o.r||1;g.gain.value=o.g===undefined?1:o.g;s.connect(g).connect(fx);s.start(t,o.at||0);if(o.len){g.gain.setValueAtTime(o.g||1,t+o.len*.6);g.gain.linearRampToValueAtTime(0,t+o.len);s.stop(t+o.len+.02);}
    return{s,g,stop:(d=.1)=>{g.gain.cancelScheduledValues(C.currentTime);set(g.gain,0,d);try{s.stop(C.currentTime+d*7);}catch(e){}}};};U.shot=shot;
  // ---- 続く音: 惰行(20〜120 km/h)と空調、コンプレッサー
  const LP={};const lset=(v,i,k,g,r=1)=>{const id=v+k;let q=LP[id];if(g<.002&&!q)return;if(!q){const b=get(v,i,k);if(!b)return;const m=P[v][i].m[k],s=C.createBufferSource(),h=C.createGain();s.buffer=b;s.loop=true;s.loopStart=m.a;s.loopEnd=m.b;h.gain.value=0;s.connect(h).connect(bus);s.start(0,m.a+Math.random()*(m.b-m.a)*.9);q=LP[id]={s,h,z:0};}
    set(q.h.gain,g,.09);set(q.s.playbackRate,r,.06);if(g<.002){if(!q.z)q.z=C.currentTime;else if(C.currentTime-q.z>2){try{q.s.stop();}catch(e){}q.h.disconnect();delete LP[id];}}else q.z=0;};U.LP=LP;
  // ---- モーター。速度の表から、いまの速度の音がある場所を求めて、そこから鳴らす。録り方と加速がちがってずれてきたら、短く重ねて置き直す
  const mg={},mt={up:null,dn:null};
  const vAt=(q,p)=>{const T=q.v,x=clamp(p/.25,0,T.length-1.001),i=x|0;return lerp(T[i],T[i+1],x-i);};U.vAt=vAt;
  const tOf=(q,v)=>{const T=q.v,u=T[T.length-1]>T[0];let a=0,b=T.length-1;while(b-a>1){const m=(a+b)>>1;if((T[m]<=v)===u)a=m;else b=m;}const d=T[b]-T[a];return(a+(Math.abs(d)<1e-6?0:clamp((v-T[a])/d,0,1)))*.25;};U.tOf=tOf;
  const kill=(k,d=.05)=>{const m=mt[k];if(!m)return;set(m.g.gain,0,d);try{m.s.stop(C.currentTime+d*7);}catch(e){}mt[k]=null;};
  const motor=(k,v,a,on)=>{const w=f(),q=P[w][1].m&&P[w][1].m[k],b=on&&q&&get(w,1,k);if(!b){kill(k,.09);return;}
    let m=mt[k];const now=C.currentTime,sync=p=>k==='up'?p>q.sw:p<q.sw,end=q.v.length*.25-.6;
    if(m&&m.w!==w){kill(k);m=null;}
    if(m){m.p+=(now-m.t)*m.r;m.t=now;const z=vAt(q,m.p),e=z-v,li=sync(m.p)?Math.max(.8,v*.04):1.6;m.e=e;
      if(Math.abs(e)>li||m.p>end){kill(k,.045);m=null;U.n.re=(U.n.re||0)+1;}else{const r=sync(m.p)&&z>5?clamp(v/z,.96,1.04):1;if(Math.abs(r-m.r)>.002){m.r=r;m.s.playbackRate.setValueAtTime(r,now);}}}
    if(!m){let p=tOf(q,v);const sl=(vAt(q,Math.min(p+.5,end))-vAt(q,p))*2,df=sl-a,li=sync(p)?Math.max(.8,v*.04):1.6;if(Math.abs(df)>.5&&v>3)p=tOf(q,clamp(v-Math.sign(df)*li*.8,0,119));p=clamp(p,0,end-.2);const s=C.createBufferSource(),g=C.createGain();s.buffer=b;g.gain.value=0;set(g.gain,1,.045);s.connect(g).connect(mg[k]);s.start(0,p);mt[k]={s,g,p,t:now,r:1,w,e:0};}};U.mt=mt;
  // ---- 出来事の音
  const TO={door:'doorTo',door1:'doorTo1',door5:'doorTo5'},pd={door:S.doorTo,door1:S.doorTo1,door5:S.doorTo5},VF={door:'t',door1:'k',door5:'k'};      // 1500形(door5)の音は、同じ三菱のインバーターを使う新1000形の物で代用(推定)
let here='',here5=0,bz=0;
  // ドアの動きを音に合わせる。[動き始め, 動き終わり](秒)。音の波形から: 空気の音のあとに動き出し、終わりの「ドン」で止まる
  const DM={k:{o:[.5,2.5],c:[.5,3.35]},t:{o:[.32,2.3],c:[.3,3.17]}},dm={door:9,door1:9,door5:9};
  U.move=(k,h)=>{const v=VF[k],to=S[TO[k]],a=DM[v][to>.5?'o':'c'],t0=dm[k];dm[k]=t0+h;return clamp(S[k]+Math.sign(to-S[k])*Math.max(0,t0+h-Math.max(a[0],t0))/(a[1]-a[0]),0,1);};
  const doors=()=>{for(const k in pd){const to=S[TO[k]];if(to===pd[k])continue;pd[k]=to;const o=to>.5,v=VF[k];if(o?S[k]>.5:S[k]<.5)continue;dm[k]=0;if(D.on&&k===A.V().dr)bz=o?0:1;const ch=!D.VO||D.VO.on;shot((o?'open':'close')+(ch?'':'_dry'),{g:here===v?.8:.5},v);U.log.push((o?'開':'閉')+v);if(U.log.length>60)U.log.shift();air(24);}};
  U.buzz=()=>shot('buzzer',{g:D.ride?.5:.75});      // ドアが閉まって .9 秒あとに合図のブザー(音声集の「発車」の間合い)
  U.notch=(j,big)=>{const n=j===0?'out':'in';shot(n,{g:(big?.3:.55),at:.05,r:1+.02*j});};
  let hn=null;U.horn=on=>{if(on){if(hn)return;const e=shot('electric',{g:D.out?1:.8});hn={e,t:performance.now()};hn.i=setTimeout(()=>{if(hn){hn.a=shot('air',{g:D.out?1:.75});}},350);}else if(hn){clearTimeout(hn.i);if(!hn.a&&hn.e)hn.e.stop(.12);hn=null;}};U.toot=()=>shot('short',{g:.8});
  U.joint=g=>shot('joint',{g:g*.75,at:.10,len:.115,r:.94+Math.random()*.12});
  // すれ違う電車。音は約31 m/s での8両の通過で、2.6 秒の所で先頭が来る。いまの近づく速さに合わせて、鳴らす速さを変える。front: 先頭までの距離(m)、rel: 近づく速さ、out: 車外
  U.passby=(v,front,rel,out)=>{if(!U.ok('passby',v)||C.state!=='running'||!S.snd)return null;const A0=2.6,V0=31,b=get(v,0,'passby'),s=C.createBufferSource(),w=C.createBiquadFilter(),g=C.createGain();let p=clamp(A0-front/V0,0,A0),r=clamp(rel/V0,.55,1.7),t=C.currentTime;w.type='lowpass';w.frequency.value=out?9000:650;g.gain.value=0;s.buffer=b;s.playbackRate.value=r;s.connect(w).connect(g).connect(fx);s.start(0,p);U.n.passby=(U.n.passby||0)+1;
    return{get p(){return p;},end:b.duration-.3,set(front,rel,out){const n=C.currentTime;p+=(n-t)*r;t=n;const e=A0-front/V0-p;r=clamp(rel/V0+e*.8,.5,1.8);set(s.playbackRate,r,.06);set(g.gain,out?.9:.5,.1);set(w.frequency,out?9000:650,.1);return e;},stop(){set(g.gain,0,.12);try{s.stop(C.currentTime+1);}catch(e){}}};};
  // コンプレッサー: 元の空気が減ると動く。運転中は drive.js の圧力計(D.cp)と同じ。乗車中は同じ式をここで計算する
  let mr=830,cpr=false,co=null,ct=0;const air=n=>{mr-=n;},comp=(on,g)=>{const t=C.currentTime;if(on&&!cpr){cpr=true;ct=t;co=shot('comp',{g:g*1.05});}else if(!on&&cpr){cpr=false;if(co)co.stop(.06);co=null;lset(cw,0,'comp_l',0);shot('comp',{g:g*1.05,at:9.35},cw);}
    lset(cw,0,'comp_l',cpr&&t-ct>2.4?g:0);if(cpr&&co&&t-ct>2.4){co.stop(.12);co=null;}};let cw='k';
  // ブレーキの空気。bk: かけている、bl: 遅くなって空気ブレーキに替わった
  let bk=false,bl=false,fl=null,fn=0,lv={up:0,dn:0},pw=0,idle=0,bases=0;
  U.tick=dt=>{here=S.at&&S.at.w==='car'?S.at.k<=8?'t':'k':'';here5=S.at&&S.at.w==='car'?S.at.k:0;doors();if(!C){C=X.AC();if(!C)return;build();}
    if(!bases){bases=1;setTimeout(()=>{const a=f(),b=a==='k'?'t':'k',L=['open','close'];load(a,0).then(()=>{warm(a,0,L);return load(b,0);}).then(()=>warm(b,0,L));},D.on?0:2500);}
    const v=f(),on=!!D.on,k=D.v*3.6,ins=on&&D.mineK(here5)&&!D.out,cab=on&&!D.ride&&!D.out,M=MIX[v];
    if(on&&!P[v][1].p){const o=v==='k'?'t':'k';if(P[o][1].b){P[o][1]={};for(const id in LP)if(id[0]===o)lset(o,1,id.slice(1),0);}load(v,1).then(()=>warm(v,1));}if(on&&P[v][0].m)warm(v,0,['idle','buzzer','electric','air','short','in','out','apply','release','joint','comp','comp_l','flange','close_dry','open_dry']);
    if(!on&&here&&P[here][0].m)warm(here,0,['idle']);
    if(D.VO&&!D.VO.on)for(const q of['k','t'])if(P[q][0].m)warm(q,0,['close_dry','open_dry']);if(D.P&&D.P.on)warm(D.P.v.snd,0,['passby']);
    const talk=D.VO&&performance.now()<(D.VO.till||0);set(bus.gain,S.snd&&C.state==='running'?talk?.6:1:0,talk?.15:.4);set(fx.gain,talk?.65:1,.15);
    // 走る力: + 力行、− 回生ブレーキ
    let F=0;if(on&&S[A.V().dr]<.05){if(D.ride)F=D.a>.35||pw>0&&D.a>.15?clamp(D.a/3.5,.1,1):D.a<-.35||pw<0&&D.a<-.15?-clamp(-D.a/4,.1,1):0;else F=D.eb?0:D.n>0?clamp(D.a/3.5,.12,1)*(D.a>.05||D.v<1?1:0):D.n<0&&D.v>0?-clamp(-D.a/4,.1,1):0;}if(F<0&&k<4)F=0;pw=F;
    const gv=ins?cab?.8:1:D.out?1.2:.6,gd=g=>g*M.mot*gv;for(const q of['up','dn']){const a=q==='up'?F>0:F<0,g=a?gd(.45+.55*Math.abs(F)):0;lv[q]=g;set(mg[q].gain,g,a?.07:.10);motor(q,k,D.a,a);}
    // 惰行と空調。2つの速さの音を混ぜ、高さを速度に合わせる
    const L=[0,20,40,60,80,100,120],x=clamp(k/20,0,6),i=Math.min(5,x|0),r=x-i,gr=M.run*(ins?cab?.85:1:D.out?1.1:.4);for(let j=1;j<7;j++){const w=on&&k>.3?j===i?Math.cos(r*Math.PI/2):j===i+1?Math.sin(r*Math.PI/2):0:0;lset(v,1,'l'+L[j],w*gr,clamp(k/L[j],.72,1.45));}
    const w0=on?i===0?Math.cos(r*Math.PI/2):0:1;for(const q of['k','t'])lset(q,0,'idle',(on&&q===v&&(ins||D.out)?w0*(D.out?.3:1):!on&&here===q?1:0)*MIX[q].run);
    // ブレーキ
    if(on){const br=D.ride?D.a<-.5:D.n<0;if(br&&!bk){bk=true;bl=k<14||D.eb;if(k>.5)shot('apply',{g:D.eb?.9:k<14?.45:.16,r:D.eb?1.08:1});air(10);}if(bk&&!bl&&D.v>0&&k<11){bl=true;shot('apply',{g:.36});}
      if(bk&&(D.ride?D.R.st==='go'&&D.a>.05:D.n>=0)){bk=false;shot('release',{g:k<1?.6:.25});air(6);}
      if(bz){if(S[A.V().dr]<.01){bz+=dt;if(bz>1.9){bz=0;U.buzz();}}}
      if(D.ride){mr-=dt*.25;if(mr<780)U.cp=true;if(mr>880)U.cp=false;if(U.cp)mr+=dt*4.5;}else U.cp=!!D.cp;cw=cpr?cw:v;comp(U.cp,D.out?.5:cab?.22:ins?.30:.35);
      // カーブのきしみ
      const vc=D.R&&D.R.raw&&k>12?D.R.raw(D.d):1000,R=vc<900?vc*vc/1.2:1e5,sq=clamp((320-R)/170,0,1)*clamp((k-12)/18,0,1)*(D.out?.5:.26);U.sq=sq;if(sq>.02){fn-=dt;if(!fl||fn<=0){fl=shot('flange',{g:sq,at:.4});fn=5.2;}}else if(fl){fl.stop(.25);fl=null;fn=0;}
    }else{if(cpr)comp(false,.2);if(fl){fl.stop(.1);fl=null;}bk=bl=false;bz=0;}};
  U.mute=()=>{if(C&&bus){set(bus.gain,0,.05);set(fx.gain,0,.05);}};document.addEventListener('visibilitychange',()=>{if(document.hidden)U.mute();});
  U.st=()=>({C:C&&C.state,sr:C&&C.sampleRate,k:f(),lv,pw,sp:D.v*3.6,e:mt.up?mt.up.e:mt.dn?mt.dn.e:null,p:mt.up?mt.up.p:mt.dn?mt.dn.p:null,loops:Object.keys(LP),n:U.n});
  return U;};
})();
