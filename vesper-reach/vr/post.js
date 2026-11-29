'use strict';
/* ============ WebGL post-processing: bloom, light shafts, lens, rain on glass, grading ============ */
let texScene=null,quadBuf=null,texDirt=null,adI=0,AELAST=0;const AD=[],AE0=(Math.log2(.012)+14)/14;const PR={},FB={};
const RAYL={x:.5,y:.8,k:0};
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
/* Bright pass in linear light with a soft knee, so only genuine emitters bloom. */
const FS_BRIGHT='precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;'+
'void main(){vec3 c=(texture2D(t,v+px*vec2(-1.,-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px*vec2(1.,1.)).rgb)*.25;'+
'c=pow(c,vec3(2.2));float l=max(c.r,max(c.g,c.b));float kn=th*.5;float s=clamp(l-th+kn,0.,2.*kn);s=s*s/(4.*kn+1e-4);float w=max(s,l-th)/max(l,1e-4);gl_FragColor=vec4(c*w,1.);}';
const FS_BLUR='precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 d;'+
'void main(){vec3 c=texture2D(t,v).rgb*.227027;c+=(texture2D(t,v+d*1.3846).rgb+texture2D(t,v-d*1.3846).rgb)*.316216;c+=(texture2D(t,v+d*3.2308).rgb+texture2D(t,v-d*3.2308).rgb)*.07027;gl_FragColor=vec4(c,1.);}';
const FS_RAYS='precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 L;uniform float dens;'+
'void main(){vec2 dt=(v-L)*dens/40.;vec2 uv=v;float w=1.;vec3 a=vec3(0.);for(int i=0;i<40;i++){uv-=dt;a+=texture2D(t,uv).rgb*w;w*=.955;}gl_FragColor=vec4(a/14.,1.);}';
/* Final pass. Order: lens/rain refraction -> sharpen -> sRGB decode -> per-pixel dynamic lights with
   relief normals -> bloom + shafts -> exposure -> ACES filmic tonemap -> white balance/split tone/saturation
   -> sRGB encode -> scope mask, vignette, grain. The scene canvas is display-referred sRGB, so it is decoded
   before any light maths; nothing lifts the black point. */
/* Eye adaptation: log-average scene luminance over an 8x8 grid, blended over time in a 1x1 target.
   Stored as (log2 L + 14)/14 split across R (high byte) and G (low byte): 8-bit alone rounds slow adaptation away. */
const FS_ADAPT='precision highp float;varying vec2 v;uniform sampler2D t,prev;uniform float rate;'+
'void main(){float s=0.;for(int y=0;y<8;y++)for(int x=0;x<8;x++){vec3 c=texture2D(t,(vec2(float(x),float(y))+.5)/8.).rgb;c=pow(c,vec3(2.2));s+=log2(dot(c,vec3(.2126,.7152,.0722))+1e-4);}'+
's/=64.;float e=clamp((s+14.)/14.,0.,1.);vec4 pv=texture2D(prev,vec2(.5));float p=pv.r+pv.g/255.;float m=mix(p,e,rate)*255.;float hi=floor(m);gl_FragColor=vec4(hi/255.,m-hi,0.,1.);}';
const FS_FINAL=`precision highp float;varying vec2 v;
uniform sampler2D sc,b1,b2,ry,ad,dt;uniform vec2 res,scopeOff,px,mv;uniform float aeRef,aeK;
uniform float time,scope,scopeR,dread,hurt,flash,rain,breath,raystr,blink,sat,expo,sharp,bloomK,nl,fogK,mask;
uniform vec3 gain,shT,hiT,ambK;uniform vec4 win;uniform vec4 Lp[8];uniform vec4 Lc[8];uniform vec4 Bo[2];uniform vec4 Bw[2];uniform vec4 Bc[2];
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 toLin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 toSrgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 drops(vec2 uv,float t){
 vec2 a=vec2(res.x/res.y,1.);vec3 o=vec3(0.);
 vec2 g=uv*a*28.;vec2 id=floor(g);vec2 f=fract(g)-.5;
 float n=h1(id);vec2 p=vec2(h1(id+3.1),h1(id+7.7))-.5;float life=fract(t*.07+n);
 float sz=mix(.08,.24,h1(id+1.3))*step(.5,n)*ss(1.,.8,life);
 vec2 dv=f-p*.6;float m=ss(sz,sz*.45,length(dv));o.xy-=dv*m*.03;o.z+=m;
 vec2 g2=uv*a*vec2(7.,2.4);vec2 id2=floor(g2);vec2 f2=fract(g2)-.5;float n2=h1(id2+11.);
 float tt=t*(.22+n2*.3)+n2*6.28;float y=fract(-tt*.35+n2)-.5;float x=(n2-.5)*.6+sin(tt*3.+n2*10.)*.03;
 vec2 dv2=(f2-vec2(x,y))*vec2(1.,2.6);float m2=ss(.17,.07,length(dv2))*step(.35,n2);
 float tr=ss(.035,.0,abs(f2.x-x))*step(y,f2.y)*ss(.45,0.,f2.y-y)*step(.35,n2)*.5;
 o.xy-=dv2*m2*.055;o.x-=(f2.x-x)*tr*.04;o.z+=m2+tr*.3;return o;}
void main(){
 vec2 asp=vec2(res.x/res.y,1.);vec2 uv=v;
 vec2 c=vec2(.5)+scopeOff;vec2 d=(uv-c)*asp;float r=length(d);
 vec2 suv=uv;
 if(scope>0.){float k=r/scopeR;suv=mix(uv,c+(d*(1.+.14*k*k)*.94)/asp,scope);}
 vec3 dr=vec3(0.);float hip=1.-scope;
 if(rain>0.&&hip>0.){dr=drops(uv,time);suv+=dr.xy*rain*hip;}
 float fm=breath*hip*ss(.5,.0,length((uv-vec2(.5,.06))*vec2(1.,1.7)));
 float ca=scope*ss(.55,1.,r/scopeR)*.008+dread*.002+hurt*.004;
 vec2 cd=(suv-.5)*ca;
 vec3 col=texture2D(sc,suv).rgb;
 /* camera motion blur (half-shutter), only while the view is moving */
 if(dot(mv,mv)>1e-7){col=(col+texture2D(sc,suv+mv*.25).rgb+texture2D(sc,suv-mv*.25).rgb+texture2D(sc,suv+mv*.5).rgb+texture2D(sc,suv-mv*.5).rgb)*.2;}
 if(ca>.0004){col.r=texture2D(sc,suv+cd).r;col.b=texture2D(sc,suv-cd).b;}
 vec3 cl=texture2D(sc,suv-vec2(px.x,0.)).rgb,cr=texture2D(sc,suv+vec2(px.x,0.)).rgb,cdn=texture2D(sc,suv-vec2(0.,px.y)).rgb,cup=texture2D(sc,suv+vec2(0.,px.y)).rgb;
 col=clamp(col+(col-(cl+cr+cdn+cup)*.25)*sharp,0.,1.);
 if(fm>0.){vec3 s2=(texture2D(sc,suv+vec2(.007,0)).rgb+texture2D(sc,suv-vec2(.007,0)).rgb+texture2D(sc,suv+vec2(0,.012)).rgb+texture2D(sc,suv-vec2(0,.012)).rgb)*.25;col=mix(col,s2+vec3(.05,.055,.06),fm*.85);}
 vec3 lin=toLin(col);
 /* relief normal from local luminance slope; lights sit in front of the surface */
 vec3 W=vec3(.299,.587,.114);
 vec3 N=normalize(vec3((dot(cl,W)-dot(cr,W))*3.2,(dot(cdn,W)-dot(cup,W))*3.2,1.));
 vec3 acc=vec3(0.);
 for(int i=0;i<8;i++){if(float(i)>=nl)break;vec2 dl=(Lp[i].xy-suv)*asp;float rr=Lp[i].z;float q=length(dl)/rr;
  if(q<1.){float att=1.-q*q;att*=att/(1.+q*q*8.);vec3 L=normalize(vec3(dl/rr,Lc[i].w));acc+=Lc[i].rgb*Lp[i].w*att*(max(dot(N,L),0.)*.8+.2);}}
 acc+=ambK*(.55+.45*max(N.y,0.));
 /* lights fall on the world through the window; the cockpit frame only catches spill */
 float inWin=ss(win.x-.01,win.x+.01,uv.x)*ss(win.z+.01,win.z-.01,uv.x)*ss(win.w-.01,win.w+.01,uv.y)*ss(win.y+.01,win.y-.01,uv.y);
 float lm=mix(1.,.15+.85*inWin,mask);
 lin=lin*(1.+acc*lm*3.)+acc*lm*fogK*.01;
 /* volumetric beams: soft in-scattering along the lamp and searchlight cones, with drifting dust */
 for(int i=0;i<2;i++){if(Bw[i].z<=0.)continue;vec2 ab=(Bo[i].zw-Bo[i].xy)*asp,ap=(suv-Bo[i].xy)*asp;float al=dot(ap,ab)/max(dot(ab,ab),1e-5);
  if(al>0.){float w=mix(Bw[i].x,Bw[i].y,min(al,1.3));float qq=length(ap-ab*al)/w;float dust=.8+.2*sin(suv.x*90.+time*.6)*sin(suv.y*70.-time*.9);
   lin+=Bc[i].rgb*Bw[i].z*exp(-qq*qq*2.2)*ss(1.3,.75,al)*(1.-.4*al)*dust*(.35+.65*fogK*.25)*mix(1.,.2+.8*inWin,mask)*(1.-.75*scope);}}
 /* bloom scatters on the dirt and smears of the window glass */
 float dirt=clamp(texture2D(dt,uv).a*5.,0.,1.)*hip*mask;
 lin+=(texture2D(b1,suv).rgb*.55+texture2D(b2,suv).rgb*.8)*bloomK*(1.+dirt*3.5);
 lin+=texture2D(ry,suv).rgb*raystr;
 lin+=dr.z*rain*hip*.006;
 vec4 adv=texture2D(ad,vec2(.5));float La=exp2((adv.r+adv.g/255.)*14.-14.);float ae=clamp(pow(aeRef/La,.5),.62,1.3);
 lin*=expo*mix(1.,ae,aeK);
 vec3 t=aces(lin);
 float l=dot(t,vec3(.2126,.7152,.0722));
 t*=gain*mix(shT,hiT,ss(.0,.3,l));
 t=mix(vec3(l),t,sat*(1.-dread*.35));
 t=mix(t,t*vec3(1.25,.75,.75),hurt*.5);
 vec3 o=toSrgb(t);
 if(scope>0.){float m=ss(scopeR,scopeR-.01,r);float sh=ss(scopeR*.72,scopeR,r);o*=mix(1.,m*(1.-sh*.6),scope);o+=vec3(.012,.03,.028)*scope*m;}
 vec2 q2=(v-.5)*asp;float vig=ss(1.25,.3,length(q2)*(1.+dread*.45));o*=mix(.62,1.,vig);
 o+=(h1(v*res+fract(time*7.)*91.)-.5)*(.022+dread*.03)*(1.-l*.6);
 o+=flash*.035;o=mix(o,vec3(0.),blink);
 gl_FragColor=vec4(clamp(o,0.,1.),1.);}`;
function glSh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
function glProg(fs){const p=gl.createProgram();gl.attachShader(p,glSh(gl.VERTEX_SHADER,VS));gl.attachShader(p,glSh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};return{p,u:n=>u[n]!==undefined?u[n]:(u[n]=gl.getUniformLocation(p,n))}}
function glTex(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function glFB(w,h){w=Math.max(1,w|0);h=Math.max(1,h|0);const t=glTex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
function fallback2D(){const nc=document.createElement('canvas');nc.id='gl';GLC.replaceWith(nc);GLC=nc;gl=null;ctx2=GLC.getContext('2d');resize()}
function glInit(){
 try{gl=GLC.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})}catch(e){gl=null}
 if(!gl){ctx2=GLC.getContext('2d');return false}
 try{PR.bright=glProg(FS_BRIGHT);PR.blur=glProg(FS_BLUR);PR.rays=glProg(FS_RAYS);PR.fin=glProg(FS_FINAL);PR.ad=glProg(FS_ADAPT)}catch(e){console.error(e);fallback2D();return false}
 quadBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 texScene=glTex();glResize();
 texDirt=glTex();gl.bindTexture(gl.TEXTURE_2D,texDirt);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,GLASS)}catch(e){}
 AD[0]=glFB(1,1);AD[1]=glFB(1,1);for(const f of AD){gl.bindFramebuffer(gl.FRAMEBUFFER,f.f);gl.clearColor(Math.floor(AE0*255)/255,AE0*255-Math.floor(AE0*255),0,1);gl.clear(gl.COLOR_BUFFER_BIT)}
 GLC.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback2D()});
 return true;
}
function glResize(){if(!gl)return;for(const k in FB){gl.deleteTexture(FB[k].t);gl.deleteFramebuffer(FB[k].f);delete FB[k]}
 const w=GLC.width,h=GLC.height;FB.q1=glFB(w/4,h/4);FB.q2=glFB(w/4,h/4);FB.e1=glFB(w/8,h/8);FB.e2=glFB(w/8,h/8);FB.r=glFB(w/4,h/4)}
function glPass(P,t){gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.f:null);gl.viewport(0,0,t?t.w:GLC.width,t?t.h:GLC.height);gl.useProgram(P.p)}
function glBind(P,unit,t,name){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(P.u(name),unit)}
function glDraw(){gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function composite(P0){
 if(!gl){ctx2.setTransform(1,0,0,1,0,0);ctx2.drawImage(S,0,0);return}
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texScene);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,S);
 let P=PR.bright;glPass(P,FB.q1);glBind(P,0,texScene,'t');gl.uniform2f(P.u('px'),1/S.width,1/S.height);gl.uniform1f(P.u('th'),.42);glDraw();
 P=PR.blur;
 glPass(P,FB.q2);glBind(P,0,FB.q1.t,'t');gl.uniform2f(P.u('d'),1/FB.q1.w,0);glDraw();
 glPass(P,FB.q1);glBind(P,0,FB.q2.t,'t');gl.uniform2f(P.u('d'),0,1/FB.q1.h);glDraw();
 const wide=QL().bloom>1;
 if(wide){glPass(P,FB.e1);glBind(P,0,FB.q1.t,'t');gl.uniform2f(P.u('d'),1.5/FB.q1.w,0);glDraw();
 glPass(P,FB.e2);glBind(P,0,FB.e1.t,'t');gl.uniform2f(P.u('d'),0,1.5/FB.e1.h);glDraw();
 glPass(P,FB.e1);glBind(P,0,FB.e2.t,'t');gl.uniform2f(P.u('d'),2.5/FB.e2.w,0);glDraw();
 glPass(P,FB.e2);glBind(P,0,FB.e1.t,'t');gl.uniform2f(P.u('d'),0,2.5/FB.e1.h);glDraw();}
 else{gl.bindFramebuffer(gl.FRAMEBUFFER,FB.e2.f);gl.viewport(0,0,FB.e2.w,FB.e2.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)}
 /* eye adaptation step */
 {const src=AD[adI],dst=AD[1-adI];P=PR.ad;glPass(P,dst);glBind(P,0,texScene,'t');glBind(P,1,src.t,'prev');gl.uniform1f(P.u('rate'),P0.aeRate);glDraw();adI=1-adI;
  if(P0.aeRead){const px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);AELAST=Math.pow(2,(px[0]+px[1]/255)/255*14-14)}}
 P=PR.rays;glPass(P,FB.r);glBind(P,0,FB.q1.t,'t');gl.uniform2f(P.u('L'),RAYL.x,RAYL.y);gl.uniform1f(P.u('dens'),.6);glDraw();
 P=PR.fin;glPass(P,null);glBind(P,0,texScene,'sc');glBind(P,1,FB.q1.t,'b1');glBind(P,2,FB.e2.t,'b2');glBind(P,3,FB.r.t,'ry');glBind(P,4,AD[adI].t,'ad');glBind(P,5,texDirt,'dt');
 const u=(n,...a)=>{const l=P.u(n);if(a.length===1)gl.uniform1f(l,a[0]);else if(a.length===2)gl.uniform2f(l,a[0],a[1]);else gl.uniform3f(l,a[0],a[1],a[2])};
 u('res',GLC.width,GLC.height);u('px',1/S.width,1/S.height);u('time',T_);u('scope',P0.scope);u('scopeR',P0.scopeR);u('scopeOff',P0.offx,P0.offy);u('dread',G.dread);u('hurt',G.hurt);u('flash',G.flash);
 u('rain',P0.rain);u('breath',P0.breath);u('raystr',RAYL.k);u('blink',P0.blink);u('sat',P0.sat);u('expo',P0.expo);u('sharp',QL().sharp);u('bloomK',P0.bloomK);
 u('gain',P0.gain[0],P0.gain[1],P0.gain[2]);u('shT',P0.shT[0],P0.shT[1],P0.shT[2]);u('hiT',P0.hiT[0],P0.hiT[1],P0.hiT[2]);u('ambK',P0.ambK[0],P0.ambK[1],P0.ambK[2]);
 u('mv',P0.mv[0],P0.mv[1]);u('aeRef',P0.aeRef);u('aeK',P0.aeK);
 u('nl',P0.nl);u('fogK',P0.fogK);u('mask',P0.mask);gl.uniform4f(P.u('win'),P0.win[0],P0.win[1],P0.win[2],P0.win[3]);
 gl.uniform4fv(P.u('Lp'),P0.Lp);gl.uniform4fv(P.u('Lc'),P0.Lc);gl.uniform4fv(P.u('Bo'),P0.Bo);gl.uniform4fv(P.u('Bw'),P0.Bw);gl.uniform4fv(P.u('Bc'),P0.Bc);
 glDraw();
}
