// 電車の揺れ(運転・乗車モード)。このファイルを消せば、揺れなしで前のまま動く。
//  - 車体: 発車で前が浮く、ブレーキで沈む、止まって戻る(ピッチング)。カーブ・分岐で左右に傾く。線路の細かいゆがみで、速いほど強く揺れる
//  - レールの継ぎ目: 25 mごと(設定)か、実物どおり(分岐の所だけ。京急の本線と久里浜線はロングレール化100% = 京急グループCSR報告書2013)
//  - つり革: 棒を支点にした振り子。長さと重力から計算する
// 床の高さ・歩ける範囲・採点・止まる距離には使わない。動かすのは、見た目の車体(K.pose)と、つり革と、目線だけ
// ばねの速さ・弱まり方・揺れの大きさは推定。車体が前後に沈む量は、実物(ばねの固さから計算して端で約4 mm)だと画面で見えないので、強めてある
(()=>{const T=THREE,K=KQR,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),RAD=Math.PI/180,G=9.8;
// 分岐の場所 [先端の S(0 は、ほかの線が横切るだけの所), クロッシングの S, 分かれる側(+1 は S が増える向きの右)]。build/turnouts.py が線路データから求めた物。レールがゲームにない分岐は入れていない
const TN={main:[[252,232,-1],[2070,2098,1],[2134,2106,1],[2435,2464,1],[5003,5025,1],[5099,5078,1],[6027,6086,1],[6547,6488,1],[8693,8752,1],[8810,8835,1],[9182,9152,1],[13603,13591,1],[17420,17449,-1],[17648,17625,-1],[28938,28959,-1],[34856,34874,-1],[35250,35231,-1],[39046,39075,1],[39394,39363,1],[60012,60029,-1],[60360,60343,-1],[63146,63155,1],[63339,63320,1],[65374,65366,-1],[65735,65745,-1],[66091,66114,1],[66438,66398,1]],
  1:[[252,232,-1],[2062,2098,-1],[0,2094,1],[0,2110,-1],[2126,2106,1],[2500,2471,-1],[5099,5077,-1],[6027,6086,-1],[6547,6488,-1],[8693,8752,-1],[8790,8760,1],[8806,8832,-1],[9184,9149,-1],[0,13346,1],[0,13368,-1],[13601,13586,1],[17420,17441,1],[17648,17617,1],[34865,34886,1],[35251,35227,1],[39046,39073,-1],[39394,39358,-1],[60015,60032,1],[60362,60345,1],[63170,63186,-1],[63374,63359,-1],[66122,66136,-1]]};
// なめらかな乱数(場所で決まるので、同じ場所では同じように揺れる)
const hash=(i,s)=>{let h=Math.imul(i^Math.imul(s,374761393),668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/2147483648-1;},ns=(x,s)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return hash(i,s)*(1-u)+hash(i+1,s)*u;};
const pv=u=>.0036*ns(u/9,1)+.0024*ns(u/4.3,2)+.0013*ns(u/2.1,3),pl=u=>.0062*ns(u/11,4)+.0034*ns(u/5.2,5);      // 線路の上下・左右のゆがみ(m。大きさは推定)
// ばね [Hz, 弱まり方]。z 上下、p 前後の傾き、y 左右、r 左右の傾き、w 首振り、b 継ぎ目の突き上げ(前後の台車)、h 頭の左右
const BM={z:[1.15,.22],p:[1.25,.20],y:[.95,.20],r:[.75,.20],w:[1.05,.25],b0:[6.5,.24],b1:[6.5,.24],h:[1.3,.30]},KEY=Object.keys(BM);
K.sway=X=>{const{D,S,CARS,LN,V:tr}=X,W={n:0,TN,pose:1},get=(k,d)=>{try{return localStorage.getItem(k)??d;}catch(e){return d;}},put=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
  W.lv=+get('kq_sy',1);W.jt=get('kq_jt','25');W.set=v=>{W.lv=v;put('kq_sy',v);if(!v)W.clear();};W.joint=v=>{W.jt=v;put('kq_jt',v);};      // lv: 0 なし、1 ふつう、2 強め。jt: '25' 25 mごと、'r' 実物どおり(分岐だけ)
  let L=null,own=null,d0=0,v0=0,n0=0,rl=0,Ei=-1,bz=0,by=0,still=1;const M1=new T.Matrix4,M2=new T.Matrix4,Q=new T.Matrix4,q1=new T.Quaternion,ax=new T.Vector3,at=u=>D.at(u);
  const refresh=()=>{for(const c of own.cars()){K.pose(c);c.g.updateMatrixWorld(true);}};
  const zero=()=>{for(const c of own.cars()){c.po=null;c.u.uPi.value.identity();c.u.uSt.value.set(0,0,0,0);}};
  W.clear=()=>{if(!own)return;zero();refresh();own=null;L=null;still=1;};
  const mk=()=>own.cars().map(c=>{const o={k:c.k,c,dr:Math.sign(own.sOf(c.k,1)-own.sOf(c.k,0)),x:own.ax(c.k),a:{},t:[0,0,0,0],tv:[0,0,0,0]};for(const k of KEY)o[k]=[0,0];o.xc=(o.x[0]+o.x[1])/2;o.ez=o.ey=0;return o;}).sort((a,b)=>own.sOf(a.k,a.xc)-own.sOf(b.k,b.xc));
  const su=u=>u>330&&LN()?LN().su(D.lane,u):u;
  // その場所の曲がり具合(1/m。+ は S が増える向きで左)。位置の読み取りのがたつきを消すため、前後12 mの向きの差で求める
  const cv=u=>{const a=at(u-12),b=at(u),c=at(u+12),h0=Math.atan2(b[1]-a[1],b[0]-a[0]);let h=Math.atan2(c[1]-b[1],c[0]-b[0])-h0;h-=Math.round(h/6.283185)*6.283185;return clamp(h/12,-.012,.012);};
  // 車輪が a から b まで進む間に越えた所。0 なし、1 継ぎ目、2 クロッシング、3 先端
  const over=(a,b)=>{const lo=Math.min(a,b),hi=Math.max(a,b),I=(s)=>s>lo&&s<=hi;let r=null,near=0;for(const t of TN[D.lane]||TN.main){if(Math.abs(t[1]-hi)>90)continue;if(I(t[1]))return[2,t[2]];if(t[0]&&I(t[0]))r=[3,t[2]];const e=Math.sign(t[1]-t[0]);if(t[0]&&(I(t[0]-e*2.5)||I(t[1]+e*4.5)))r=r||[1,0];if(hi>Math.min(t[0]||t[1],t[1])-9&&hi<Math.max(t[0],t[1])+9)near=1;}      // 分岐の前と後ろの継ぎ目
    if(!r&&!near&&W.jt==='25'&&Math.floor((hi-7.3)/25)!==Math.floor((lo-7.3)/25))r=[1,0];return r;};
  const eyeK=()=>S.at&&S.at.w==='car'&&S.at.k>own.B&&S.at.k<=own.B+own.N?S.at.k-own.B:0;
  // dt 秒進める。D.tick の先頭で呼ぶ(車体を線路に置く前に、傾きを決めておく)
  W.step=dt=>{if(!D.on||!W.lv||dt<=0){if(own)W.clear();v0=D.on?D.v*D.dir:0;d0=D.d;n0=D.n;rl=0;if(D.sw)D.sw.e=0;return;}if(own!==D.V){W.clear();own=D.V;L=mk();d0=D.d;v0=D.v*D.dir;n0=D.n;}
    const v=D.v,vS=v*D.dir;let aS=clamp((vS-v0)/dt,-2.2,2.2);v0=vS;const dd=D.d-d0;d0=D.d;if(Math.abs(dd)>v*dt*3+4){for(const o of L){for(const k of KEY)o[k]=[0,0];o.t=[0,0,0,0];o.tv=[0,0,0,0];}aS=0;}
    // ブレーキをゆるめた反動(カクン): 車体と乗っている人には、力がすぐ抜けたように伝える(速さの計算は、前のままゆっくり抜ける)。沈んでいた前が行きすぎて跳ね返る。停車寸前ほど強い(強さは推定)
    if(D.n>n0&&n0<0&&v&&!D.ctl&&!D.eb&&D.a<-.4)rl=clamp(1.35-v/11,.25,1);else if(D.n<n0||!v||D.eb||D.ctl)rl=0;n0=D.n;let e=0;if(rl){const to=D.n<0?-4*Math.min(1,-D.n/own.NB):0;e=clamp(to-D.a,0,4.5)/3.6*rl;if(e<.01)rl=0;aS+=D.dir*e;}if(D.sw)D.sw.e=e;
    if(!v&&!aS&&still)return;const g=W.lv>1?1.8:1,gv=g*Math.pow(clamp((v-.4)/25,0,1.35),.8),out=D.out?1:0,kp=(out?.20:.10)*RAD*g,E=eyeK(),jv=Math.min(1,v/16),n=Math.max(1,Math.ceil(dt*120)),h=dt/n;let mx=0;
    for(const o of L){const k=o.k,u=[own.sOf(k,o.x[0])+D.d,own.sOf(k,o.x[1])+D.d],hi=u[1]>u[0]?1:0,uF=u[hi],uB=u[1-hi],vv=v*v,cF=vv>1?cv(uF):0,cB=vv>1?cv(uB):0,un=q=>.55*Math.tanh(q*vv*.95),aF=un(cF),aB=un(cB),aU=(aF+aB)/2;      // 車体に残る横の力。レールの傾き(カント)で打ち消される分を引いた残り(推定。最大 .55 m/s²)
      // 継ぎ目と分岐
      if(dd&&v>.3&&v<60)for(let i=0;i<2;i++)for(const e of[-1.05,1.05]){const b=su(u[i]+e),a=su(u[i]+e-dd),r=over(a,b);if(!r)continue;W.n++;const F=i===hi?1:-1,st=r[0]===2?1.7:r[0]===3?1.15:1;o['b'+i][1]+=.11*st*jv*g;o.z[1]+=.0035*st*jv*g;o.p[1]+=F*.0008*st*jv*g;
          if(r[1]){const j=r[1]*(r[0]===2?-.55:1)*.030*jv*g;o.y[1]+=j/2;o.w[1]-=F*j/12;o.r[1]+=j*.42;}
          const kf=D.dir>0?own.N:1,dk=Math.abs(k-(D.out?kf:E||kf));if(X.hit&&(dk<1||(D.out?dk<3:dk<2)&&e>0))X.hit(Math.min(1,v/6)*(dk<1?1:D.out?.6:.3)*(r[0]===2?1.25:r[0]===3?.9:.8),r[0]);}
      const zF=pv(uF)*gv,zB=pv(uB)*gv,yF=pl(uF+3e3*(k&1))*gv,yB=pl(uB+3e3*(k&1))*gv,tg={z:(zF+zB)/2,p:(zF-zB)/12+kp*aS,y:(yF+yB)/2+.02*aU*g,r:1.2*RAD*g*aU+(yF+yB)*.16,w:-(yF-yB)/12-(aF-aB)*.004*g,b0:0,b1:0,h:aU*g};
      const wn=[6.4,6.4,own.B?5.2:5.75,own.B?5.2:5.75];
      for(let i=0;i<n;i++){for(const q of KEY){const s=o[q],w=6.283185*BM[q][0],a=w*w*(tg[q]-s[0])-2*BM[q][1]*w*s[1];s[1]+=a*h;s[0]+=s[1]*h;o.a[q]=a;}
        // つり革。支点(車体)が動くと、反対へ残ろうとする。前後は S の向き、左右は右が +
        const fl=clamp((-aS+2.3*o.a.p)/G,-.3,.3),fr=clamp((aU-o.a.y-2.3*o.a.r)/G+o.r[0],-.3,.3);for(let j=0;j<4;j++){const w=wn[j],a=w*w*((j&1?fr:fl)-o.t[j])-2*.075*w*o.tv[j];o.tv[j]+=a*h;o.t[j]=clamp(o.t[j]+o.tv[j]*h,-.38,.38);}}
      for(const q of KEY)mx=Math.max(mx,Math.abs(o[q][0]),Math.abs(o[q][1])*.1);for(let j=0;j<4;j++)mx=Math.max(mx,Math.abs(o.t[j])*.05,Math.abs(o.tv[j])*.01);
    }
    // 車内にいるとき: いる車両を基準に、となりの車両のつなぎ目を合わせる(強めた傾きで、通路に段差が見えないように)。外から見るときは合わせない
    {const i0=E?L.findIndex(o=>o.k===E):-1;if(i0!==Ei){if(Ei>=0&&i0>=0){bz=L[i0].ez;by=L[i0].ey;}else bz=by=0;Ei=i0;}const f=Math.exp(-dt*5);bz*=f;by*=f;for(const o of L)o.ez=o.ey=0;
      if(i0>=0){for(const q of[1,-1])for(let i=i0+q;i>=0&&i<L.length;i+=q){const a=L[i-q],b=L[i];b.ez=clamp(a.ez+a.z[0]+q*9*a.p[0]-b.z[0]+q*9*b.p[0],-.12,.12);b.ey=clamp(a.ey+a.y[0]-q*9*a.w[0]-b.y[0]-q*9*b.w[0],-.06,.06);}for(const o of L){o.ez+=bz;o.ey+=by;}}}
    for(const o of L){const c=o.c,po=c.po=c.po||new T.Matrix4,H=1;po.makeTranslation(o.xc,H+o.z[0]+o.ez,(o.y[0]+o.ey)*o.dr).multiply(M1.makeRotationY(o.w[0])).multiply(M1.makeRotationZ(o.p[0]*o.dr)).multiply(M1.makeRotationX(o.r[0]*o.dr)).multiply(M1.makeTranslation(-o.xc,-H,0));c.u.uPi.value.copy(po).invert();c.u.uBo.value.set(o.x[0],o.x[1]);c.u.uSt.value.set(o.t[0]*o.dr,o.t[1]*o.dr,o.t[2]*o.dr,o.t[3]*o.dr);}
    if(!v&&mx<4e-5){for(const o of L){for(const k of KEY)o[k]=[0,0];o.t=[0,0,0,0];o.tv=[0,0,0,0];}zero();refresh();still=1;return;}still=0;if(!v)refresh();};
  W.st=k=>L&&L.find(o=>o.k===k);
  // 目線。車体と一緒に動かしたうえで、継ぎ目の突き上げ、細かい振動、左右に振られる頭の動きを足す。c: いまいる車両(CARS)
  W.cam=(cam,c)=>{if(!own||still)return;const o=W.st(c.k-own.B);if(!o||!o.c.po)return;const m=c.M,x=c.ix(cam.position.x,-cam.position.z),v=D.v,g=W.lv>1?1.8:1,sit=S.sit?.6:1;Q.copy(m).multiply(o.c.po).multiply(M2.copy(m).invert());cam.position.applyMatrix4(Q);q1.setFromRotationMatrix(Q);cam.quaternion.premultiply(q1);
    const e=m.elements,l=Math.hypot(e[0],e[2])*o.dr,sx=e[0]/l,sz=e[2]/l,nr=i=>Math.exp(-Math.abs(x-o.x[i])/8),b=o.b0[0]*nr(0)+o.b1[0]*nr(1),f=(nr(o.dr>0?1:0)*o['b'+(o.dr>0?1:0)][0]-nr(o.dr>0?0:1)*o['b'+(o.dr>0?0:1)][0]),u=own.sOf(o.k,x)+D.d,hf=g*sit*Math.min(1.3,(v/28)**2);
    const up=b*sit+.0024*hf*ns(u/1.15,7),rt=.020*o.h[0]*sit+.0028*hf*ns(u/1.45,8),pt=.9*f*sit+.17*RAD*hf*ns(u/1.3,9),rl=1.5*RAD*o.h[0]*sit+.15*RAD*hf*ns(u/1.6,10);
    cam.position.x+=-sz*rt;cam.position.z+=sx*rt;cam.position.y+=up;cam.quaternion.premultiply(q1.setFromAxisAngle(ax.set(-sz,0,sx),pt)).premultiply(q1.setFromAxisAngle(ax.set(sx,0,sz),rl));W.last={up,rt,pt,rl};};
  return W;};
})();
