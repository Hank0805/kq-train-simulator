// 車内放送とドアチャイム(2026-12-29)。運転・乗車モードで、端末の読み上げの声が次の駅・お出口を知らせ、ドアの開け閉めでチャイムが鳴る。このファイルを消せば、なしで動く
// 作り物: 文は自分で書いた一般的な言い方(実際の放送の文は確かめられていない)。声は端末の読み上げで、実際のアナウンスの声ではない。チャイムは、音声集(sound.js)が無いときだけ自作の音。録音と駅メロディーは使っていない
(()=>{const K=KQR;
// 漢字のまま読ませる駅。ほかは読み違えをさけて、かたかなで読ませる(読みは info.js の ST)
const SAFE=new Set(['横浜','品川','三浦海岸','横須賀中央','平和島']),EX={'泉岳寺':'センガクジ','逗子・葉山':'ズシ、ハヤマ'};
// A: {D, X, exit}。exit(駅): お出口の側(左・右)。駅が null なら三崎口
K.voice=A=>{const{D,X}=A,S=X.S,U={on:true,log:[],chimes:0},sy=window.speechSynthesis||null;try{U.on=localStorage.getItem('kq_vo')!=='0';}catch(e){}
  const kata=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
  const yomi=U.yomi=n=>{if(EX[n])return EX[n];if(SAFE.has(n))return n;const q=K.info&&K.info.ST.find(q=>q[0]===n);if(!q)return n;return/^京急/.test(n)?'京急'+kata(q[1].replace(/^けいきゅう/,'')):kata(q[1]);};
  // 日本語の声。端末に入っている質のよい物を先に選ぶ
  let vc=null;const rank=v=>(/premium|プレミアム/i.test(v.name+v.voiceURI)?4:/enhanced|拡張/i.test(v.name+v.voiceURI)?3:0)+(v.localService?1:0)+(/kyoko|o-?ren/i.test(v.name)?.5:0),pickV=()=>{const L=sy.getVoices().filter(v=>/^ja/i.test(v.lang)).sort((a,b)=>rank(b)-rank(a));vc=L[0]||null;};if(sy){pickV();if(sy.addEventListener)sy.addEventListener('voiceschanged',pickV);}
  // 指で触ったときに1回(中身は空白)話しておかないと、あとから話せない端末がある
  const wake=()=>{if(!sy||U.awake||!U.on)return;U.awake=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;u.lang='ja-JP';sy.speak(u);}catch(e){}};addEventListener('click',wake,true);
  const say=U.say=(t,cut)=>{if(!U.on||!S.snd)return;U.log.push(t);if(U.log.length>400)U.log.shift();if(!sy)return;try{if(cut&&(sy.speaking||sy.pending))sy.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';if(vc)u.voice=vc;u.volume=D.ride?1:.7;{const n=performance.now();U.till=(cut?n:Math.max(n,U.till||0))+t.length*165+400;}      // till: 話し終わるころ。それまで、ほかの音を小さくする(sound.js)
      // 読み上げのあと、ほかの音が止まったままになる端末のために、音を動かし直す
      u.onend=()=>{if(U.u===u)U.till=0;const C=X.AC();if(C&&C.state!=='running'&&!document.hidden)C.resume().catch(()=>{});};U.u=u;sy.speak(u);}catch(e){}},hush=U.hush=()=>{if(sy)try{sy.cancel();}catch(e){}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();});
  // ---- チャイム。音声集(sound.js)が使えるときは、そちらのドアの音に入っているので鳴らさない。ここにあるのは自作の代わりの音。開くとき1回、閉まるとき2回。f: 音の高さ(Hz)、t: 鳴り始め(秒)、v: 大きさ
  const bell=(f,t,v)=>{const C=X.AC(),t0=C.currentTime+t;for(const[k,a,d]of[[1,1,.95],[2.01,.22,.5],[3.02,.10,.28]]){const o=C.createOscillator(),g=C.createGain();o.frequency.value=f*k;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(a*v,t0+.008);g.gain.exponentialRampToValueAtTime(.0004,t0+d);o.connect(g).connect(C.destination);o.start(t0);o.stop(t0+d+.05);}};
  const chime=U.chime=(open,k)=>{if(!U.on||!S.snd)return;U.chimes++;U.last=open?'開':'閉';if(D.SD&&D.SD.doorOk(k==='door'?'t':'k'))return;const C=X.AC();if(!C||C.state!=='running')return;const v=.085*(S.at&&S.at.w==='car'?1:.4);for(let i=0;i<(open?1:2);i++){bell(740,.03+i*.66,v);bell(587,.36+i*.66,v);}};
  // ---- 放送。seg: いま案内している駅、st: 1 「次は」のあと・2 「まもなく」のあと
  const T=()=>D.TY&&D.TY.T[D.TY.ty],dest=()=>D.R&&D.R.bound?D.R.bound(D.dir):D.dir>0?'泉岳寺':T()&&T().dn?T().dn[0]:'三崎口',end='三崎口';
  let seg='',cur='',st=0,trip=0,wt=null;const pd={door:[S.doorTo,0],door1:[S.doorTo1,0],door5:[S.doorTo5,0]},to={door:'doorTo',door1:'doorTo1',door5:'doorTo5'};
  const doors=()=>{for(const k in pd){const v=S[to[k]];if(v===pd[k][0])continue;pd[k][0]=v;const o=v>.5;if(o?S[k]>.5:S[k]<.5)continue;      // 形だけを一度に変えたとき(出発する駅を選んだときなど)は鳴らさない
      chime(o,k);if(!o&&D.on&&A.mine(k))say('ドアが閉まります。ご注意ください。',true);}};
  // 着いたとき。乗車モードでは、開くチャイムのあとに話す
  const arrive=()=>{const n=yomi(cur),t=`${n}、${n}です。`+(cur===end&&D.dir<0||cur==='泉岳寺'?'ご乗車、ありがとうございました。':'');cur='';if(D.ride)wt=[1.1,t];else say(t,true);};
  U.tick=dt=>{doors();if(!D.on){if(seg||trip){seg=cur='';st=trip=0;wt=null;hush();}return;}if(wt&&(wt[0]-=dt)<=0){say(wt[1],true);wt=null;}
    const r=D.ride?D.R:null;if(cur&&(r?r.st==='open':D.done&&D.v===0&&Math.abs(D.d-D.goal)<12))arrive();if(r?r.st!=='go':D.done||D.v<=0)return;if(trip&&trip!==D.dir)trip=0;
    const q=r?r.to&&r.to.q:D.nx,nm=q?q.name:D.dir<0?end:'';if(!nm)return;const e=(D.goal-D.d)*D.dir,key=D.dir+nm,n=yomi(nm);
    if(key!==seg){if(D.run<25||D.v<2)return;seg=key;cur=nm;st=1;if(e<450)return;const w=D.next(D.dir,D.goal),n2=w?w.q.name:D.dir<0&&q&&!(D.TY&&D.TY.ter())?end:'',ex=T()&&T().s&&n2?`${n}の次は、${yomi(n2)}に停まります。`:'';
      say((trip?'':`ご乗車、ありがとうございます。この電車は、${T()?T().n+'、':''}${yomi(dest())}ゆきです。`)+`次は、${n}、${n}です。`+ex,true);trip=D.dir;return;}
    if(st===1&&D.v>3&&e>0&&e<Math.max(420,r?0:D.v*20)){st=2;say(`まもなく、${n}、${n}です。お出口は、${A.exit(q)}側です。`);}};
  U.set=on=>{U.on=on;try{localStorage.setItem('kq_vo',on?'1':'0');}catch(e){}if(on)wake();else hush();};
  return U;};
})();
