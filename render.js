{
// 描画の部品。光は walk/build/bake.py で先に計算してあり、ここでは直射日光と影、映り込みだけをその場で計算する。
const T=THREE,C=T.ShaderChunk,K=window.KQR={},V3=(...a)=>new T.Vector3(...a);
const sub=(k,a,b)=>{if(!C[k].includes(a))console.warn('差し替えできません',k,a.slice(0,40));C[k]=C[k].replace(a,b);};
// 影: 近く(細かい)と遠く(粗い)の2枚を使い分ける
{const s=C.lights_fragment_begin,a=s.indexOf('directionalLight = directionalLights[ i ];'),b=s.lastIndexOf('#pragma unroll_loop_start',a),c=s.indexOf('#pragma unroll_loop_end',a)+'#pragma unroll_loop_end'.length;
C.lights_fragment_begin=s.slice(0,b)+`{directionalLight=directionalLights[0];getDirectionalLightInfo(directionalLight,geometry,directLight);
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
if(receiveShadow&&directLight.color.r+KQW.y>0.){vec3 q=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;float e=max(abs(q.x-.5),abs(q.y-.5)),f=smoothstep(.42,.49,e),s=0.;DirectionalLightShadow d0=directionalLightShadows[0],d1=directionalLightShadows[1];
if(KQW.y>0.){vec4 c=f<1.?vDirectionalShadowCoord[0]:vDirectionalShadowCoord[1];float o=f<1.?.0046:.0011;c.xyz/=c.w;
#define KQT(M,x,y) texture2DCompare(M,c.xy+vec2(x,y)*o,c.z-.0006)
if(c.z>=1.||min(min(c.x,c.y),min(1.-c.x,1.-c.y))<0.)s=1.;else if(f<1.)s=max(max(KQT(directionalShadowMap[0],1.,.3),KQT(directionalShadowMap[0],-1.,-.3)),max(KQT(directionalShadowMap[0],-.3,1.),KQT(directionalShadowMap[0],.3,-1.)));else s=max(KQT(directionalShadowMap[1],1.,.4),KQT(directionalShadowMap[1],-1.,-.4));}else{
if(f<1.)s+=(1.-f)*getShadow(directionalShadowMap[0],d0.shadowMapSize,d0.shadowBias,d0.shadowRadius,vDirectionalShadowCoord[0]);if(f>0.)s+=f*getShadow(directionalShadowMap[1],d1.shadowMapSize,d1.shadowBias,d1.shadowRadius,vDirectionalShadowCoord[1]);}directLight.color*=s;kqS=s;}
#endif
RE_Direct(directLight,geometry,material,reflectedLight);}`+s.slice(c);}
// 天気(weather.js)。2つ目の平行光は影だけに使うので、その色に x くもりの度合い、y ぬれ、z 光の倍率-1 を入れて、どの材質からも読めるようにする。晴れでは全部0で、式は元のまま
// kqC: 晴れの日に計算した空の光を、くもりの光に直す。青みと照り返しの色を抜き、上を向いた面ほど明るくする。ny: 面の向き(上が1)。割合は推定
C.lights_pars_begin+=`
#if NUM_DIR_LIGHTS > 1
#define KQW directionalLights[1].color
#else
#define KQW vec3(0.)
#endif
float kqS=1.;
vec3 kqC(vec3 l,float ny){if(KQW.x<=0.)return l;float y=dot(l,vec3(.2126,.7152,.0722));return mix(l,(vec3(y)*vec3(.985,1.,1.025)*.86+l*.14)*(.84+.18*ny)*(1.+KQW.z),KQW.x);}
vec3 kqD(vec3 l){if(KQW.x<=0.)return l;return mix(l,vec3(dot(l,vec3(.3,.6,.1)))*vec3(.98,1.,1.03)*(.62+.1*KQW.z),KQW.x);}`;
// 映り込み: 車両のまわりの箱とホームの面に当てて、近くの物が正しい位置に映るようにする
sub('envmap_physical_pars_fragment','reflectVec = inverseTransformDirection( reflectVec, viewMatrix );','reflectVec = inverseTransformDirection( reflectVec, viewMatrix );\n#ifdef KQ_BOX\nreflectVec=kqBox(reflectVec);\n#endif');
C.encodings_fragment='gl_FragColor.rgb=min(max(gl_FragColor.rgb,vec3(0.)),vec3(50.));\n'+C.encodings_fragment;      // 計算できなかった点(NaN)が、映り込み全体を黒くしないようにする
for(const q of['vec3 getIBLRadiance','vec3 getIBLIrradiance'])if(!C.envmap_physical_pars_fragment.includes(q))console.warn('映り込みの式が違います');
C.envmap_physical_pars_fragment=C.envmap_physical_pars_fragment.replace(/envMapColor\.rgb/g,'kqEnv(envMapColor.rgb)');      // カメラの白さの調整にそろえて、映り込みの青みを弱める
C.envmap_physical_pars_fragment='vec3 kqEnv(vec3 c){float l=dot(c,vec3(.25,.6,.15)),b=smoothstep(-.02,.25,(c.b-c.r)/(l+.001));return mix(c,mix(vec3(l)*vec3(1.02,1.,.97),c,.45),b);}\n'+C.envmap_physical_pars_fragment;
sub('tonemapping_pars_fragment','vec3 CustomToneMapping( vec3 color ) { return color; }',`float kqE = 0.0, kqO = 1.0;
vec3 CustomToneMapping( vec3 color ) {
  float ke = toneMappingExposure * kqO;
  color *= ke;
  color = max( color - 0.0035, vec3( 0.0 ) );
  { // 屋根の下から見た日なたが白く飛ばないように、当たっている光が強い所だけを押さえる。素材どうしの色の差は残る(スマホのカメラの考え方に近い)
    float g = ke / 1.05, k = 0.45, l = max( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ), kqE * ke );
    float c = max( 1.75 - 1.0 / max( g - k, 0.05 ), 0.0 ) * smoothstep( 1.9, 2.6, g ) * mix( 0.02, 0.36, smoothstep( 2.9, 4.2, g ) ); // 写真M9(2014年)では、日なたの舗装は日かげの約10倍明るい。押さえすぎると、のっぺりする
    if ( l > k ) color *= ( k + ( l - k ) / ( 1.0 + ( l - k ) * c ) ) / l;
  }
  float pk = max( color.r, max( color.g, color.b ) );
  vec3 tc = color / ( 1.0 + color * 0.10 );
  vec3 hi = 1.0 - exp( -max( tc - 0.55, vec3( 0.0 ) ) / 0.45 );
  tc = min( tc, vec3( 0.55 ) ) + 0.45 * hi;
  float lu = dot( tc, vec3( 0.2126, 0.7152, 0.0722 ) );
  tc = mix( vec3( lu ), tc, 1.10 );
  return clamp( tc, 0.0, 1.0 );
}`);
for(const q of['standard','physical']){const L=T.ShaderLib[q],b='#include <tonemapping_fragment>';if(!L.fragmentShader.includes(b)||!L.fragmentShader.includes('vec3 totalDiffuse'))console.warn('明るさの式が違います');L.fragmentShader=L.fragmentShader.replace(b,'#ifdef TONE_MAPPING\n{const vec3 kw=vec3(.2126,.7152,.0722);kqE=.45*dot(totalDiffuse,kw)/max(dot(diffuseColor.rgb,kw),.02);}\n#endif\n'+b);}
// ---------------------------------------------------------------- 太陽と影
const SD=K.sunDir=V3(-.70,.62,.36).normalize();
K.lights=sc=>{const mk=(I,h,px,near,far,bias,nb)=>{const l=new T.DirectionalLight(0xffffff,I);l.color.setRGB(1,.933,.827);l.castShadow=true;const s=l.shadow;s.mapSize.set(px,px);Object.assign(s.camera,{left:-h,right:h,top:h,bottom:-h,near,far});s.bias=bias;s.normalBias=nb;s.autoUpdate=false;sc.add(l,l.target);return l;};
  K.sun=[mk(5.2,14,2048,10,130,-.00010,.012),mk(0,85,2048,10,330,-.00022,.07)];};
const R0=new T.Matrix4,qa=V3(),qb=V3(),qc=V3();
K.shadow=(L,x,y,z,D)=>{if(K.noShadow)return; // 影の画像の目に合わせて動かし、ちらつきを防ぐ
  const c=L.shadow.camera,px=(c.right-c.left)/L.shadow.mapSize.x;R0.lookAt(SD,V3(0,0,0),V3(0,1,0));R0.extractBasis(qa,qb,qc);const p=V3(x,y,z),u=Math.round(p.dot(qa)/px)*px,v=Math.round(p.dot(qb)/px)*px,w=p.dot(qc);L.target.position.set(0,0,0).addScaledVector(qa,u).addScaledVector(qb,v).addScaledVector(qc,w);L.position.copy(L.target.position).addScaledVector(SD,D);L.target.updateMatrixWorld();L.updateMatrixWorld();L.shadow.needsUpdate=true;};
// ---------------------------------------------------------------- 空
K.out={value:1};K.inn={value:1};      // 車内から見た駅の明るさ。暗い屋根の下が黒くつぶれないように上げる
// 遠くの稜線は、国土地理院の標高データから計算した仰角(src/horizon.py)。R=1.2〜5 km、G=5〜20 km、B=20〜115 km(富士山など)。色とかすみ方は推定
K.wxSky={value:V3(0,0,1)};K.wxT={value:0};
K.sky=(t,hz)=>{const hh=new Float32Array(hz),H=new Uint16Array(2048*4);for(let i=0;i<2048;i++)for(let j=0;j<4;j++)H[i*4+j]=T.DataUtils.toHalfFloat(j<3?hh[i*3+j]:1);const ht=new T.DataTexture(H,2048,1,T.RGBAFormat,T.HalfFloatType);ht.wrapS=T.RepeatWrapping;ht.minFilter=ht.magFilter=T.LinearFilter;ht.needsUpdate=true;
  t.wrapS=T.RepeatWrapping;t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{t:{value:t},hz:{value:ht},sd:{value:SD},wx:K.wxSky,uT:K.wxT,uO:K.out},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`uniform sampler2D t,hz;uniform vec3 sd,wx;uniform float uT,uO;varying vec3 d;
float hs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.98,78.23)),dot(i+vec2(1.,0.),vec2(12.98,78.23)),dot(i+vec2(0.,1.),vec2(12.98,78.23)),dot(i+1.,vec2(12.98,78.23))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
#include <common>
// 雲におおわれた空(計算だけで作る)。真上が明るく、地平に近いほど少し暗い。まだらの強さと流れる速さは推定
float fb(vec2 p){return hs(p)*.5+hs(p*2.03+11.7)*.27+hs(p*4.1+3.1)*.15+hs(p*8.3+7.9)*.08;}
vec3 ov(vec3 n){float y=max(n.y,0.);vec2 p=n.xz/(y+.20);float k=smoothstep(.01,.30,y),a=fb(p*.62+uT*.0022+vec2(fb(p*.5),fb(p*.5+4.))*.7),b=fb(p*vec2(1.9,2.6)-uT*.003),l=mix(.74,1.,smoothstep(.0,.80,y))*(1.+k*((a-.5)*mix(.55,.70,wx.y)+(b-.5)*.20));return mix(vec3(.955,.985,1.045),vec3(1.01,1.,.985),clamp((l-.75)*2.2,0.,1.))*l*wx.z;}
void main(){vec3 n=normalize(d);float el=asin(clamp(n.y,-1.,1.));vec2 uv=vec2(atan(n.z,n.x)*.15915494+.5,1.-max(el,.0008)/1.5707963);vec3 c=pow(textureLod(t,uv,0.).rgb,vec3(2.2))*2.;float cw=smoothstep(.45,.80,min(c.r,c.g)/max(c.b,.001));c*=mix(mix(vec3(.80,.78,1.0),vec3(1.10,1.13,1.22),smoothstep(.08,.62,n.y)),vec3(1.02,1.0,.98),cw);if(wx.x>0.)c=mix(c,ov(n),wx.x);if(n.y<0.)c=mix(c,vec3(.16,.16,.135),smoothstep(0.,-.10,n.y)*(1.-.35*wx.x));{float hz1=.30*wx.x+.38*wx.y;vec3 q=textureLod(hz,vec2(atan(n.x,-n.z)*.15915494+1.,.5),0.).rgb,hc=mix(vec3(.526,.626,.699),vec3(.735,.755,.785)*wx.z,wx.x);float w=max(fwidth(el),2e-4)*.8,az=atan(n.x,-n.z);vec2 np=vec2(az*97.+el*310.,el*830.-az*61.)+7.;float ns=hs(np)*.55+hs(np.yx*vec2(2.31,1.73)+3.)*.45;
vec3 k3=smoothstep(-w,w,q-el),L3=mix(vec3(.17,.23,.34),hc,.56),L2=mix(vec3(.058,.090,.108)*(.86+.28*ns),hc,.33),L1=mix(vec3(.050,.072,.036)*(.55+.9*ns),hc,.10+.09*smoothstep(-.03,.0,el));if(q.r<-.0045)L1=mix(vec3(.10,.16,.21),hc,.25);if(wx.x>0.){L3=mix(L3,hc,min(1.,hz1*1.9));L2=mix(L2,hc,min(1.,hz1*1.35));L1=mix(L1*.8,hc,hz1);}
c=mix(c,L3,k3.b*step(-.004,q.b));c=mix(c,L2,k3.g*step(-.0045,q.g));c=mix(c,L1,k3.r);}
float a=dot(n,sd);c+=(1.-wx.x)*vec3(1.,.95,.86)*(smoothstep(.99992,.99997,a)*60.+pow(max(a,0.),900.)*1.2);gl_FragColor=vec4(c,1.);
#ifdef TONE_MAPPING
kqO=mix(1.,min(1.,uO*1.25),wx.x);      // 車内から見たくもり空が、白く飛ばないようにする
#endif
#include <tonemapping_fragment>
#include <encodings_fragment>
}`});const g=new T.Mesh(new T.SphereGeometry(10,48,24),m);g.frustumCulled=false;g.renderOrder=-10;return g;};
// ---------------------------------------------------------------- 駅の材質
const VH='attribute vec4 aC,aM,aL;attribute vec2 aK,aT;varying vec4 vC,vM,vL;varying vec2 vK,vT;varying vec3 vW,vN;\n#include <common>';
// 1番線に停めた電車が、線路とホームに当たる空の光をさえぎる分。電車のありなしで光を2回計算した比(walk/build/n1k_bake.py の n1k_occ.json)に合わせた式。d: 1番線の中心からホームの向きへの距離
K.tr1={value:0};K.trA={value:new T.Vector2(-74.5,72.5)};      // 1番線の電車の両端(弦にそった m)。運転で動かす
// 2番線の2100形が駅を離れたとき、電車がない状態の光に近づける。差は頂点の aL の4つ目と tex/light_d.png(walk/build/station_empty.py)。x: 電車の後ろの端(弦にそった m)、y: 動き始めのなめらかさ
K.trB={value:new T.Vector2(-999,0)};
const TRB=`uniform vec2 uTrB;uniform sampler2D tLD;vec3 kqE8(vec3 l,vec4 vl,vec4 c,vec2 k){if(uTrB.y<.001)return l;float a=dot(vec2(vW.x-44.064,-vW.z-65.900),vec2(.593244,.805023)),w=uTrB.y*(1.-smoothstep(uTrB.x-2.,uTrB.x+2.,a));if(w<.001)return l;float d=(c.a>.5?texture2D(tLD,k).r:vl.a)*255.-40.;return max(l+w*d/255.*vec3(.97,1.,1.05),vec3(0.));}\n`;
const TR1=`uniform float uTr;uniform vec2 uTrA;const float TY[19]=float[19](-0.692,-1.462,-2.328,-3.289,-4.374,-5.527,-6.584,-7.438,-8.103,-8.689,-9.350,-10.426,-12.053,-13.852,-15.821,-17.898,-20.056,-22.345,-24.779);float kqT(vec3 w){if(uTr<.001)return 1.;vec2 p=vec2(w.x-44.064,-w.z-65.900);float a=dot(p,vec2(.593244,.805023)),b=dot(p,vec2(-.805023,.593244)),d=((-8.48541e-7*a-5.01902e-4)*a+3.28098e-3)*a+1.08396-b;if(a>70.){float f=clamp((a-60.)/10.,0.,17.999);int i=int(f);d=mix(TY[i],TY[i+1],fract(f))-b;}float rf=1.-smoothstep(-9.,-1.,a);
float lo=.006+smoothstep(1.,1.6,-d)*mix(.28,.63,rf)+smoothstep(.8,1.7,d)*mix(.07,.0,rf),hi=mix(1.-.40*exp(-(max(d,2.)-2.)/1.75),.09+.83*smoothstep(2.1,4.4,d),rf),r=w.y<.93?(d>1.9?1.:lo):mix(d<0.?1.:hi,1.,smoothstep(1.3,3.8,w.y));r=mix(r,1.,smoothstep(-3.4,-4.6,d));
return mix(1.,r,uTr*smoothstep(uTrA.x,uTrA.x+2.5,a)*smoothstep(uTrA.y,uTrA.y-2.5,a));}`;
const FH=TR1+`\nvarying vec4 vC,vM,vL;varying vec2 vK,vT;varying vec3 vW,vN;uniform sampler2D tLM,tWear,tX,tXn;uniform float uOut,uT;uniform vec3 gA,gB;float sR,sM,sO;vec3 gN,gF;const vec3 kqSun=vec3(-.6951,.6157,.3575);
#include <common>
void kqTri(vec3 n,out vec2 uv,out vec3 a,out vec3 b){vec3 q=abs(n);if(q.y>q.x&&q.y>q.z){uv=vW.xz;a=vec3(1.,0.,0.);b=vec3(0.,0.,1.);}else if(q.x>q.z){uv=vec2(vW.z,-vW.y);a=vec3(0.,0.,1.);b=vec3(0.,-1.,0.);}else{uv=vec2(vW.x,-vW.y);a=vec3(1.,0.,0.);b=vec3(0.,-1.,0.);}}
void kqGrad(vec2 u,vec3 n,out vec3 a,out vec3 b){vec3 px=dFdx(vW),py=dFdy(vW);vec2 ux=dFdx(u),uy=dFdy(u);vec3 r1=cross(py,n),r2=cross(n,px);float d=dot(px,r1);d=abs(d)<1e-9?1e-9:d;a=(r1*ux.x+r2*uy.x)/d;b=(r1*ux.y+r2*uy.y)/d;a=normalize(a+1e-9);b=normalize(b+1e-9);}`;
const SURF={
town:`vec2 u;vec3 a,b;kqTri(gF,u,a,b);vec3 w1=texture2D(tWear,u/6.1).rgb,w2=texture2D(tWear,u/1.3+.3).rgb;vec3 c=vC.rgb*vC.rgb;float up=abs(gF.y);sR=.85;
if(up>.25&&up<.985){vec2 dn=normalize(gF.xz);float sl=sqrt(max(1.-up*up,.01)),row=vW.y/sl/.29,col=dot(vW.xz,vec2(-dn.y,dn.x))/.30,fr=fwidth(row),fc=fwidth(col);float e=fract(row);c*=1.-.42*(1.-smoothstep(.0,.22,e))*(1.-smoothstep(.25,.8,fr));c*=1.-.16*(.5+.5*cos(col*6.2832))*(1.-smoothstep(.2,.6,fc));c*=.74+.34*w1.r+.22*w2.r;sR=.62;}
else if(up<=.25){float r=vW.y/.42,f=fwidth(r),g=fract(r);c*=1.-.13*(1.-smoothstep(.0,.10,min(g,1.-g)))*(1.-smoothstep(.10,.5,f));c*=.80+.26*w1.r+.10*w2.g;c=mix(c,c*vec3(.74,.70,.64),smoothstep(.42,.80,w1.b*.7+w2.b*.3)*.45);}
else c*=.8+.4*w2.r;`,
asphalt:`vec2 u=vW.xz/.95;vec3 w1=texture2D(tWear,vW.xz/11.3).rgb,w2=texture2D(tWear,vW.zx/3.7+.31).rgb;vec2 u2=mat2(.80,.60,-.60,.80)*u*.87+.37;float k=smoothstep(.40,.60,w1.g);vec3 c=mix(texture2D(tX,u).rgb,texture2D(tX,u2).rgb,k),nm=mix(texture2D(tXn,u).rgb,texture2D(tXn,u2).rgb,k)*2.-1.;
vec3 pm=texture2D(tP,vT).rgb;c=mix(texture2D(tX,u,5.).rgb,c,.85)*.92;c*=1.+(w1.r-.5)*.09+(w2.r-.5)*.06;c*=mix(1.,pm.r*2.,.55);c=mix(c,vec3(.33,.29,.23)*(.8+.4*w2.g),pm.g*.55);c*=1.-.34*pm.b;gN=normalize(gN+vec3(nm.x,0.,nm.y)*.55*(1.-.6*pm.g));sR=.90-.10*w2.r;`,
conc:`vec2 u;vec3 a,b;kqTri(gF,u,a,b);vec3 c=texture2D(tX,u/2.).rgb,nm=texture2D(tXn,u/2.).rgb*2.-1.;vec3 w1=texture2D(tWear,u/5.3).rgb,w2=texture2D(tWear,u/1.9+.2).rgb;c=vC.rgb*vC.rgb*c*2.5;c*=1.+(w1.r-.5)*.5+(w2.r-.5)*.25;float up=abs(gF.y);c*=1.-(1.-up)*.30*smoothstep(.45,.85,w1.b);c=mix(c,c*vec3(.55,.60,.42),(1.-up)*smoothstep(.35,0.,vW.y-(vW.y>.95?1.:-.4))*.7*w2.r);if(up<.5){float jy=abs(fract(u.y/.9+.31)-.5)*.9,jx=abs(fract(u.x/1.8+.5*step(.5,fract(u.y/1.8+.155)))-.5)*1.8,fj=fwidth(u.y)*1.2+.004;c*=1.-.20*(1.-smoothstep(0.,fj,jy))*min(1.,.012/fj)-.12*(1.-smoothstep(0.,fj,jx))*min(1.,.012/fj);c*=1.+(texture2D(tWear,floor(vec2(u.x/1.8+.5*step(.5,fract(u.y/1.8+.155)),u.y/.9+.31))*.173).r-.5)*.16;}gN=normalize(gN+(a*nm.x+b*nm.y)*.8);sR=vM.r;`,
stile:`vec3 a,b;kqGrad(vT,gF,a,b);float ry=vT.y*2.,r0=floor(ry),fx=vT.x+.5*mod(r0,2.);vec2 id=vec2(floor(fx),r0),q=vec2(fract(fx),fract(ry)),e=min(q,1.-q)*vec2(.115,.067),fw=max(fwidth(vec2(vT.x*.115,ry*.067)),1e-5);float w=max(fw.x,fw.y),fd=1.-smoothstep(.010,.035,w),g=1.-smoothstep(.0022-w*.5,.0034+w*.5,min(e.x,e.y)),h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5);
vec3 w1=texture2D(tWear,vT*vec2(.115,.134)/2.3).rgb,c=vC.rgb*vC.rgb;c*=1.+(h-.5)*.16*fd+(w1.r-.5)*.14;c=mix(c,c*.50+vec3(.02,.018,.014),mix(.11,g,fd));vec2 t=(vec2(fract(h*37.),fract(h*91.))-.5)*.022+sign(q-.5)*(1.-smoothstep(.0025,.0075,e))*.16;gN=normalize(gF+(a*t.x+b*t.y)*fd*(1.-g));sR=mix(vM.r+(w1.g-.5)*.10,.85,g*fd);sM=0.;`,
sgfloor:`vec3 w1=texture2D(tWear,vT/11.).rgb,w2=texture2D(tWear,vT/2.7+.3).rgb;vec2 id=floor(vT),q=fract(vT),e=min(q,1.-q),fw=max(fwidth(vT),1e-5);float w=max(fw.x,fw.y),fd=1.-smoothstep(.12,.45,w),g=1.-smoothstep(.010-w*.5,.016+w*.5,min(e.x,e.y)),h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5);vec3 c=vC.rgb*vC.rgb;c*=1.+(h-.5)*.12*fd+(w1.r-.5)*.34+(w2.r-.5)*.16;c=mix(c,c*.42,mix(.05,g,fd));sR=clamp(vM.r+(w1.g-.5)*.22+g*fd*.25,.2,1.);sM=0.;`,
sgedge:`float d=vT.y*.85,s=vT.x*.6,fw=max(fwidth(s),fwidth(d)),aa=max(fw*.6,.0008);vec3 w1=texture2D(tWear,vec2(s,d)/3.1).rgb,w2=texture2D(tWear,vec2(s,d)/.7+.3).rgb;vec2 q=vec2(fract(s/.3),fract((d-.12)/.365)),e=min(q,1.-q)*vec2(.3,.365);float g=1.-smoothstep(.003-aa,.0045+aa,min(e.x,e.y));vec3 c=vC.rgb*vC.rgb;c=mix(c,c*.45,g*(1.-smoothstep(.03,.12,fw)));
float f=1.-smoothstep(.03,.09,fw),st=mix(.5,smoothstep(.25-aa*10.,.25+aa*10.,abs(fract((s+d)/.1)-.5)),f);c=mix(mix(vec3(.62,.36,.030),vec3(.17,.035,.022),st),c,smoothstep(.12-aa,.12+aa,d));
float k=0.;for(int i=0;i<4;i++){float y=.225+.072*float(i);k=max(k,1.-smoothstep(.010-aa,.010+aa,abs(d-y)));}k*=mix(.8,smoothstep(.0,.0+.02+aa,.060-abs(fract(s/.15)-.5)*.15),f);c=mix(c,vec3(.13,.062,.035),k*.9);
float l=(1.-smoothstep(.024-aa,.024+aa,abs(d-.54)))*mix(.7,smoothstep(.0,.004+aa,.050-abs(fract(s/.15+.5)-.5)*.15),f);c=mix(c,vec3(.66,.65,.60),l);c*=1.+(w1.r-.5)*.45+(w2.r-.5)*.22;sR=clamp(vM.r+(w1.g-.5)*.2,.25,1.);sM=0.;`,
sgceil:`vec3 a,b;kqGrad(vT,gF,a,b);float x=vT.x*4.,q=fract(x),e=min(q,1.-q),fw=max(fwidth(x),1e-5),fd=1.-smoothstep(.2,.6,fw),g=1.-smoothstep(.035-fw*.5,.055+fw*.5,e),h=fract(sin(floor(x)*12.9898)*43758.5);vec3 w1=texture2D(tWear,vT/3.7).rgb,c=vC.rgb*vC.rgb;c*=1.+(h-.5)*.05*fd+(w1.r-.5)*.16;c=mix(c,c*.30,mix(.10,g,fd));gN=normalize(gF+a*sign(q-.5)*(1.-smoothstep(.05,.13,e))*.25*fd);sR=vM.r;sM=vM.g;`,
cmu:`vec3 a,b;kqGrad(vT,gF,a,b);vec3 w1=texture2D(tWear,vT/vec2(4.7,1.9)).rgb,w2=texture2D(tWear,vT/1.3+.2).rgb;vec2 id=vec2(floor(vT.x/.4+.5*mod(floor(vT.y/.2),2.)),floor(vT.y/.2));float h=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5);vec3 c=texture2D(tX,vT/1.1).rgb,nm=texture2D(tXn,vT/1.1).rgb*2.-1.;c=vC.rgb*vC.rgb*c*2.5*(1.+(h-.5)*.16+(w1.r-.5)*.34+(w2.r-.5)*.22);
{vec2 g=abs(fract(vT/.2+.5)-.5)*.2;float fx=max(fwidth(vT.x),.0015),fy=max(fwidth(vT.y),.0015),jx=(1.-smoothstep(.003,.003+fx*1.3,g.x))*min(1.,.0045/fx),jy=(1.-smoothstep(.003,.003+fy*1.3,g.y))*min(1.,.0045/fy),sc=mod(floor(vT.x/.2+.5)+floor(vT.y/.2),2.);c*=1.-.62*max(jy,jx*mix(.55,1.,sc));}
c=mix(c,c*vec3(.42,.42,.38),smoothstep(.30,.85,w1.b*.6+w2.b*.3+.42*smoothstep(.95,1.16,vT.y))*.75);c=mix(c,c*vec3(.62,.70,.42),smoothstep(.30,.0,vT.y)*w2.g*.7);gN=normalize(gN+(a*nm.x+b*nm.y)*.7);sR=1.;`,
hallfl:`vec2 u;vec3 a,b;kqTri(gF,u,a,b);float fw=max(fwidth(u.x),fwidth(u.y));vec3 w1=texture2D(tWear,u/7.3).rgb,w2=texture2D(tWear,vec2(u.x/2.9,u.y/1.3)+.3).rgb,w3=texture2D(tWear,u/.41).rgb,w4=texture2D(tWear,u.yx/.105+.6).rgb;vec3 c=vC.rgb*vC.rgb*vec3(1.04,1.0,.955);
c*=1.+(w1.r-.5)*.16+(w2.r-.5)*.10+(w3.r-.5)*.20+(w4.r-.5)*.26;c=mix(c,c*vec3(1.17,1.16,1.14),smoothstep(.58,.86,w2.g*.6+w3.g*.4)*.55);c=mix(c,c*vec3(.80,.78,.75),smoothstep(.62,.95,w2.b)*.30);
{vec2 g=u/.31,k=floor(g),h=fract(sin(vec2(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3))))*43758.5);float r=length((fract(g)-.2-.6*h)*vec2(1.,.8+.4*h.y))*.31,q=.006+.013*h.x*h.y,e=max(fw*.8,.002);c*=1.-.40*step(.46,fract(h.x*7.3+h.y*3.1))*(1.-smoothstep(q-e,q+e,r))*min(1.,q/e);}
{vec2 g=u/.83+.37,k=floor(g),h=fract(sin(vec2(dot(k,vec2(41.3,289.1)),dot(k,vec2(173.5,97.3))))*24634.6);float r=length((fract(g)-.2-.6*h)*vec2(1.,1.6))*.83,q=.003+.005*h.y,e=max(fw*.8,.0015);c=mix(c,vec3(.42,.40,.35),.7*step(.5,h.x)*(1.-smoothstep(q-e,q+e,r))*min(1.,q/e));}
gN=normalize(gN+(a*(w4.r-.5)+b*(w4.g-.5))*.10*(1.-smoothstep(.002,.012,fw)));sR=clamp(vM.r+.16+(w1.r-.5)*.22+(w3.r-.5)*.12,.4,.95);`,
paint:`vec2 u;vec3 a,b;kqTri(gF,u,a,b);vec3 w1=texture2D(tWear,u/1.7).rgb,w2=texture2D(tWear,u/.43+.4).rgb;vec3 c=vC.rgb*vC.rgb;sR=vM.r;sM=vM.g;float r=vM.b;c*=1.-.16*r*(w1.b-.3)-.10*r*w1.g;
float h=vW.y-1.;float lo=h>-.02?exp(-max(h,0.)/.075):0.;float nz=w1.r*.34+w2.r*.30+texture2D(tWear,u/.11+.7).r*.36;float m=smoothstep(.0,.16,nz+lo*.60-(1.04-r*.20))*smoothstep(.12,.3,r);vec3 ru=mix(vec3(.10,.040,.016),vec3(.27,.125,.045),w2.g);c=mix(c,ru,m*step(.02,r));float ed=smoothstep(.0,.12,nz+lo*.60-(.98-r*.20))*(1.-m)*smoothstep(.12,.3,r);c=mix(c,c*.72,ed);sR=mix(sR,.93,m);sM*=1.-m;gN=normalize(gN+(a*(w2.r-.5)+b*(w2.g-.5))*(.025+.25*m));`,
slate:`vec3 a,b;kqGrad(vT,gF,a,b);float fw=fwidth(vT.x),fd=1.-smoothstep(.18,.55,fw),ph=vT.x*6.2831853;vec3 w1=texture2D(tWear,vec2(vT.x*KP,vT.y*KP)/3.1).rgb,w2=texture2D(tWear,vec2(vT.x*KP,vT.y*KP)/.9).rgb;vec3 c=vC.rgb*vC.rgb;c*=1.+(w1.r-.5)*.55+(w2.r-.5)*.25;c*=mix(1.,.74+.30*cos(ph),fd*KA);
float bd=fract(vT.x*KP/.91);c*=1.-.35*smoothstep(.012,.0,min(bd,1.-bd))*KA;sR=vM.r;gN=normalize(gN+a*sin(ph)*fd*KS);`,
tex:`vec3 a,b;kqGrad(vT,gF,a,b);vec3 c=texture2D(tX,vT).rgb,nm=texture2D(tXn,vT).rgb*2.-1.;vec3 w1=texture2D(tWear,vW.xz/4.1).rgb,w2=texture2D(tWear,vW.xz/.83).rgb;c*=1.+(w1.r-.5)*.5+(w2.r-.5)*.35;c=mix(c,c*vec3(.60,.57,.52),smoothstep(.55,.85,w2.g)*.5);
#ifdef KT
c*=KT;
#endif
gN=normalize(gN+(a*nm.x+b*nm.y)*KN);sR=vM.r;`,
// 砕石: 高さの絵を使い、目線に沿ってすき間の奥まで探す(近くだけ)。太陽の向きにも短く探して、石どうしの影を付ける
ballast:`vec3 a,b;kqGrad(vT,gF,a,b);vec3 w1=texture2D(tWear,vW.xz/6.1).rgb,w2=texture2D(tWear,vW.xz/1.7+.4).rgb;vec2 u=vT*.74;if(w1.g>.5){u=mat2(.71,.70,-.70,.71)*vT*.70+.2;vec3 q=a;a=.71*q-.70*b;b=.70*q+.71*b;}
vec2 dx=dFdx(vT)*.72,dy=dFdy(vT)*.72;if(w1.g>.5){dx=mat2(.71,.70,-.70,.71)*dx;dy=mat2(.71,.70,-.70,.71)*dy;}
vec3 vv=cameraPosition-vW;float ds=length(vv);vv/=ds;vec3 tv=vec3(dot(vv,a),dot(vv,b),max(dot(vv,gF),.12));float pf=smoothstep(16.,8.,ds),hs=1.;
if(pf>0.){vec2 st=-tv.xy/tv.z*.0375*pf;float n=floor(mix(22.,9.,tv.z)),d=0.,h=1.-textureGrad(tXn,u,dx,dy).b,pd=0.,ph=h;for(int i=0;i<22;i++){if(d>=h||float(i)>=n)break;pd=d;ph=h;d+=1./n;h=1.-textureGrad(tXn,u+st*d,dx,dy).b;}float k=clamp((ph-pd)/max((ph-pd)-(h-d),1e-4),0.,1.);d=mix(pd,d,k);u+=st*d;
vec3 ts=vec3(dot(kqSun,a),dot(kqSun,b),dot(kqSun,gF));vec2 sv=ts.xy/ts.z*.0375;float m=0.;for(int i=1;i<6;i++){float q=float(i)/6.*d*.9+.03;m=max(m,(d-q)-(1.-textureGrad(tXn,u+sv*q,dx,dy).b));}hs=1.-pf*smoothstep(.0,.16,m)*.85;}
vec3 c=textureGrad(tX,u,dx,dy).rgb,nm=textureGrad(tXn,u,dx,dy).rgb*2.-1.;c*=KB*(1.+(w1.r-.5)*.40+(w2.r-.5)*.22);float gr=smoothstep(.62,.86,w2.g)*KG;c=mix(c,vec3(.10,.085,.055),gr*.5);{float ru=clamp(vC.r*(1.+(w2.g-.5)*.9),0.,1.);c=mix(c,(c*.55+dot(c,vec3(.33))*.35)*vec3(1.18,.70,.42),ru*.8);}sO=hs;gN=normalize(gF*.75+(a*nm.x+b*nm.y)*.95);sR=1.;`,
soil:`vec2 u;vec3 a,b;kqTri(gF,u,a,b);vec3 w1=texture2D(tWear,u/5.1).rgb,w2=texture2D(tWear,u/1.1+.3).rgb,tf=texture2D(tX,u/2.).rgb*.4,nm=texture2D(tXn,u/2.).rgb*2.-1.;vec3 c=mix(vec3(.105,.080,.050)*(.65+.7*w2.r),tf*(.8+.5*w1.g),smoothstep(.30,.58,w1.r*.6+w2.g*.4));gN=normalize(gN+(a*nm.x+b*nm.y)*.9);sR=1.;`,
ground:`vec2 u=vec2(dot(gA,vec3(vW.xz,1.)),dot(gB,vec3(vW.xz,1.)));vec3 w1=texture2D(tWear,vW.xz/7.).rgb,w2=texture2D(tWear,vW.xz/1.3).rgb;vec3 c=texture2D(tX,u).rgb*.62;{float l0=dot(c,vec3(.3,.6,.1));c=max(mix(vec3(l0),c,1.75)-.006,vec3(.004));}float lm=dot(c,vec3(.3,.6,.1)),gr=smoothstep(.02,.20,(c.g-c.b)/max(lm,.004)+(w1.r-.5)*.25)*(1.-smoothstep(.16,.30,lm));
vec2 a2=mat2(.80,.60,-.60,.80)*vW.xz*.83+.3;float k=smoothstep(.40,.60,w1.g);vec3 tf=mix(texture2D(tT,vW.xz/2.).rgb,texture2D(tT,a2/2.).rgb,k)*.4,tn=mix(texture2D(tXn,vW.xz/2.).rgb,texture2D(tXn,a2/2.).rgb,k)*2.-1.;tf*=1.+(w1.r-.5)*.9;
vec3 dc=c*(1.+(w1.r-.5)*.4+(w2.r-.5)*.5);c=mix(dc,tf*mix(1.,clamp(lm/.055,.6,1.6),.5),gr);gN=normalize(gN+vec3(tn.x,0.,tn.y)*.9*gr+vec3(w2.r-.5,0.,w2.g-.5)*.5*(1.-gr));sR=1.;`,
sign:`vec3 c=texture2D(tX,vT).rgb;sR=.32;`,
led:`vec3 c=texture2D(tX,vT).rgb;sR=.25;totalEmissiveRadiance+=c*.75;c*=.12;`,
skylight:`vec3 c=vC.rgb*vC.rgb;float sq=mix(.5+.5*cos(vT.x*6.28318),.5,smoothstep(.2,.6,fwidth(vT.x)));totalEmissiveRadiance+=c*mix(.33,.50,sq)*(1.15-.35*texture2D(tWear,vW.xz*.23).r);c*=.6;sR=.6;`,
lamp:`vec3 c=vC.rgb*vC.rgb;sR=.3;totalEmissiveRadiance+=c*(c.g>.5?9.:2.6);`,
mesh:`vec2 q=vec2(vT.x+vT.y,vT.x-vT.y)/.056,f=abs(fract(q)-.5),w=fwidth(q);vec2 l=clamp((.055+w*.6-(.5-f))/max(w*1.2,vec2(.02)),0.,1.);l=mix(l,vec2(.11),smoothstep(.35,.9,w));diffuseColor.a=max(l.x,l.y);vec3 c=vec3(.42,.44,.45);sR=.5;sM=.4;`,
glass:`vec3 c=vec3(.03,.04,.042);sR=.04;`};
// ざらつきの強さ(0〜1、推定)。小さな凹凸が影を作るので、太陽を背にすると明るく、太陽へ向くと暗く見える。明るさの基準は写真M10(太陽を背にした舗装)
// 駅の白い板の壁(lpanel): 約0.9 mごとの継ぎ目、足もとの汚れ、雨だれ(どれも推定)。vT.y はレール上面からの高さ+10
SURF.lpanel=`vec2 u;vec3 a,b;kqTri(gF,u,a,b);vec3 w1=texture2D(tWear,u/2.7).rgb,w2=texture2D(tWear,u/.61+.4).rgb,w3=texture2D(tWear,vec2(u.x/.55,u.y/4.3)+.2).rgb;vec3 c=vC.rgb*vC.rgb;float up=abs(gF.y),h=vT.y-11.;sR=vM.r;sM=vM.g;c*=.97+.10*(w1.r-.5)+.06*(w2.r-.5);
if(up<.5){float x=vT.x/.91,f=fwidth(x),id=floor(x+.5),g=abs(fract(x+.5)-.5),j=(1.-smoothstep(.0035,.0035+f*1.3,.5-g))*min(1.,.0055/max(f,.0055));c*=1.-.42*j;c*=.975+.05*fract(sin(id*91.7)*43758.5);float lo=smoothstep(.55,.0,h)*step(-.3,h);c=mix(c,c*vec3(.62,.58,.52),lo*(.35+.65*w2.g));c*=1.-.16*smoothstep(.55,.95,w3.g*.7+w1.b*.3);c*=1.-.10*smoothstep(.62,.9,w2.b)*smoothstep(1.6,.6,h);}`;
SURF.lconc=SURF.conc.replace('smoothstep(.35,0.,vW.y-(vW.y>.95?1.:-.4))','0.').replace('c*=1.+(w1.r-.5)*.5+(w2.r-.5)*.25;','{float k=gF.y<-.5?.3:1.;c*=1.+((w1.r-.5)*.5+(w2.r-.5)*.25)*k;}');for(const k of['lground','lfar'])SURF[k]=SURF.ground.replace(/^vec2 u=.*?;(?=vec3 w1)/,'vec2 u=vT;').replace('smoothstep(.02,.20,(c.g-c.b)/max(lm,.004)+(w1.r-.5)*.25)','smoothstep(.20,.46,(c.g-c.b)/max(lm,.004)+(w1.r-.5)*.18)');      // 駅間: 地面の写真の場所は頂点から、コンクリートは高さで汚さない
// 雨にぬれた面: 雨のかかる所(kqS。真上に近い向きで描いた影の画像で見分ける)だけ、暗くして、水の膜に空を映す。平らな所には水たまりと、雨つぶの波紋。
// 数字は [ぬれた色の暗さ, 水の膜のざらつき, 水たまりの多さ]。どれも推定
const WETK={asphalt:[.47,.27,1],conc:[.56,.34,.7],lconc:[.56,.34,.7],tex:[.60,.24,.8],cmu:[.62,.5,0],ballast:[.43,.36,0],soil:[.55,.6,.5],ground:[.62,.7,.25],lground:[.62,.7,.25],lfar:[.7,.8,0],town:[.60,.28,.15],paint:[.86,.16,0],lpanel:[.86,.2,0],slate:[.62,.3,0],sign:[.95,.12,0],mesh:[.9,.3,0],hallfl:[.8,.2,.2]};
const WETS=k=>{const w=WETK[k];if(!w||!K.weather)return'';return`if(KQW.y>0.){float fl=smoothstep(.93,.995,gF.y),wu=smoothstep(.02,.75,gF.y)*kqS*KQW.y+.30*KQW.y*(1.-smoothstep(.0,.3,abs(gF.y)))*smoothstep(.05,.22,kz)*kqS;
vec3 a1=texture2D(tWear,vW.xz/7.9+.17).rgb,a2=texture2D(tWear,vW.zx/2.3+.6).rgb;
if(wu>.004){float pd=${w[2].toFixed(2)}*fl*smoothstep(.535,.60,a1.g*.72+a2.r*.28),dk=mix(${w[0].toFixed(2)},.36,pd),r=mix(${w[1].toFixed(2)}*(.8+.4*a2.g),.045,pd),ds=length(vViewPosition);
vec3 n=normalize((viewMatrix*vec4(normalize(mix(gN,gF,mix(.45,.97,pd))),0.)).xyz);
${w[2]>=.5?`if(ds<11.&&fl>.5){vec2 q=vec2(0.);for(int i=0;i<2;i++){float f=float(i);vec2 g=vW.xz*(3.1+f*1.7)+f*5.3,c=floor(g);vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*43758.5453);float t=fract(uT*(.9+.5*h.z)+h.x*7.);vec3 h2=fract(h*7.31+floor(uT*(.9+.5*h.z)+h.x*7.)*vec3(.37,.71,.13));vec2 d=g-c-(.3+.4*h2.xy);float l=length(d)+1e-4,x=(l-t*.42)*46.;q+=d/l*cos(x)*exp(-x*x*.055)*(1.-t)*step(.25,h2.z);}n=normalize(n+(viewMatrix*vec4(q.x,0.,q.y,0.)).xyz*(.05+.24*pd)*smoothstep(11.,5.,ds));}`:''}
float nv=clamp(dot(n,geometry.viewDir),0.,1.),F=.02+(1.-.02)*pow(1.-nv,5.)*mix(1.-r*.75,1.,pd);wu=min(wu,1.);
reflectedLight.indirectDiffuse*=mix(1.,dk,wu);reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,getIBLRadiance(geometry.viewDir,n,r)*F*clamp(kz/.22,.12,1.)*${/ballast|soil|ground|lfar/.test(k)?'.34':'1.05'},wu*(1.-sM));}}`;};
const RG={lconc:.25,lground:.5,lfar:.5,asphalt:.35,conc:.25,cmu:.25,slate:.2,ballast:.40,tex:.25,ground:.5,soil:.5};
K.station=(buf,X,sc,o={})=>{const n=new DataView(buf).getUint32(0,true),H=o.H||JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),B=4+n,out=[],U={tLM:{value:X.light},tWear:{value:X.wear}};K.wear={value:X.wear};
  const mats=o.mats||{};const mat=c=>{if(mats[c])return mats[c];let k=c,def='',xt=X.wear,xn=X.wear;if(c==='asphalt'){xt=X.asphalt;xn=X.asphalt_n;}else if(c==='conc'||c==='cmu'||c==='lconc'){xt=X.concrete;xn=X.concrete_n;}else if(c==='slate'){def='#define KP .13\n#define KA 1.\n#define KS .55\n';}else if(c==='slate2'){k='slate';def='#define KP .42\n#define KA .45\n#define KS .55\n';}else if(/ballast/.test(c)){k='ballast';xt=X.ballast;xn=X.ballast_n;def=c==='ballast1'?'#define KB vec3(1.12,1.10,1.06)\n#define KG .5\n':'#define KB vec3(.72,.60,.49)\n#define KG .7\n';}else if(/groove|tactile|block/.test(c)){const b=c==='blockb'?'block':c;k='tex';xt=X[b];xn=X[b+'_n'];if(b!==c)def+='#define KT vec3(.76,.65,.60)\n';def+='#define KN '+(/block/.test(c)?'1.0':'.9')+'\n';}else if(/^sign/.test(c)){k=c==='sign_led'||c==='sign_se'?'led':'sign';xt=X[c==='sign_se'?'sign_st':c];}else if(c==='skylight')k='skylight';else if(/ground|lfar/.test(c)){xt=X[c];xn=X.turf_n;}else if(c==='soil'){xt=X.turf;xn=X.turf_n;}else if(c==='mesh')k='mesh';else if(c==='lampred')k='lamp';else if(c==='pdoor')k='paint';else if(c==='pdglass')k='glass';
    const m=mats[c]=new T.MeshStandardMaterial({name:c,side:T.DoubleSide,envMapIntensity:1});m.shadowSide=T.DoubleSide;if(k==='glass'){m.transparent=true;m.opacity=.42;m.depthWrite=false;}if(k==='mesh'){m.transparent=true;m.depthWrite=false;}
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uT:K.time,uTr:K.tr1,uTrA:K.trA,uTrB:K.trB,tLD:{value:X.light_d||X.wear},uOut:K.out,tX:{value:xt},tXn:{value:xn},tP:{value:X.platform},tT:{value:X.turf},gA:{value:V3(...H.ground[0])},gB:{value:V3(...H.ground[1])}});
      s.vertexShader=s.vertexShader.replace('#include <common>',VH).replace('#include <project_vertex>','#include <project_vertex>\nvC=aC;vM=aM;vL=aL;vK=aK;vT=aT*KT;vW=(modelMatrix*vec4(transformed,1.)).xyz;vN=normal;').replace('KT',c==='asphalt'||/^sign|^lground|^lfar/.test(c)?'1.':'63.99902');
      s.fragmentShader=def+s.fragmentShader.replace('#include <common>',FH+(H.d8&&X.light_d?TRB:'')+(c==='asphalt'?'\nuniform sampler2D tP;':'')+(/ground|lfar/.test(c)?'\nuniform sampler2D tT;':'')).replace('#include <map_fragment>',`gF=normalize(vN)*(gl_FrontFacing?1.:-1.);gN=gF;sR=.8;sM=0.;sO=1.;{${SURF[k]}diffuseColor.rgb=max(c,vec3(.002));}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=sR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=sM;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
        .replace('#include <aomap_fragment>',`
#ifdef TONE_MAPPING
kqO=uOut;
#endif
vec3 kl=vC.a>.5?texture2D(tLM,vK).rgb:vL.rgb;${H.d8&&X.light_d?'kl=kqE8(kl,vL,vC,vK);':''}kl=kl*kl*${H.lmax.toFixed(2)}*kqT(vW);float kz=dot(kl,vec3(.3,.6,.1));kl=max(mix(vec3(dot(kl,vec3(.2126,.7152,.0722))),kl,1.6),kl*.5);kl=kqC(kl,gF.y);const vec3 kd=vec3(-.35,.90,.18);kl*=clamp(1.+.85*(dot(gN,kd)-dot(gF,kd)),.45,1.6);${RG[k]?`{vec3 ld=directionalLights[0].direction;float nl=clamp(dot(geometry.normal,ld),0.,1.),nv=clamp(dot(geometry.normal,geometry.viewDir),.02,1.),q=dot(ld,geometry.viewDir)-nl*nv;reflectedLight.directDiffuse*=clamp((1.+${RG[k].toFixed(2)}*q/(q>0.?max(nl,nv):1.))/(1.+${RG[k].toFixed(2)}*1.1),.25,1.35);}`:''}reflectedLight.directDiffuse*=sO;reflectedLight.directSpecular*=sO;reflectedLight.indirectDiffuse=diffuseColor.rgb*(1.-sM)*kl;reflectedLight.indirectSpecular*=KQW.x>0.?clamp(kz/.30,0.,1.):clamp(dot(kl,vec3(.3,.6,.1))/.30,.0,1.);${WETS(k)}`);};
    m.customProgramCacheKey=()=>'st'+k+def+(c==='asphalt')+(H.d8&&X.light_d?'d':'');return m;};
  for(const g of o.g?H.groups.slice(...o.g):H.groups){const G=new T.BufferGeometry,a=(k,A,s,nz)=>new T.BufferAttribute(new A(buf,B+g.a[k],g.nv*s),s,nz),q=new Uint16Array(buf,B+g.a.p,g.nv*4),p=new Float32Array(g.nv*3);for(let i=0;i<g.nv;i++)for(let j=0;j<3;j++)p[i*3+j]=g.lo[j]+q[i*4+j]/65535*g.sc[j];
    G.setAttribute('position',new T.BufferAttribute(p,3));G.setAttribute('normal',a('n',Int8Array,4,true));G.setAttribute('aC',a('c',Uint8Array,4,true));G.setAttribute('aM',a('m',Uint8Array,4,true));G.setAttribute('aL',a('l',Uint8Array,4,true));G.setAttribute('aK',a('k',Uint16Array,2,true));G.setAttribute('aT',a('t',Uint16Array,2,true));G.setIndex(new T.BufferAttribute(new(g.w?Uint32Array:Uint16Array)(buf,B+g.i,g.ni),1));
    const m=new T.Mesh(G,mat(g.c));m.name=g.c;m.matrixAutoUpdate=false;m.castShadow=!/ground|lfar|glass|ballast|mesh/.test(g.c);m.receiveShadow=true;if(/glass|mesh/.test(g.c))m.renderOrder=3;sc.add(m);out.push(m);}
  return out;};
// ---------------------------------------------------------------- 木と草
K.time={value:0};
const PV=`attribute vec4 iP,iQ;attribute vec3 iC;varying vec3 pR,pU,pF,pL;varying vec2 pT;varying vec4 pC;uniform float uT;uniform vec3 sdir;
#include <common>`,PB=sun=>`vec3 kf=${sun?'sdir':'normalize(-(transpose(mat3(viewMatrix))*viewMatrix[3].xyz)-iP.xyz)'};vec3 kr=normalize(cross(vec3(0.,1.,0.),kf));vec3 ku=normalize(mix(vec3(0.,1.,0.),cross(kf,kr),${sun?'1.':'iQ.w>.5?.12:.45'}));float ks=iP.w*1.12*max(1.,iQ.x);vec2 kq=position.xy;float sw=sin(uT*1.3+iP.x*.35)*.6+sin(uT*2.9+iP.z*.7)*.4;vec3 transformed=iP.xyz+(kr*(kq.x*(iQ.z>0.?1.:-1.))+ku*kq.y)*ks${sun?'-sdir*iP.w*.75':'+kr*sw*(kq.y+.4)*step(-.4,kq.y)*.035*min(iP.w,1.2)'};
pR=kr*(iQ.z>0.?1.:-1.);pU=ku;pF=normalize(cross(kr,ku));pL=vec3(kq*max(1.,iQ.x),abs(iQ.z));float ti=iQ.y;pT=(vec2(mod(ti,4.),floor(ti*.25))+vec2(kq.x*.498+.5,.5-kq.y*.498))/4.;pC=vec4(iC,iQ.w);`;
K.trees=(W,X,sc)=>{let rn=7;const rnd=()=>(rn=(rn*16807)%2147483647)/2147483647,A=[1,1.15,.95,1.45,.75,.6,.8,.8,.7,1,.62,1,.52,.62,.82,1],P=[],Q=[],Cc=[],put=(x,y,z,r,k,o,c)=>{P.push(x,z,-y,r);Q.push(A[k],k,(rnd()<.5?-1:1)*o,k>5&&k<8||k>10&&k<14?1:0);Cc.push(...c);};
  for(const t of W.trees){const r=t[3],h=t[4]||r,big=r>2.1,u=rnd(),k=big?(h>r*1.12&&u<.35?3:[0,1,2,9,1][Math.floor(u*5)]):r>1.0?[4,9,1,10,9,2][Math.floor(u*6)]:[4,5,10,9][Math.floor(u*4)],v=.78+rnd()*.42,w=rnd();put(t[0],t[1],t[2]+(big?r*.05:0),(k===3?h/1.35:r)*1.12,k,1,[v*(.88+w*.34),v,v*(.80+w*.3)]);}
  for(const p of W.grass){if(p[4]>=0){const k=p[4],v=.78+rnd()*.46,y=.9+rnd()*.3;put(p[0],p[1],p[2]+(k===15?0:p[3]*A[k]*.96),p[3],k,.95,[v*y,v,v*(1.1-y*.2)]);continue;}const v=.75+rnd()*.5,u=rnd(),y=.9+rnd()*.3,k=p[3]>.7&&u<.42?11:p[3]<.45&&u<.38?(u<.2?10:4):u<.80?6:7,q=k===11?1.0+rnd()*.4:k===10||k===4?.62:.60+rnd()*.18;put(p[0],p[1],p[2]+p[3]*q*(k===11?.94:k===10||k===4?.42:.76),p[3]*q,k,.9,[v*y,v,v*(1.1-y*.2)]);}for(const p of W.flowers||[])put(p[0],p[1],p[2],p[3],8,1,[1,1,1]);
  const G=new T.InstancedBufferGeometry,I=(a,n)=>new T.InstancedBufferAttribute(new Float32Array(a),n);G.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));G.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));G.setIndex([0,1,2,0,2,3]);G.setAttribute('iP',I(P,4));G.setAttribute('iQ',I(Q,4));G.setAttribute('iC',I(Cc,3));G.instanceCount=P.length/4;
  const u={tP:{value:X.plant},tPl:{value:X.plant_l},tPm:{value:X.plant_m},uT:K.time,sdir:{value:SD}},m=new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.5});m.alphaToCoverage=true;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>',PV).replace('#include <begin_vertex>',PB(false));
    s.fragmentShader=s.fragmentShader.replace('#include <common>','uniform sampler2D tP,tPl,tPm;varying vec3 pR,pU,pF,pL;varying vec2 pT;varying vec4 pC;vec3 kA,kB;\n#include <common>').replace('#include <map_fragment>',`vec4 kt=texture2D(tP,pT);vec2 dx=dFdx(pT)*2048.,dy=dFdy(pT)*2048.;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));float al=kt.a*(1.+min(lod,3.)*.10);al=clamp((al-.5)/max(fwidth(al),.0001)+.5,0.,1.);if(al<.06)discard;kA=texture2D(tPl,pT).rgb;kB=texture2D(tPm,pT).rgb;kA*=kA;kB*=kB;vec3 kc=kt.rgb*.4*pC.rgb;kc=mix(vec3(dot(kc,vec3(.25,.65,.10))),kc,.74)*vec3(1.09,1.06,1.30);diffuseColor=vec4(kc,al);`).replace('#include <alphatest_fragment>','')
      .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(pF,0.)).xyz);vec3 geometryNormal=normal;')
      .replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
{vec3 sd=vec3(-.6985,.6187,.3592),w=vec3(dot(sd,normalize(pR)),dot(sd,normalize(pU)),dot(sd,normalize(pF)));vec3 w2=w*w/dot(w,w);float a=(w.x>0.?kA.r:kA.g)*w2.x+max(w.y,0.)/max(abs(w.y),.001)*kA.b*w2.y+max(w.z,0.)/max(abs(w.z),.001)*kB.r*w2.z,b=w.z<0.?kB.g*w2.z:0.;vec3 lt=directLight.color*BRDF_Lambert(diffuseColor.rgb);float th=max(dot(-geometry.viewDir,directionalLights[0].direction),0.);a*=.22+1.75*a;reflectedLight.directDiffuse=lt*(vec3(2.45,2.5,3.0)*a+vec3(1.9,1.9,.55)*b*(1.6+2.2*th*th))+directLight.color*vec3(.0085)*a*a;}      // 葉の表の光、葉を透ける黄緑の光(太陽へ向くほど強い)、葉の表面のつや。強さは写真M6・M10に合わせた`)
      .replace('#include <aomap_fragment>','{float up=clamp(pL.y*.4+.6,0.,1.);reflectedLight.indirectDiffuse=diffuseColor.rgb*kqC(mix(vec3(.10,.11,.07),vec3(.31,.35,.37),up),up*1.6-.6)*kB.b*mix(kB.b,1.,.25)*1.12*abs(pL.z);}');};m.customProgramCacheKey=()=>'plant';
  const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});d.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>',PV).replace('#include <begin_vertex>',PB(true));s.fragmentShader=s.fragmentShader.replace('#include <common>','uniform sampler2D tP;varying vec2 pT;\n#include <common>').replace('#include <map_fragment>','if(texture2D(tP,pT).a<.45)discard;');};d.customProgramCacheKey=()=>'plantd';
  const M=new T.Mesh(G,m);M.customDepthMaterial=d;M.castShadow=M.receiveShadow=true;M.frustumCulled=false;M.renderOrder=1;sc.add(M);return M;};
// ---------------------------------------------------------------- 車両の材質
const BOX=`#define KQ_BOX
varying vec3 vQ;
uniform mat4 cM,cI;uniform vec3 bA,bB,bP;uniform float pS;varying vec3 vW;
vec3 kqBox(vec3 r){vec3 p=vec4(vQ,1.).xyz,d=(cI*vec4(r,0.)).xyz;d+=vec3(1e-5);vec3 t=max((bB-p)/d,(bA-p)/d);float k=max(0.,min(min(t.x,t.y),t.z));if(d.y<0.&&p.y>1.02){float q=(1.01-p.y)/d.y;float z=(p.z+d.z*q)*pS;if(q<k&&(z>1.42||z<-5.05))k=q;}return normalize((cM*vec4(p+d*k-bP,0.)).xyz);}
#include <common>`;
// 鋼板のわずかなゆがみ(1000分の2ほどの傾き。量は写真M10の映り込みの波打ちからの推定)
const WAVE=`#include <normal_fragment_maps>
{vec3 q=vec4(vQ,1.).xyz;vec3 w=vec3(.0020*cos(q.x*6.9+1.7*sin(q.y*2.1))+.0011*cos(q.x*15.7+q.y*3.),.0024*cos(q.y*7.7+1.6*sin(q.x*1.3))+.0012*sin(q.x*3.1+q.y*13.),0.);normal=normalize(normal+(viewMatrix*cM*vec4(w,0.)).xyz);}`;
// 背もたれの縦の縫い目、首元の横じわ、布の毛羽の明るさ(位置は src/interior.py と同じ。補助席にはない)
const SEAM=`#include <map_fragment>
{vec3 q=vec4(vQ,1.).xyz;vec3 nl=normalize(normalize(cross(dFdx(vQ),dFdy(vQ))));if(dot(nl,(cI*vec4(cameraPosition-vW,0.)).xyz)<0.)nl=-nl;
float x=q.x,aux=max(max(step(abs(x-2.090),.095),step(abs(x-4.383),.095)),max(max(step(abs(x-13.220),.095),step(abs(x-12.367),.095)*uHd*step(0.,q.z)),step(abs(x-15.509),.095)*(1.-uHd)));
float bk=smoothstep(.75,.9,abs(nl.x))*(1.-aux),z=abs(q.z),lo=z<.817?.386:.819,hi=z<.817?.815:1.262,f=(z-lo)/(hi-lo)*6.,n=clamp(floor(f+.5),1.,5.),d=abs(f-n)*(hi-lo)/6.,t=(q.y-1.571-sign(nl.y)*.009)/.667,px=max(fwidth(q.z)+fwidth(q.y),1e-5);
float w=max(.0019,px*.6),g=exp(-d*d/(w*w))*.0019/w*.55+exp(-d*d/.00022)*.10,lum=smoothstep(.03,.08,t)*smoothstep(.545,.50,t);
float c=0.;for(int i=0;i<3;i++){float e=(t-(.555+float(i)*.0275))*.667,v=max(.0026,px*.6);c+=exp(-e*e/(v*v))*.0026/v*.5;}float ed=smoothstep(.0,.03,min(z-lo,hi-z));
diffuseColor.rgb*=1.-bk*(g*lum+c*ed+.16*exp(-pow((t-.58)/.045,2.)));
// 縦の筋は1本ずつ丸くふくらみ、明るさも少しずつ違う(写真P)。斜めから見ると、起毛が白っぽく光る(写真P・J)
vec3 vd=normalize((cI*vec4(cameraPosition-vW,0.)).xyz);float ch=floor(f),ph=f-ch-.5,rn=fract(sin(ch*12.9898+floor(z*1.22)*7.7+floor(x*1.18)*31.7+sign(q.z)*3.1)*43758.5453)-.5;
diffuseColor.rgb*=1.+bk*lum*(.07-.34*ph*ph+.10*rn+.42*ph*clamp(vd.z*sign(q.z)*1.4,-1.,1.));
float sh=pow(1.-clamp(abs(dot(vd,nl)),0.,1.),2.2);diffuseColor.rgb=diffuseColor.rgb*(1.+.55*sh)+vec3(.050,.052,.075)*sh;}`;
// 車内のつや: 外の景色のかわりに、その場の明るさと、天井の2本の照明が映るようにする
// 棚の丸棒が天井の照明をさえぎってできる縞の影(写真Q・Jの壁に見える。棒の位置は src/interior.py と同じ、濃さは推定)
const BARS=`{vec3 q=vec4(vQ,1.).xyz;float f=(2.918-q.y)/(3.355-q.y),zi=mix(abs(q.z),.653,f);if(f>.02&&q.y>2.2&&zi>.96&&zi<1.265){float x=q.x,o=max(0.,min(min(max(.33-x,x-1.72),max(4.33-x,x-13.3)),max(15.6-x,x-17.25))),bl=3.1416*(.120*f/.049+.06);kb-=.30*exp(-o/.55)*.53*sin(bl)/bl*step(bl,3.1416)*cos((1.236-zi)/.049*6.2832)*smoothstep(.96,.985,zi)*smoothstep(1.265,1.24,zi);}}`;
// 壁・天井の化粧板: ごく薄い手あか(手の届く高さ)、すみの汚れ、塗装面の細かなゆらぎ
const PANEL=`#include <color_fragment>
{vec3 q=vec4(vQ,1.).xyz;if(diffuseColor.r>.10&&diffuseColor.r>2.5*diffuseColor.g)diffuseColor.rgb*=vec3(.86,.62,.72);float l=smoothstep(.55,.75,min(diffuseColor.g,1.));if(l>0.){vec2 w=abs(q.z)>1.2?q.xy:q.zy;vec3 a=texture2D(tWear,w/.8).rgb,b=texture2D(tWear,w/2.7+.4).rgb;float hd=smoothstep(1.7,2.1,q.y)*smoothstep(2.75,2.4,q.y),ft=smoothstep(1.42,1.2,q.y);diffuseColor.rgb*=mix(vec3(1.),vec3(.945,.965,.835)*(1.+(b.g-.5)*.018+(a.r-.5)*.014*(1.+hd)-ft*.07*(.4+a.b)),l);
// 運転台の塗装: 使い込んだこすれと、つやのむら(写真G・O)
if(uHd>.5&&q.x>16.41&&l<.5){vec2 k=abs(q.z)>1.2?q.xy:q.zx+q.yy*vec2(.13,1.);vec3 c=texture2D(tWear,k/.37).rgb,d=texture2D(tWear,k/1.1+.7).rgb;diffuseColor.rgb*=1.+(c.r-.5)*.34+(d.g-.5)*.30;}}}`;
// 床: 細かなこすれ跡、壁ぎわと座席の下の汚れ
const FLOOR=`#include <map_fragment>
{vec3 q=vec4(vQ,1.).xyz;vec3 a=texture2D(tWear,q.xz/.9).rgb,b=texture2D(tWear,q.xz/3.1+.3).rgb;float z=abs(q.z);diffuseColor.rgb*=1.+(b.g-.5)*.035+(a.r-.5)*.04-.10*smoothstep(1.02,1.27,z)*(.5+a.b);diffuseColor.rgb*=vec3(.65,.67,.73);
for(int i=0;i<2;i++){float k=float(i);vec2 g=q.xz*(1.9+k*1.3)+k*7.3,c=floor(g),u=fract(g)-.5;vec4 h=fract(sin(vec4(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9)),dot(c,vec2(83.7,157.3))))*43758.5453);float an=h.x*6.2832;vec2 r=vec2(u.x*cos(an)+u.y*sin(an),u.y*cos(an)-u.x*sin(an));r.y+=(r.x*r.x-.02)*(h.y-.5)*3.;float w=.0035+fwidth(g.x)*.7,s=smoothstep(.10+.2*h.z,.05,abs(r.x-(h.w-.5)*.2))*exp(-pow((r.y-(h.y-.5)*.4)/w,2.))*step(.55,h.z)*.0045/w;diffuseColor.rgb*=1.-.42*s;}}`;
const GLOSS=`float nw=min(length(fwidth(geometry.normal)),.6);vec3 rw=inverseTransformDirection(reflect(-geometry.viewDir,geometry.normal),viewMatrix),rl=(cI*vec4(rw,0.)).xyz,pl=vec4(vQ,1.).xyz;float up=rl.y*.5+.5,cbg=uHd*step(16.41,pl.x);vec3 rad=kl*mix(.30,1.,up);
if(cbg>.5&&rl.x>.03){float tt=max(17.55-pl.x,.02)/rl.x,bb=material.roughness*material.roughness*tt*1.6+.04;vec3 h=pl+rl*tt;rad=mix(rad,vec3(.50,.56,.62)*uDay,.92*smoothstep(2.02-bb,2.02+bb,h.y)*smoothstep(3.0+bb,3.0-bb,h.y)*smoothstep(1.3+bb,1.3-bb,abs(h.z)));}
if(abs(rl.z)>.04&&material.roughness<.8){float tt=(sign(rl.z)*1.29-pl.z)/rl.z,bb=material.roughness*material.roughness*tt*1.6+.03;vec3 h=pl+rl*tt;float wy=smoothstep(1.92-bb,1.92+bb,h.y)*smoothstep(2.87+bb,2.87-bb,h.y),wx=max(max(smoothstep(.32-bb,.32+bb,h.x)*smoothstep(1.69+bb,1.69-bb,h.x),smoothstep(4.73-bb,4.73+bb,h.x)*smoothstep(12.95+bb,12.95-bb,h.x)),smoothstep(15.9-bb,15.9+bb,h.x)*smoothstep(17.2+bb,17.2-bb,h.x));rad=mix(rad,vec3(.50,.56,.62)*uDay,wy*wx*.85);}
if(material.roughness>.8)rad*=.2;else if(cbg>.5){if(rl.y>.05){float tt=max(3.33-pl.y,.02)/rl.y,bb=material.roughness*material.roughness*tt*2.+.05+tt*nw*2.4;vec3 h=pl+rl*tt;rad+=vec3(1.,.985,.95)*uCab*uLed*.75*smoothstep(.33+bb,.33-bb,abs(h.z))*smoothstep(16.56-bb,16.56+bb,h.x)*smoothstep(17.16+bb,17.16-bb,h.x)*.36/(.36+bb*bb*4.);}}else if(rl.y>.03){float tt=(3.355-pl.y)/rl.y,zz=abs(abs(pl.z+rl.z*tt)-.653),xx=pl.x+rl.x*tt,bb=material.roughness*material.roughness*tt*2.+.012+tt*nw*2.4,ee=max(0.,zz-.060);if(tt>.004)rad+=vec3(1.,.985,.95)*min(uLed*6.,30.)*.060/sqrt(.0036+bb*bb)*exp(-ee*ee/(bb*bb))*smoothstep(.87-bb,.87+bb,xx)*smoothstep((uHd>.5?15.56:16.79)+bb,(uHd>.5?15.56:16.79)-bb,xx)*smoothstep(.02,.25,dot(kl,vec3(.33)));}
/*CEIL*/reflectedLight.indirectSpecular=rad*EnvironmentBRDF(geometry.normal,geometry.viewDir,material.specularColor,material.specularF90,material.roughness);`;
// 天井のつやのある板に映る中づり広告(写真集「天井部」)。反射した視線が、どの広告のどこに当たるかを計算する。位置と絵の番号は src/interior.py の「中づり広告の位置」と必ずそろえる
const CEIL=`if(roughness<.2&&pl.y>3.34&&pl.y<3.41&&rl.y<-.01&&abs(rl.x)>.02){float A1=uHd>.5?14.548:14.363,bt=9.,bk=-1.;vec3 bh=vec3(0.);for(int i=0;i<5;i++){float X=i==0?3.237:i==1?5.750:i==2?(3.237+A1)*.5:i==3?A1-2.513:A1,t=(X-pl.x)/rl.x;if(t>.01&&t<bt){vec3 h=pl+rl*t;if(abs(h.z)<.5165&&abs(h.y-3.140)<.163){bt=t;bk=float(i);bh=h;}}}
float pa=length(fwidth(normalize(vViewPosition)));if(bk>-.5){float s=-sign(rl.x),y=-bh.z,j=step(0.,y),l=mod(bk*5.+j*3.+step(0.,s)*7.+2.,12.);vec2 q=vec2((y-(j*2.-1.)*.259)*s/.2575,(bh.y-3.140)/.163)*.5+.5;
vec3 c=texture2DLodEXT(tAd,(vec2(mod(l,4.)*478.,floor(l/4.)*340.)+1.+clamp(vec2(q.x,1.-q.y),.01,.99)*vec2(470.,332.))/2048.,log2(1.+923.*((length(vViewPosition)+bt)*pa+.004*bt))).rgb;rad=c*max(kl,vec3(.3))*1.1;}}`;
K.adT={value:null};
K.inCar={value:0};
// 客室の握り棒と手すり: 床、座席、壁、天井、照明のどれが映るかを部屋の箱で求める(写真集の「吊革」「車いすスペース」の、明るい筋と暗い筋に合わせる。濃さは推定)
// 荷棚の下側は、上からの照明が届かず暗い(写真集「荷棚」: 棒の下側はほぼ黒、前の縁の裏は壁の約2割、腕は約4割)。光を近くの点でならすと上の明るさがにじむので、ここで下げる。番号札はつやのないシール
const RACK=m=>`{vec3 rq=vec4(vQ,1.).xyz;float rz=abs(rq.z);if(rz>.87&&rz<1.236&&rq.y>2.87&&rq.y<3.){float un=smoothstep(-.05,-.75,inverseTransformDirection(geometry.normal,viewMatrix).y),kd=${m?'.10':'(rz<.965?.22:.45)'};kl*=mix(1.,kd,un);}}`;
const RACKN=`{vec3 rq=vec4(vQ,1.).xyz;if(abs(abs(rq.z)-.879)<.012&&rq.y>2.89&&rq.y<2.96)reflectedLight.indirectSpecular*=.12;}`;
const CHROME=`if(cbg<.5&&roughness<.2){vec3 kc=max(kl,vec3(.24));float tf=rl.y<-.02?(1.153-pl.y)/rl.y:99.,tc=rl.y>.02?(3.366-pl.y)/rl.y:99.,tw=abs(rl.z)>.02?(sign(rl.z)*1.288-pl.z)/rl.z:99.;tf=max(tf,.01);tc=max(tc,.01);tw=max(tw,.01);float hy=pl.y+rl.y*tw;
vec3 e=tf<min(tw,tc)?kc*mix(vec3(.20,.17,.21),vec3(.52,.47,.38),smoothstep(.34,.24,abs(pl.z+rl.z*tf))):tw<tc?kc*mix(mix(vec3(.21,.17,.22),vec3(.80,.80,.72),smoothstep(1.75,2.0,hy)),vec3(.30,.30,.29),smoothstep(2.90,2.96,hy)*smoothstep(3.10,3.04,hy)):kc*.95;
float tt=min(tw,min(tf,tc));e=mix(e,kc*.20,smoothstep(1.6,4.5,tt)*step(tt,90.));vec3 h=pl+rl*tw;float b=.03+tw*.03;if(tw<tc&&tw<tf)e=mix(e,vec3(.50,.56,.62)*uDay,.85*smoothstep(1.95-b,1.95+b,h.y)*smoothstep(2.87+b,2.87-b,h.y)*max(smoothstep(4.73-b,4.73+b,h.x)*smoothstep(12.95+b,12.95-b,h.x),max(smoothstep(.32,.36,h.x)*smoothstep(1.69,1.65,h.x),smoothstep(15.9,15.94,h.x)*smoothstep(17.2,17.16,h.x))));
if(rl.y>.03){float t=(3.355-pl.y)/rl.y,zz=max(0.,abs(abs(pl.z+rl.z*t)-.653)-.060),w=.030+t*(.03+nw*1.1);if(t>.02)e+=vec3(1.,.985,.95)*min(uLed*6.,30.)*.060/sqrt(.0036+w*w)*exp(-zz*zz/(w*w))*smoothstep(.02,.25,dot(kl,vec3(.33)));}
reflectedLight.indirectDiffuse*=.10;reflectedLight.indirectSpecular=e*vColor.rgb*.92;}`;
// 乗務員室: 天井の明かり(uCab: 中にいるとき1、外から見るとき弱い)と、磨いたステンレス(扉、足元の板)のにぶい映り込み。鋼の部分は頂点の色で見分ける
K.cab={value:0};
const STEEL=`float cb_=uHd*step(16.41,vec4(vQ,1.).x);
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
if(cb_>.5){float br_=step(.225,vColor.r)*step(vColor.r,.285)*step(vColor.b,vColor.r-.012);vec3 q=vec4(vQ,1.).xyz,r0=normalize((cI*vec4(inverseTransformDirection(reflect(-geometry.viewDir,geometry.normal),viewMatrix),0.)).xyz);float g1=fract(sin(floor(q.y*1300.)*12.99)*43758.5),g2=fract(sin(floor(q.y*310.)*78.2)*43758.5),far=length(vViewPosition);
r0=normalize(r0+br_*vec3(0.,((g1-.5)*.10+(g2-.5)*.08)*clamp(1.6/far,0.,1.),0.));float bs_=mix(clamp(material.roughness*material.roughness*1.4,.02,.22)+nw*1.6,.22,br_);vec3 e=kl*mix(mix(.22,.06,br_),mix(.75,.62,br_),smoothstep(mix(-1.,-.55,br_),1.,r0.y));
if(br_<.5&&roughness<.2)e=kl*mix(.07,.85,smoothstep(-.1,.95,r0.y));
if(r0.x>.03){float t=max(17.55-q.x,.02)/r0.x,b=.05+t*bs_;vec3 h=q+r0*t;e=mix(e,vec3(.50,.56,.62)*uDay,.85*smoothstep(2.02-b,2.02+b,h.y)*smoothstep(3.0+b,3.0-b,h.y)*smoothstep(1.3+b,1.3-b,abs(h.z)));}
if(abs(r0.z)>.03){float t=max(sign(r0.z)*1.30-q.z,-9.)/r0.z;t=max((sign(r0.z)*1.30-q.z)/r0.z,.02);float b=.05+t*bs_;vec3 h=q+r0*t;e=mix(e,vec3(.50,.56,.62)*uDay,.8*smoothstep(1.97-b,1.97+b,h.y)*smoothstep(2.8+b,2.8-b,h.y)*smoothstep(16.77-b,16.77+b,h.x)*smoothstep(17.11+b,17.11-b,h.x));}
if(r0.y>.05){float t=max(3.33-q.y,.02)/r0.y,b=.06+t*(bs_+.02);vec3 h=q+r0*t;e+=vec3(1.,.985,.95)*uCab*uLed*.75*smoothstep(.33+b,.33-b,abs(h.z))*smoothstep(16.56-b,16.56+b,h.x)*smoothstep(17.16+b,17.16-b,h.x)*.36/(.36+b*b*4.);}
float ft_=smoothstep(17.2,17.26,q.x),dk=mix(1.,.72,smoothstep(1.32,1.22,q.y)*ft_)*mix(1.,.86,ft_);dk=mix(1.,dk,br_);e=mix(e,max(e,vec3(.115,.112,.100)*uCab*mix(.55,1.5,smoothstep(1.22,1.62,q.y))),br_*ft_);reflectedLight.indirectDiffuse=diffuseColor.rgb*kl*mix(.16,.13,br_)*dk;reflectedLight.indirectSpecular=e*mix(vColor.rgb*1.05,vec3(.47,.450,.395),br_)*dk*(1.+br_*(g1-.5)*.10*clamp(1.2/far,0.,1.));}
#endif
`;
// 行先表示器。前面はLED: 近くでは粒を1つずつ計算で描き、遠くでは平均の明るさに切り替える(絵は tex/led.png、1画素=1粒)。側面は幕(tex/film.webp)。元の絵の位置は atlas の (0..1888, 0..256) と (0,280)-(900,434)
K.sign={tLed:{value:null},tLedS:{value:null},tFilm:{value:null},uSig:{value:new T.Vector3(1.55,.42,.16)}};
const SIGN=`vec3 sgE;{vec2 at_=vUv*2048.;if(at_.y<260.){vec2 d=at_/8.;d.x=d.x<129.?d.x*.875:d.x;vec2 fw=fwidth(d),c=floor(d),q=d-c-.5;float aw=max(fw.x,fw.y),r=length(q),fr=smoothstep(.30,.62,aw);
vec3 on=texture2D(tLed,(c+.5)/vec2(256.,32.)).rgb,so=texture2D(tLedS,d/vec2(256.,32.)).rgb,ha=texture2D(tLedS,d/vec2(256.,32.),2.6).rgb;float dm=smoothstep(.40+aw*.6,.40-aw*.6,r);
sgE=(mix(on*dm*(.85+.55*smoothstep(.34,.0,r))*1.75,so,fr)+ha*.05)*uSig.x;diffuseColor.rgb=vec3(.046,.054,.070)*mix(mix(.35,1.25,dm),.82,fr);}
else{vec2 u_=(at_-vec2(0.,280.))/vec2(900.,154.);vec3 t=texture2D(tFilm,u_).rgb*step(0.,u_.x)*step(u_.x,1.)*step(0.,u_.y)*step(u_.y,1.)+.004;diffuseColor.rgb=t*uSig.y;sgE=t*uSig.z;}}`;
// 電車の影は、カメラの近くの点(uRef)を基準に計算する。三崎口から数十 km 離れると、大きな数どうしの引き算で数 mm ずれて、日なたに黒い点々が出るため
const SHV=C.shadowmap_vertex.replace('directionalShadowMatrix[ i ] * shadowWorldPosition','uSR[ i ]*vec4(mat3(modelMatrix)*transformed+(modelMatrix[3].xyz-uRef)+shadowWorldNormal*directionalLightShadows[ i ].shadowNormalBias+uSh[ i ],1.)');
K.ref={value:V3()};K.sr={value:[0,1].map(i=>{const m=new T.Matrix4;return{toArray:(r,o)=>{const L=K.sun&&K.sun[i],v=K.ref.value;m.makeTranslation(v.x,v.y,v.z);if(L)m.premultiply(L.shadow.matrix);return m.toArray(r,o);}};})};K.USH='uniform vec3 uSh[2],uRef;uniform mat4 uSR[2],cM,cI;varying vec3 vQ;';K.VQ='vQ=mat3(cI)*(mat3(modelMatrix)*transformed+(modelMatrix[3].xyz-cM[3].xyz));';      // vQ は電車の座標。遠くの駅でも数 mm もずれないように、場所の引き算を先にする
if(!SHV.includes('uSR['))console.warn('影の式が違います');
const MOV=`uniform vec4 uMv;uniform vec3 uLS[24];vec3 kqL(float s){float f=clamp(s/8.,0.,22.99);int i=int(f);return mix(uLS[i],uLS[i+1],fract(f));}
varying vec3 vNW;
float kqM(){if(uMv.w<=0.)return 1.;vec3 q=vec4(vQ,1.).xyz;if(abs(q.z)<1.385&&q.y>1.1&&q.y<3.35&&q.x>.2&&q.x<17.6&&(cI*vec4(normalize(vNW),0.)).z*sign(q.z)<.35)return 1.;float s=uMv.x+uMv.y*q.x;vec3 r=kqL(s+uMv.z)/max(kqL(s),vec3(.02));return clamp(mix(mix(r.x,r.y,smoothstep(-.3,.3,q.z*uMv.y)),r.z,smoothstep(3.2,3.6,q.y)),.08,12.)*uMv.w;}\n`;K.SHV=SHV;K.WAVE=WAVE;K.BOX=BOX;K.MOV=MOV;
// 窓に付いた雨つぶ。つぶは小さなレンズなので、上下が逆さの景色(下に明るい空、上に暗い地面)が映る。ワイパーがふいた所は、ふいてからの時間だけつぶが付く。大きさ、数、流れ方は推定
// KW1/KW2: ワイパー1本ごとの [軸の横 z, 軸の高さ y, 止まっているときのゴムの向き, 軸からゴムの線までのずれ]、[内側の半径, 外側の半径, 動く角度]。新1000形は写真N1の止まっている位置から、2100形は推定(写真では見えない)
const DROP=`uniform vec4 uWp;uniform float uT,uOut;const vec4 KW1[4]=vec4[4](vec4(-.12,1.955,3.1416,-.02),vec4(1.17,1.955,3.1416,-.02),vec4(-.262,2.018,3.1416,-.178),vec4(.898,2.006,2.0967,.031));const vec3 KW2[4]=vec3[4](vec3(.34,1.12,1.68),vec3(.12,.63,1.50),vec3(.40,.95,1.62),vec3(.15,.61,1.10));
vec3 kqd(vec2 p,float z,float den,float age,float sd){vec2 g=p/z,c=floor(g);vec4 h=fract(sin(vec4(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9)),dot(c,vec2(83.7,157.3)))+sd)*43758.5453);vec2 d=(g-c-.5-(h.xy-.5)*.5);float r=(.13+.24*h.z*h.z+.05)*smoothstep(0.,.25,age-h.w*3.6)*step(fract(h.w*9.7+h.x*3.),den);d.x*=1.+.25*(h.y-.5);r*=1.+.18*sin(atan(d.y,d.x)*2.+h.x*6.);d/=max(r,1e-3);float l=length(d);return vec3(d,r>.02?1.-smoothstep(1.-min(.5,fwidth(g.x)/r*1.2),1.,l):0.);}
vec4 kqRain(vec3 q,float front){vec2 p=front>.5?vec2(q.z,q.y):vec2(q.x,q.y);float age=30.,wip=0.;
if(front>.5&&uWp.x>.5&&uWp.z>1.5){for(int i=0;i<2;i++){/* 1500形: 立ったまま動くゴム。[軸 z, 軸 y, 腕の長さ, 止まっている向き]、[動く角度, ゴムの横のずれ, ゴムの下, 上(腕の先から)] */vec4 a=i==0?vec4(.894,1.945,.6853,.5395):vec4(-.845,1.897,.5218,-.5641),e=i==0?vec4(1.10,-.03,-.21,.235):vec4(-1.157,-.027,-.182,.194);float sn=(p.x-a.x-e.y)/a.z;if(abs(sn)<.98){float f=asin(sn),u=(a.w-f)/e.x,h=p.y-a.y-a.z*cos(f);if(u>0.&&u<1.&&h>e.z&&h<e.w){float k=acos(clamp(1.-2.*u,-1.,1.))/6.2832;age=min(fract(uWp.y-k),fract(uWp.y+k))*KWT;wip=1.;}}}}
else if(front>.5&&uWp.x>.5){int b=int(uWp.z)*2;for(int i=0;i<2;i++){vec4 a=KW1[b+i];vec3 e=KW2[b+i];vec2 v=p-a.xy;float r=length(v),f=atan(v.y,v.x),f0=a.z+asin(clamp(a.w/max(r,abs(a.w)+.001),-1.,1.)),u=(f0-f)/e.z,in_=step(e.x,r)*step(r,e.y)*step(0.,u)*step(u,1.);if(in_>.5){float k=acos(clamp(1.-2.*u,-1.,1.))/6.2832;age=min(fract(uWp.y-k),fract(uWp.y+k))*KWT;wip=1.;}}}
float sl=front>.5?0.:clamp(uWp.w/16.,-1.2,1.2);vec2 s=p;vec3 a=kqd(s,.0135,front>.5?.62:.36,age,0.),b=kqd(s+.31,.030,wip>.5?.18:front>.5?.55:.26,age-1.2,3.1);vec4 o=vec4(a.xy,a.z,1.);if(b.z>.01)o=vec4(b.xy,b.z,1.);
if(wip<.5){float w=front>.5?.085:.115,vx=(s.x-s.y*sl)/w,c=floor(vx);vec2 h=fract(sin(vec2(c*127.1+1.7,c*311.7+4.1))*43758.5453);float t=uT*(.05+.10*h.x)*(1.+abs(uWp.w)*.05)+h.y*7.,y=fract(s.y/1.05+t),x=(fract(vx)-.5-(h.x-.5)*.5-.10*sin(s.y*23.+h.y*6.)*.5)*w,hd=.0062;vec2 d=vec2(x,(y-.06)*1.05*.62)/hd;float l=length(d);if(step(.35,h.y)>.5){if(l<1.)o=vec4(d,1.,1.);else if(y>.06){float tr=(1.-smoothstep(.0022,.0040,abs(x)))*smoothstep(1.,.12,y)*.55;if(tr>o.z)o=vec4(x/.004,0.,tr,1.);}}}
return o;}
void kqWin(vec3 q,float front,float ds,float wt,inout vec3 c,inout float a){if(ds>9.)return;vec4 d=kqRain(q,front);float m=d.z*wt*smoothstep(9.,5.,ds)*smoothstep(.32,.6,uDay);if(m<=.004)return;float k=smoothstep(-.75,.55,-d.y),l2=dot(d.xy,d.xy);vec3 w=mix(vec3(.055,.060,.058),vec3(.80,.82,.85),k)*(1.-.45*l2*l2);w+=.35*exp(-dot(d.xy-vec2(-.35,.45),d.xy-vec2(-.35,.45))*22.);w*=uOut*.9;m*=mix(.70,.86,front);c=c*(1.-m)+w*m;a=a*(1.-m)+m;}
`.replace(/KWT/g,(K.wipeT||1.4).toFixed(2));
// 扉などの室内側の面: 客室の壁と同じ色合い(PANEL と同じ値)とつや。金属の板は、客室の床と壁が映る(写真集の「客用ドア」で、扉と壁が同じ色)
const INNER=`{vec3 qi=vec4(vQ,1.).xyz;if(abs(qi.z)<1.385&&qi.y>1.1&&qi.y<3.35&&qi.x>.2&&qi.x<16.4&&(cI*vec4(normalize(vNW),0.)).z*sign(qi.z)<.35){float li=smoothstep(.50,.66,min(material.diffuseColor.r,min(material.diffuseColor.g,material.diffuseColor.b)));reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.965,.985,.84),li);${GLOSS}}}`;K.DROP=DROP;
K.trainMat=(o,inside,car)=>{const n=o.name,gl=/glass/.test(n),m=new T.MeshStandardMaterial({name:n,color:o.color,map:o.map,roughness:o.roughness,metalness:o.metalness,normalMap:o.normalMap,aoMap:o.aoMap,aoMapIntensity:1,emissive:o.emissive,emissiveMap:o.emissiveMap,emissiveIntensity:o.emissiveIntensity,alphaTest:o.alphaTest,transparent:o.transparent,opacity:o.opacity,vertexColors:o.vertexColors,side:o.side});
  if(m.map)m.map.anisotropy=8;const pnt=!inside&&/film|body_side/.test(n);if(pnt)m.roughness=.045;if(/_drop$/.test(n))m.side=T.BackSide;if(gl){m.color.set(0x05080a);m.roughness=.02;m.metalness=0;m.transparent=true;m.opacity=1;m.depthWrite=false;}if(/tail_on/.test(n)){m.emissive.setRGB(1,.012,.006);m.emissiveIntensity=1.6;}if(/head_light/.test(n))m.emissiveIntensity=14;if(/led_white/.test(n))m.emissiveIntensity=1.6;if(/lamp_amber/.test(n)){m.color.setRGB(.55,.16,.01);m.emissive.setRGB(1,.40,.012);m.emissiveIntensity=.42;}if(inside&&/fabric/.test(n))m.color.setRGB(.62,.63,.78);if(inside&&/weave/.test(n))m.color.setRGB(1.0,1.04,1.10);if(inside&&/floor/.test(n)){m.color.setRGB(.75,.81,.75);m.roughness=.33;}if(inside&&/metal/.test(n)&&!gl)m.metalness*=.5;if(inside&&/ads/.test(n))m.roughness=.3;if(inside&&/screen/.test(n)){m.color.setRGB(.30,.31,.34);m.emissive.setRGB(.92,.95,1.05);m.emissiveIntensity=.34;}
  const side=/glass_side/.test(n),fl=inside&&/floor/.test(n),fb=inside&&/fabric/.test(n),pl=inside&&/plain$/.test(n)&&!o.map,sg=!inside&&/sign_/.test(n),scr=!!K.infoFx&&inside&&/screen|print|dial/.test(n)&&!!o.map;if(sg){m.roughness=.42;m.metalness=0;}m.onBeforeCompile=s=>{Object.assign(s.uniforms,car.u,sg?K.sign:{},{inCar:K.inCar,uInn:K.inn,uCab:K.cab,uT:K.time,uOut:K.out,tWear:K.wear||{value:null},tAd:K.adT||{value:null}});s.vertexShader=s.vertexShader.replace('#include <common>','attribute vec4 aL;varying vec4 vL;\nvarying vec3 vW;\n#include <common>').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'+K.VQ+'vL=aL;');
    s.vertexShader=s.vertexShader.replace('#include <common>',K.USH+'\n#include <common>').replace('#include <shadowmap_vertex>',SHV);if(pl)s.vertexShader=K.SWS(s.vertexShader,'t');else if(!inside)s.vertexShader=K.SWB(s.vertexShader);if(!inside&&!gl)s.vertexShader=s.vertexShader.replace('#include <common>','varying vec3 vNW;\n#include <common>').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvNW=mat3(modelMatrix)*objectNormal;');let f=s.fragmentShader.replace('#include <common>','varying vec4 vL;\nuniform float inCar,gFar,uDay,uLed,uInn,uCab,uHd;\n'+BOX+(gl&&!inside?'uniform vec4 uMv;\n'+(K.weather&&/glass_(side|front)/.test(n)?DROP:''):inside||gl?'':MOV));
    if(gl)f=f.replace('#include <output_fragment>',`{vec3 sp=reflectedLight.directSpecular+reflectedLight.indirectSpecular${inside?'':'*(uMv.w>0.?mix(.10,1.,uMv.w):1.)'};float a=${side?'mix(mix(.86,.10,inCar),.985,gFar)':(/lamp/.test(n)?'.10':inside?'mix(.62,.08,inCar)':'mix(mix(.62,mix(.08,.62,gFar),inCar),.10,smoothstep(2.97,3.03,vec4(vQ,1.).y))'/* 行先表示と前照灯の前は、濃くしない */)};vec3 c=${side?'vec3(.012,.014,.015)':'vec3(.01,.012,.012)'}*a+sp;${!inside&&K.weather&&/glass_(side|front)/.test(n)?`if(KQW.y>0.){float a1=max(a,max(sp.r,max(sp.g,sp.b)));kqWin(vec4(vQ,1.).xyz,${/front/.test(n)?'1.':'0.'},length(vViewPosition),KQW.y,c,a1);a=a1;sp=vec3(0.);}`:''}float al=clamp(max(a,max(sp.r,max(sp.g,sp.b))),.001,1.);gl_FragColor=vec4(c/al,al);}`);
    else if(inside)f=(fb?f.replace('#include <map_fragment>',SEAM):fl?f.replace('#include <common>','uniform sampler2D tWear;\n#include <common>').replace('#include <map_fragment>',FLOOR):pl?f.replace('#include <common>','uniform sampler2D tWear,tAd;\n#include <common>').replace('#include <color_fragment>',PANEL):f).replace('#include <aomap_fragment>','{\n#ifdef TONE_MAPPING\nkqO=uInn;\n#endif\nvec3 dl=vL.rgb*vL.rgb*2.;dl=kqD(mix(vec3(dot(dl,vec3(.3,.6,.1))),dl,.45));float kb=1.;'+(fl||fb?'':BARS)+'vec3 kl=dl*uDay+vL.a*vL.a*.5*kb*mix(1.,uCab,step(.5,uHd)*step(16.41,vec4(vQ,1.).x))*vec3(1.,.985,.95)*uLed;float cf=step(.5,uHd)*step(16.41,vec4(vQ,1.).x);kl+=vec3(.034,.034,.031)*smoothstep(.1,.35,uCab)*cf;'+(/metal/.test(n)?'kl=max(kl,vec3(mix(.24,.05,cf)));':'')+(fl||fb?'':RACK(/metal/.test(n)))+'reflectedLight.indirectDiffuse=material.diffuseColor*kl;'+(pl?GLOSS.replace('/*CEIL*/',CEIL):GLOSS)+(o.map&&!fl&&!fb?RACKN:'')+(/metal/.test(n)?CHROME+STEEL:'')+'}');
    else f=(pnt?f.replace('#include <normal_fragment_maps>',WAVE):f).replace('#include <aomap_fragment>','{vec3 kl=vL.rgb*vL.rgb*2.9*kqM();float q=dot(kl,vec3(.3,.6,.1));kl=kqC(kl,normalize(vNW).y);reflectedLight.indirectDiffuse=material.diffuseColor*kl;reflectedLight.indirectSpecular*=mix(clamp(q/.10,.22,1.),1.,smoothstep(1.5,1.9,vW.y)*.6)*(uMv.w>0.?mix(.10,1.,uMv.w):1.);'+(sg?'':INNER)+'}');
    if(sg)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec2 q=uv*2048.;if(q.y>260.){vec2 e=vec2(step(890.,q.x)-step(q.x,10.),step(425.,q.y)-step(q.y,290.));transformed+=vec3(e.x*sign(normal.z)*.016/length(modelMatrix[0].xyz),-e.y*.012/length(modelMatrix[1].xyz),0.);vUv+=e*vec2(19.6,16.5)/2048.;}}');
    if(sg)f=f.replace('#include <common>','uniform sampler2D tLed,tLedS,tFilm;uniform vec3 uSig;\n#include <common>').replace('#include <map_fragment>',SIGN).replace('#include <emissivemap_fragment>','totalEmissiveRadiance=sgE;');
    if(/_drop$/.test(n)){for(const q of['lights_fragment_begin','lights_fragment_maps','lights_fragment_end','aomap_fragment'])f=f.replace('#include <'+q+'>','');f=f.replace(/\{vec3 sp=[\s\S]*?gl_FragColor=vec4\(c\/al,al\);\}/,`{vec3 c=vec3(0.);float a=0.;kqWin(vec4(vQ,1.).xyz,${/front/.test(n)?'1.':'0.'},length(vViewPosition),KQW.y,c,a);if(a<.004)discard;gl_FragColor=vec4(c/a,a);}`);}      // 中から見る窓の雨つぶ(weather.js が使う)。光の計算を省いて軽くする
    s.fragmentShader=f;if(scr)K.infoFx(s,'t',car);};m.customProgramCacheKey=()=>'tr'+(/_drop$/.test(n)?'d':'')+inside+gl+side+fl+pnt+fb+pl+sg+scr+/metal/.test(n)+/glass_front/.test(n)+/glass_lamp/.test(n);return m;};
K.LS={value:Array.from({length:24},()=>V3(1,1,1))};      // 1番線の外側の明るさ。S 0〜184 m を8 m ごと(x 左右の一方、y もう一方、z 屋根)
// 揺れ(sway.js)。c.po があれば、見た目の車体だけを傾ける。c.M は線路の上の位置のまま(床の高さや乗客の位置に使う)
K.pose=c=>{const V=c.u.cM.value;if(c.po)V.multiplyMatrices(c.M,c.po);else V.copy(c.M);c.u.cI.value.copy(V).invert();c.g.matrix.copy(V);if(c.ao){if(c.po)c.ao.matrix.copy(c.u.uPi.value);else c.ao.matrix.identity();}/* 電車の下の暗がりは地面に残す */};
const SWQ='{vec3 kq=mat3(cI)*(mat3(modelMatrix)*transformed+(modelMatrix[3].xyz-cM[3].xyz)),kd=vec3(0.);',SWE='if(dot(kd,kd)>0.){mat3 kA=mat3(cI)*mat3(modelMatrix);transformed+=transpose(kA)*kd/dot(kA[0],kA[0]);}}\n#include <project_vertex>';
// 台車(高さ .95 m より下、台車の中心の前後1.7 m)は、車体が傾いてもレールの上に残す
K.SWB=s=>s.replace('#include <common>','uniform mat4 uPi;uniform vec2 uBo;\n#include <common>').replace('#include <project_vertex>',SWQ+'if(kq.y<.95&&min(abs(kq.x-uBo.x),abs(kq.x-uBo.y))<1.7)kd=(uPi*vec4(kq,1.)).xyz-kq;'+SWE);
// つり革: 棒(高さ zb)より下の点を、棒を支点に振る。uSt = 振り子2種類の (前後, 左右) の角度。場所で2つを混ぜて、そろいすぎないようにする。場所の箱は walk/test/strapchk.py で確かめる
K.SWS=(s,k)=>s.replace('#include <common>','uniform vec4 uSt;'+(k==='t'?'uniform float uHd;':'uniform float uSx;')+'\n#include <common>').replace('#include <project_vertex>',SWQ+'if(dot(uSt,uSt)>0.){float z=abs(kq.z),zb='+(k==='t'?'kq.x<1.6||kq.x>16.2?3.247:3.205;bool on=kq.y>2.86&&(z>.524&&z<.568&&kq.x>1.9&&kq.x<15.95||z>.215&&z<.35&&kq.x>.8&&kq.x<(uHd>.5?16.2:17.));':'3.165;bool on=kq.y>2.70&&(z>.549&&z<.589&&kq.x>.38&&kq.x<uSx||z<.342&&kq.y>2.862&&kq.x>.9&&kq.x<uSx);')+'float l=zb-kq.y;if(on&&l>.003){vec2 a=mix(uSt.xy,uSt.zw,.5+.5*sin(kq.x*4.1+kq.z*3.));kd=vec3(l*a.x,.5*l*dot(a,a),l*a.y);}}'+SWE);
K.car=(M,roof,k)=>({M,u:{uPi:{value:new T.Matrix4()},uBo:{value:new T.Vector2(-99,-99)},uSt:{value:new T.Vector4()},uRef:K.ref,uSR:K.sr,uSh:{value:[V3(),V3()]},uMv:{value:new T.Vector4()},uLS:K.LS,cM:{value:M.clone()},cI:{value:M.clone().invert()},bP:{value:V3(8.9,2.3,0)},bA:{value:V3(roof?-51+18*(k-1):-160,.35,-9.5)},bB:{value:V3(roof?31+18*(k-1):160,roof?6.6:60,9.5)},pS:{value:k===8?-1:1},gFar:{value:0},uDay:{value:1},uLed:{value:3.1},uHd:{value:k===1||k===8?1:0},uWp:{value:new T.Vector4()}}});
// 車両ごとに、まわりの景色を6方向に描いて映り込みに使う
K.probes=(R,sc,cars,hide,px)=>{const pm=new T.PMREMGenerator(R),rt=new T.WebGLCubeRenderTarget(px,{type:T.HalfFloatType,generateMipmaps:false,minFilter:T.LinearFilter}),cc=new T.CubeCamera(.2,900,rt);sc.add(cc);const vis=hide.map(o=>o.visible);const t0=new T.WebGLRenderTarget(8,8);R.setRenderTarget(t0);R.render(sc,cc.children[0]);R.setRenderTarget(null);t0.dispose();hide.forEach(o=>o.visible=false);      // 先に、車両があるときの影を作っておく
 
  for(const c of cars){cc.position.copy(c.u.bP.value).applyMatrix4(c.M);cc.updateMatrixWorld();cc.update(R,sc);const q=pm.fromCubemap(rt.texture);if(c.rt)c.rt.dispose();c.rt=q;c.env=q.texture;}
  hide.forEach((o,i)=>o.visible=vis[i]);sc.remove(cc);rt.dispose();pm.dispose();};
}
