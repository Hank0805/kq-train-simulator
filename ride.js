// 乗車モード。電車が自動で走り、客室に乗ったまま各駅へ移動できる。駅ではドアが開き、降りている間は電車が待つ。このファイルを消せば、乗車モードなしで動く
// 走り方は drive.js の計算をそのまま使う(加速・減速の上限は資料の値)。推定・作り物: 最高 95 km/h、カーブの速さ(横向きの加速度 1.2 m/s2 まで。線路の曲がり具合から計算)、ふだんのブレーキ 2.6 km/h/s、停車時間、各駅に停まること、折り返し
(()=>{const K=KQR,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// A: drive.js の中身 {D, X, S, LN, SL, dU, dD, want, mine, side, carry, place, end, ui, V, use, reset}
K.ride=A=>{const{D,X}=A,S=X.S,{tip,fade,sheet,el,$,CARS}=X,TOP=95/3.6,LAT=1.2,B1=.72,B0=.34,R0=9,STAY=16;const R={st:'',left:0,q:null,to:null};
  const TY=D.TY,list=()=>A.SL().filter(q=>!q.skip&&(!TY||TY.ok(q.name))),low=()=>TY&&TY.ter()?list()[0]:null,last=()=>{const L=list();return L[L.length-1]||null;},pos=(q,dir)=>q?dir<0?A.dD(q):A.dU(q):0,name=q=>q?q.name:'三崎口';
  const nextOf=(dir,d)=>{const L=list();if(dir>0){const q=L.find(q=>A.dU(q)>d+8);return q?{q,d:A.dU(q)}:null;}if(d<8)return null;for(let i=L.length-1;i>=0;i--)if(A.dD(L[i])<d-8)return{q:L[i],d:A.dD(L[i])};return low()?null:{q:null,d:0};};
  const aboard=()=>!!(S.at&&S.at.w==='car'&&(S.at.k>8)===(A.V().B>0));
  // ---- 線路の曲がり具合から決めた速さの上限。5 m ごと。電車の長さぶんは、いちばん急な所に合わせる
  const VL={};const limits=()=>{const V=A.V(),key=V.tk+D.lane+(TY?TY.ty:'');if(VL[key])return VL[key];const L=A.LN(),end=L?L.us(D.lane,L.S1-1):320,n=Math.floor(end/5),P=[],o=new Float32Array(n+1).fill(1e3),tp=i=>TY&&L?TY.top(L.su(D.lane,i*5)):TOP;for(let i=0;i<=n;i++)P.push(D.at(i*5));
    for(let i=3;i<=n-3;i++){const a=P[i-3],b=P[i],c=P[i+3],k=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]),t=Math.abs(Math.atan2(Math.sin(k),Math.cos(k)))/15;if(t>1/4000)o[i]=Math.sqrt(LAT/t);}
    const w=Math.ceil((V.HEAD-V.F0)/5),m=new Float32Array(n+1),c=new Float32Array(n+1);for(let i=0;i<=n;i++){let x=1e3;for(let j=i;j<=Math.min(n,i+w);j++)x=Math.min(x,o[j]);c[i]=x;m[i]=Math.min(x,tp(i));}      // m[i]: 1号車の先が i*5 m にあるとき
    const f=m.slice(),g=m.slice();for(let i=n-1;i>=0;i--)f[i]=Math.min(f[i],Math.sqrt(f[i+1]**2+2*B1*5));for(let i=1;i<=n;i++)g[i]=Math.min(g[i],Math.sqrt(g[i-1]**2+2*B1*5));return VL[key]={f,g,c,n};};
  const lim=d=>{const L=limits(),i=clamp((A.V().F0+d)/5,0,L.n-1.001),a=i|0,q=D.dir>0?L.f:L.g;return q[a]+(q[a+1]-q[a])*(i-a);};R.lim=lim;R.raw=d=>{const L=limits();return L.c[clamp(Math.round((A.V().F0+d)/5),0,L.n)];};      // R.lim, R.raw: 採点(score.js)も使う。raw は手前のブレーキを入れない、その場所のカーブの速さ(まっすぐなら 1000)
  const stopv=r=>r<=0?0:r<R0?Math.sqrt(2*B0*r):Math.sqrt(2*B0*R0+2*B1*(r-R0)),vt=d=>Math.min(lim(d),stopv((D.goal-d)*D.dir));
  // 目標の速さに合わせる。返す値は km/h/s(drive.js の加速度と同じ単位)
  const ctl=()=>{if(R.st!=='go')return D.v>0?-3:0;const k=D.v*3.6,r=(D.goal-D.d)*D.dir,up=3.5*Math.min(1,38/Math.max(k,1));if(r<=.015)return -1.4;const t=vt(D.d),t1=vt(D.d+D.dir*Math.max(.4,D.v*.3)),ff=D.v>.4&&t1<t?D.v*(t1-t)/Math.max(.4,D.v*.3):0,rs=.045+.0009*k+.00001*k*k+(D.gr||0)*35.3,m=((t-D.v)*.9+(t-D.v<.8?ff:0))*3.6+rs;return clamp(m,-3.8,up);};
  const air=()=>{if(!(D.SD&&D.SD.doorOk(A.V()===D.V1?'k':'t')))X.noise(.9,500,.05);};      // 音声集(sound.js)が使えるときは、そちらがドアの動きを見て鳴らす。閉まってからブザーが鳴り、2.3 秒で発車
  const open=q=>{const V=A.V(),w=q?A.want(q):A.mine(),same=w===A.mine();R.op=V===D.V1||same||!!X.two;if(R.op){A.side(same?1:-1);S[V.dt]=1;air();}};
  const plan=()=>{const n=nextOf(D.dir,D.d);R.to=n;D.goal=n?n.d:D.d;D.nx=null;};
  const setSt=(s,t=0)=>{R.st=s;R.left=t;};
  // 三崎口から見て +o の側(2番線側)は、品川方へ進むとき左
  const exit=q=>{const w=q?A.want(q):A.mine();return w*D.dir>0?'左':'右';};
  // 電車の行先(前面の表示と同じ。上りは泉岳寺、急行の下りは逗子・葉山)。乗れるのは泉岳寺・金沢八景まで
  const bound=dir=>dir>0?K.info?'泉岳寺':name(last()):TY&&TY.dest(-1)?TY.dest(-1)[0]:name(low());R.bound=bound;
  R.stop=()=>{const e=(D.d-D.goal)*D.dir;if(D.run<3&&Math.abs(e)>1)return;D.eb=0;D.done=1;if(X.S.snd&&!(D.SD&&D.SD.ok('release')))X.noise(.5,900,.05);R.q=R.to?R.to.q:R.q;open(R.q);plan();setSt('open',STAY);tip(R.to?name(R.q)+'です':name(R.q)+'です。折り返し、'+bound(-D.dir)+'ゆきになります',5);};
  // 終点での折り返し。最後の駅では、上り線から下り線へ移る(実際の折り返し方ではない)
  const turn=()=>{const go=()=>{D.dir=-D.dir;const L=D.dir<0?'1':'main',d=R.q?pos(R.q,D.dir):0;if(L!==D.lane||Math.abs(d-D.d)>.01){A.carry(()=>{D.lane=L;D.d=d;A.place();});const V=A.V();S[V.dr]=1;open(R.q);}A.V().lead(D.dir);A.reset();plan();setSt('open',8);tip(bound(D.dir)+'ゆきです',5);};if(R.q){setSt('turn');fade(()=>{if(D.ride)go();});}else go();};
  R.tick=dt=>{const V=A.V();
    if(R.st==='open'){if(!aboard()){R.left=Math.max(R.left,5);return;}R.left-=dt;if(R.left>0)return;if(!R.to){turn();return;}const c=CARS[S.at.k-1];if(R.op&&Math.abs(c.iy(S.x,-S.z))>1.05){R.left=1.5;tip('ドアのそばから離れてください',2);return;}S[V.dt]=0;air();setSt('shut');}
    else if(R.st==='shut'){if(!aboard()){S[V.dt]=1;setSt('open',5);return;}if(S[V.dr]<.01){if(D.SD&&(R.left+=dt)<2.3)return;D.done=0;D.run=0;D.jolt=0;R.told=0;setSt('go');tip('次は、'+name(R.to.q)+'です',5);}}
    else if(R.st==='go'){const r=(D.goal-D.d)*D.dir;if(!R.told&&r<420&&D.v>3){R.told=1;tip(`まもなく、${name(R.to.q)}です。お出口は${exit(R.to.q)}側です`,6);}}
    D.n=D.v<.01?-Math.round(V.NB*.6):D.a>.15?clamp(Math.round(D.a/.7),1,5):D.a<-.15?-clamp(Math.round(-D.a/4*V.NB),1,V.NB):0;};
  R.text=()=>{const e=(D.goal-D.d)*D.dir,to=(TY?TY.T[TY.ty].n+' ':'')+bound(D.dir)+'ゆき';if(R.st==='go')return['次は '+name(R.to.q),`${to} ${Math.round(D.v*3.6)}\u00a0km/h・あと\u00a0${e<1000?Math.round(e/10)*10+'\u00a0m':(e/1000).toFixed(1)+'\u00a0km'}`];
    return[name(R.q),R.st==='shut'?'ドアが閉まります':!aboard()?'降りている間は、電車が待っています':R.to?`${to} 発車まで\u00a0${Math.max(1,Math.ceil(R.left))}秒`:'終点です。まもなく折り返します'];};
  // 乗り始める。v: 電車、q: 駅(null は三崎口)、dir: 1 品川方・-1 三崎口ゆき、keep: いま乗っている電車でそのまま出発
  R.start=(v,q,dir,keep)=>{const L0=A.SL().filter(q=>!q.skip);if(!q)dir=1;else if(q===L0[L0.length-1])dir=-1;const wn=TY?TY.use(name(q),TY.ter(TY.sel)===name(q)?1:dir):'';if(q&&q===low())dir=1;if(!keep)X.leave();else if(D.on)A.end(false);A.use(v);const V=A.V(),d=pos(q,dir),lane=q&&dir<0?'1':'main',mv=()=>{D.lane=lane;D.d=d;A.place();};
    if(keep)A.carry(mv);else mv();Object.assign(D,{on:true,ride:1,ctl,out:0,dir,v:0,a:0,n:-3,eb:0,auto:0,run:0,jolt:0,ebUsed:0,lag:0,done:1,up:false,mi:false});R.q=q;A.side(1);if(!keep||S[V.dr]<.5||q)S[V.dr]=1;open(q);plan();V.lead(dir);
    if(!keep){const c=CARS[V.B+3],p=c.w(V===D.V1?14.16:14.363,-.1,V.h);S.sit=null;S.cab=0;S.x=p.x;S.z=p.z;S.y=S.y0=p.y;S.pit=0;const w=q?A.want(q):A.mine(),a=A.side3(c,w);S.yaw=c.yaw-Math.PI/2+a*1.62;S.at={h:p.y,w:'car',k:V.B+4};}
    A.ui(true,1);A.snd(true);A.reset();setSt('open',keep?5:10);tip(wn?wn:keep?'まもなく発車します':'「座る」は、座席のそばで出ます。まもなく発車します',5);};
  // やめる
  R.quit=()=>{if(R.st!=='go'){const n=name(R.q);A.end(false);S[A.V().dt]=R.op?1:0;if(!R.op&&R.q)R.out(true);tip(n+'で乗車モードを終わりました',3);return;}const n=name(R.to.q),g=el('div','','grid'),b=(t,f)=>{const o=el('button',t);o.onclick=()=>{sheet();if(f)fade(f);};g.append(o);};b('乗り続ける');b(`${n}まで進む(早送り)`,()=>R.skip());b(D.PK&&D.PK.on?'電車を検車区にもどして終わる':'三崎口にもどって終わる',()=>D.back());sheet([el('h2','走っている途中です'),g]);};
  R.skip=()=>{A.carry(()=>{D.d=D.goal;A.place();});D.v=D.a=0;D.run=9;A.reset();R.stop();};
  // 反対側のドアが開く駅で、ドアを動かせない車両のとき: ホームと車内を行き来するボタン
  R.out=off=>{const q=R.q,L=A.LN();if(!q||!L)return;const w=A.want(q),V=A.V();if(off){const c=CARS[(S.at?S.at.k:V.B+4)-1],s0=L.so(c.w(9,0,0).x,-c.w(9,0,0).z)[0],q=L.land(s0,(D.lane==='1'?L.od(s0):0)+w*2.75,D.lane),s=q.s,o=q.o,[E,N]=L.pt(s,o),b=L.pt(s+1,o);S.sit=null;S.cab=0;S.at=null;S.x=E;S.z=-N;S.y=S.y0=q.h;S.yaw=Math.atan2(-(b[0]-E),b[1]-N)-w*Math.PI/2;S.pit=0;R.car=c.k;}else{const c=CARS[(R.car||V.B+4)-1],p=c.w(V===D.V1?14.16:14.363,0,V.h);S.x=p.x;S.z=p.z;S.y=S.y0=p.y;S.at={h:p.y,w:'car',k:c.k};}};
  R.gap=()=>R.st==='open'&&!R.op?aboard()?'ホームに出る':'電車に戻る':'';
  R.list=list;R.last=last;R.aboard=aboard;
  // 駅と電車と行き先を選ぶ
  let vi=0,dr=1;R.menu=w=>{const VS=[D.V1,D.V2].filter(v=>v&&v.ok());if(!VS.length)return;if(w)vi=Math.max(0,VS.indexOf(w));const h=[el('h2','電車に乗る')],ok=q=>!TY||TY.ok(name(q),TY.sel),L=A.SL().filter(q=>!q.skip&&ok(q)),hi=L[L.length-1],lo=TY&&TY.ter(TY.sel)?L[0]:null;vi=Math.min(vi,VS.length-1);const tg=(ts,i,f)=>X.pick(ts,i,k=>{f(k);R.menu();});
    h.push(el('p','電車は自動で走ります。車内を歩いたり座ったりしながら移動できます。駅ではドアが開き、降りている間は電車が待ちます。'));if(VS.length>1)h.push(el('h2','電車'),tg(VS.map(v=>v.n),vi,k=>vi=k));if(TY)h.push(...TY.pick(X,A.SL(),()=>R.menu()));if(L.length)h.push(el('h2','行き先'),tg([name(hi)+'ゆき(上り)',name(lo)+'ゆき(下り)'],dr>0?0:1,k=>dr=k?-1:1));h.push(el('h2','乗る駅'));const g=el('div','','grid');for(const q of[null,...L]){if(!q&&(dr<0&&L.length||!ok(null))||q&&(q===hi&&dr>0||q===lo&&dr<0))continue;const b=el('button',name(q));b.onclick=()=>{sheet();fade(()=>R.start(VS[vi],q,dr));};g.append(b);}h.push(g);sheet(h);};
  return R;};
})();
