// Moving water for the Habsan site. Load after water-assets.js.
{
const root=document.documentElement,A=window.HABSAN_SEA,still=matchMedia('(prefers-reduced-motion:reduce)');
const el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};

/* ---------- wave edges ---------- */
const wave=(waves,amp,mid,fill,op)=>{ // one wave path that repeats exactly at its halfway point
  const W=2400,step=W/waves/2;let d=`M0 ${mid}`;
  for(let i=0;i<waves*2;i++){const x=i*step,s=i%2?1:-1;d+=`C${x+step*.36} ${mid+s*amp} ${x+step*.64} ${mid+s*amp} ${x+step} ${mid}`}
  return `<svg viewBox="0 0 ${W} 100" preserveAspectRatio="none"><path d="${d}V100H0Z" fill="${fill}" fill-opacity="${op}"/></svg>`};
const swell=(a,b,c)=>{const s=el('div','swell',wave(4,30,38,a[0],a[1])+wave(6,26,54,b[0],b[1])+wave(8,20,74,c[0],c[1]));s.setAttribute('aria-hidden','true');return s};
document.querySelectorAll('.ph').forEach(p=>p.append(swell(['#7fb4c9',.35],['#cfe3ea',.5],['#fff',1])));
const foot=document.querySelector('footer');
if(foot){
  const box=(x,y,c)=>`<rect x="${x}" y="${y}" width="21" height="11" fill="${c}"/>`,C=['#c99a35','#d8e0e8','#b5523f','#3f77a3'];let boxes='';
  [[0,3],[1,4],[2,4],[3,3],[4,4],[5,3],[6,2]].forEach(([c,h])=>{for(let r=0;r<h;r++)boxes+=box(58+c*22,48-r*12,C[(c*3+r*5+(c>>1))%4])});
  const sea=el('div','sea'),boat=el('div','boat',`<svg viewBox="0 0 240 96"><path d="M22 60V20h26v40z" fill="#eef2f6"/><path d="M19 20h32v6H19zM29 8h9v12h-9z" fill="#c99a35"/><path d="M25 31h20v5H25z" fill="#0c2444"/>${boxes}<path d="M8 60h206l20-8-20 38H20z" fill="#2c5f8d"/><path d="M15 78h206l-7 12H20z" fill="#a8483a"/></svg>`);
  const s=swell(['#2f6f94',.75],['#1c4a72',.9],['#081a33',1]);
  sea.setAttribute('aria-hidden','true');sea.append(boat,s);foot.before(sea);
}

/* ---------- shader water ---------- */
const NOISE=`precision highp float;uniform vec2 R;uniform float T;uniform vec4 V;varying vec2 q;
float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
`;
// Banner: the water in the photograph is rebuilt as real swells that reflect the sky and ship.
const SEA=NOISE+`uniform sampler2D P,M;const float H=.617;
vec3 ph(vec2 p){p=abs(p);p.y=p.y>1.?2.-p.y:p.y;return texture2D(P,p).rgb;} // the sky is mirrored past the photo's edge, so there is more open sea
float wv(vec2 p,float far){float t=T,h=0.;
 h+=.50*sin(p.y*1.10+p.x*.35+t*1.15+1.3*ns(p*.35));
 h+=.30*sin(p.y*1.90-p.x*.80+t*1.55+1.6*ns(p*.6+4.));
 h+=(.55*ns(p*1.7+vec2(t*.35,t*.8))+.30*ns(p*3.7+vec2(-t*.7,t*1.1)))*(1.-.6*far);
 h+=.13*ns(p*8.5+vec2(t*.9,t*1.7))*(1.-far);return h;}
void main(){vec2 u=V.xy+q*V.zw;
 float a=.0035*sin(T*.42);u-=vec2(.5,H);u=vec2(u.x-a*u.y*.6,u.y+a*u.x)+vec2(.5,H);u.y+=.0032*sin(T*.63);
 vec3 m=texture2D(M,vec2(abs(u.x),clamp(u.y,.004,.995))).rgb,c=ph(u);
 if(m.g>.01){ // clouds slide slowly, two blended phases so the loop never shows
  float k=T*.035,f1=fract(k),f2=fract(k+.5);vec2 d=vec2(.05,.006)*smoothstep(.0,.5,m.g);
  vec3 s=mix(ph(u-d*(f1-.5)),ph(u-d*(f2-.5)),abs(f1*2.-1.));c=mix(c,s,m.g);}
 if(m.r>.01){
  float d=max(u.y-H,.0005)/(1.-H),z=1./(d+.075),far=smoothstep(2.5,11.,z);
  vec2 w=vec2((u.x-.32)*z*3.3,z*3.1);float e=.05+.012*z;
  float h=wv(w,far),hx=wv(w+vec2(e,0),far),hy=wv(w+vec2(0,e),far);
  vec2 n=vec2(h-hx,h-hy)/e;n*=mix(1.,.45,far);
  vec2 r=vec2(u.x+n.x*.035,H-(u.y-H)*.75+n.y*.07);r.y=clamp(r.y,.02,H-.03);
  vec3 sky=ph(r),own=ph(u+n*vec2(.006,.010)*smoothstep(0.,.12,d));
  float tilt=clamp(.5+n.y*.42,0.,1.);
  vec3 deep=mix(vec3(.035,.150,.235),vec3(.10,.30,.38),clamp(h*.55,0.,1.));
  vec3 col=mix(deep,sky*vec3(.86,.90,.95),mix(.20+.62*tilt,.74,far));
  col=mix(col,own,.20+.35*far);
  float sun=exp(-pow((u.x-.12)*3.4,2.));
  float gl=pow(clamp(n.y*.55+.34+n.x*.12,0.,1.),5.);col+=vec3(1.,.80,.50)*gl*(.35+1.1*sun)*(1.-.5*far);
  float cr=smoothstep(1.02,1.42,h+.25*ns(w*6.+T))*(1.-far);col=mix(col,vec3(.93,.95,.94),cr*.5);
  float fo=m.b*smoothstep(.30,.75,ns(w*vec2(5.,7.)+vec2(T*1.6,-T*.9))*.6+ns(w*13.+T*2.)*.4+.10*sin(T*1.7));
  col=mix(col,vec3(.96,.94,.90),clamp(fo*1.5,0.,.9));
  c=mix(c,col,smoothstep(0.,1.,m.r));}
 gl_FragColor=vec4(c,1.);}`;
// Port from above: moving light on the harbour, drawn only where the photo shows water.
const PORT=NOISE+`uniform sampler2D M;
void main(){vec2 u=V.xy+q*V.zw;float m=texture2D(M,u).r;if(m<.02){gl_FragColor=vec4(0);return;}
 vec2 p=u*vec2(62.,58.);float t=T*.55;
 vec2 o=vec2(ns(p*.7+t*.6),ns(p*.7-t*.5+9.))*2.2;
 float a=1.-abs(2.*ns(p+o+vec2(t,.4*t))-1.),b=1.-abs(2.*ns(p*1.9-o+vec2(-t*.9,t))-1.);
 float l=pow(a,4.)*.15+pow(b,5.)*.12,s=.5+.5*sin(p.x*.22+p.y*.5-T*1.1+3.*ns(p*.16));
 vec3 c=vec3(.50,.84,.88)*l*(.35+s)+vec3(.03,.20,.26)*s*.7;c*=m;
 gl_FragColor=vec4(c,min(.85,max(c.g,c.b)*.8));}`;
const load=s=>new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=n;i.src=s});
const paints=[];
async function water(host,frag,pics,view,cap){
  const cv=el('canvas','');cv.setAttribute('aria-hidden','true');
  const g=cv.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power'});if(!g)return; // photo stays as it was
  const imgs=await Promise.all(pics.map(p=>load(p[1])));
  const pr=g.createProgram();
  for(const [t,s] of [[g.VERTEX_SHADER,'attribute vec2 a;varying vec2 q;void main(){q=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0,1);}'],[g.FRAGMENT_SHADER,frag]]){
    const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)){console.warn(g.getShaderInfoLog(o));return}g.attachShader(pr,o)}
  g.linkProgram(pr);g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(pr,0,'a');g.vertexAttribPointer(g.getAttribLocation(pr,'a'),2,g.FLOAT,false,0,0);
  imgs.forEach((im,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);
    for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);
    g.uniform1i(g.getUniformLocation(pr,pics[i][0]),i)});
  const U=n=>g.getUniformLocation(pr,n),uT=U('T'),uV=U('V');
  const o={t:8,seen:false,lost:false,
    size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const s=Math.min(1,cap/w)*(w<700?1.5:1);cv.width=Math.round(w*s);cv.height=Math.round(h*s);g.viewport(0,0,cv.width,cv.height);
      const [fx,fy,zoom]=view(w,h)/* left edge, bottom edge, zoom, in photo units */,k=Math.max(w/1440,h/900)*zoom,vw=w/k/1440,vh=h/k/900;g.uniform4f(uV,fx,fy-vh,vw,vh);o.draw()},
    draw(){if(!o.lost&&cv.width){g.uniform1f(uT,o.t);g.drawArrays(g.TRIANGLES,0,3)}}};
  cv.addEventListener('webglcontextlost',()=>{o.lost=true;cv.remove()});
  host.prepend(cv);new ResizeObserver(o.size).observe(host);o.size();cv.classList.add('on');
  new IntersectionObserver(e=>{o.seen=e[e.length-1].isIntersecting;kick()}).observe(host);paints.push(o);
}
let calm=false,raf=0,last=0;
const tick=now=>{raf=0;if(calm||still.matches||document.hidden)return;const on=paints.filter(p=>p.seen&&!p.lost);if(!on.length)return;
  if(now-last>=30){const dt=Math.min(.05,(now-last)/1000);last=now;for(const p of on){p.t+=dt;p.draw()}}raf=requestAnimationFrame(tick)}; // about 30 frames a second, only while on screen
function kick(){if(!raf)raf=requestAnimationFrame(tick)}
document.addEventListener('visibilitychange',kick);still.addEventListener('change',kick);

const hero=document.querySelector('.hero'),band=document.querySelector('.band');
if(hero){
  const b=el('button','still','<svg class="pa" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg><svg class="pl" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z"/></svg>');
  b.type='button';b.setAttribute('aria-label','Pause moving water');
  b.onclick=()=>{calm=!calm;root.classList.toggle('calm',calm);b.setAttribute('aria-label',calm?'Play moving water':'Pause moving water');kick()};hero.append(b);
  if(A)water(hero,SEA,[['P',A.photo],['M',A.mask]],w=>w<700?[.12,1.12,1]:[-.27,1.13,1],1100).catch(()=>{});
}
if(band&&A)water(band,PORT,[['M',A.port]],(w,h)=>[Math.max(0,(1-w/1440/Math.max(w/1440,h/900))*(w<700?.3:.5)),1,1],900).catch(()=>{});
}
