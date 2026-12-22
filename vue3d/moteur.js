// Mammifères animés du moteur unique : charge vue3d/<animal>.txt (fait par moteur/outils/vue3d.py) et le met en pose.
// Même squelette et mêmes mouvements que la page 3D validée (vue3d/index.html), avec en plus ce qu'il faut pour un film :
// ombre portée, brume, givre, paupières, longueur du poil, taille des pattes et de la queue, vue en transparence.
function moteurAnimal(K){
const {THREE,V,clamp,ss,lerp,cvs}=K,rad=Math.PI/180,M4=THREE.Matrix4;
const YEUX={leopard:[.865,1.10,-.10,.116,.046,.066,.035],chat:[.735,1.105,-.08,.083,.028,.064,.043],mouflon:[.665,1.175,-.42,.062,.028,.070,.027],dahu:[.640,1.240,-.40,.052,.030,.056,.027],bouquetin:[.625,1.150,-.46,.050,.034,.059,.025],elephant:[.56,.80,0,.026,-.066,.1135,.0138],lapine:[.545,.850,-.20,.0565,.0452,.0904,.0486],lapereau:[.470,.830,-.16,.0730,.0584,.1168,.0628],'lapereau-nu':[.5,.335,-.12,.085,.052,.156,.0001],renard:[.655,1.050,-.10,.0842,.0304,.0562,.0263],girafe:[.525,1.585,-.66,.100,.020,.047,.0095],hippopotame:[.948,.682,0,-.0216,.2784,.1836,.021],ours:[.79,.870,0,.092,.040,.061,.0135]};
const PHASES=[.22,.72,0,.5],GALOP=[.50,.40,.08,0];
const SOMMET=`uniform mat4 os[36];uniform float poil,nez;uniform vec4 nezp;uniform vec4 gonfle;varying vec3 ca;varying float mt;
#ifdef MUE
uniform float mue[36];attribute vec3 avant,teinteA;
#endif
attribute vec4 vi,vw;attribute vec3 teinte,brin,lisse;varying vec3 c,r,m,nl;
void main(){vec3 q=(position+brin*(poil-1.))/12000.;c=teinte;ca=c;mt=1.;
#ifdef MUE
 mt=mue[int(vi.x)]*vw.x+mue[int(vi.y)]*vw.y+mue[int(vi.z)]*vw.z+mue[int(vi.w)]*vw.w;q=mix((avant+brin*(poil-1.))/12000.,q,mt);ca=teinteA;
#endif
 r=q;if(gonfle.w!=0.){vec3 dg=vec3(q.x-gonfle.x,q.y-gonfle.y,q.z);q+=dg*gonfle.w*exp(-dot(dg,dg)/gonfle.z);}if(nez>0.){vec3 dn=vec3(q.xy,abs(q.z))-nezp.xyz;dn.z*=sign(q.z);q+=dn*nez*exp(-dot(dn,dn)/nezp.w);}vec4 p=vec4(q,1.);
 vec4 w=modelMatrix*((os[int(vi.x)]*p)*vw.x+(os[int(vi.y)]*p)*vw.y+(os[int(vi.z)]*p)*vw.z+(os[int(vi.w)]*p)*vw.w);m=w.xyz;nl=mat3(modelMatrix)*(mat3(os[int(vi.x)])*lisse);gl_Position=projectionMatrix*viewMatrix*w;}`;
const COULEUR=`uniform float sueur,brule,taches,peauX,peauB,peauH,regions;uniform vec4 gonfle;uniform vec2 pousse;varying vec3 ca;varying float mt;
uniform vec3 lum,brume,oeil;uniform float dens,gris,rOeil,paup,incl;uniform vec2 givre;uniform vec3 patte;varying vec3 c,r,m,nl;
float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float bruit(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h(i),h(i+e.yxx),f.x),mix(h(i+e.xyx),h(i+e.yyx),f.x),f.y),mix(mix(h(i+e.xxy),h(i+e.yxy),f.x),mix(h(i+e.xyy),h(i+e.yyy),f.x),f.y),f.z);}
float yeux=0.;
vec3 pelage(){if(pousse.x>0.||pousse.y<1.){float q=.5+1.15*(.18*bruit(r*9.)+.82*bruit(r*115.)-.5);if(q<pousse.x||q>pousse.y)discard;}vec3 k=pow(c,vec3(2.2)),k0=pow(ca,vec3(2.2));float L=dot(k,vec3(.3,.6,.1));
 if(gonfle.w>.2){vec3 dg=vec3(r.xy-gonfle.xy,r.z);k=mix(k,vec3(.43,.205,.17)*(.50+.55*smoothstep(-.9,.9,normalize(nl).y)),.92*min(1.,gonfle.w*1.6)*smoothstep(gonfle.z*2.4,gonfle.z*.2,dot(dg,dg)));}
 // pousse.x négatif : peau encore rose sous le duvet qui sort
 if(pousse.x<0.)k=mix(k,vec3(.40,.20,.165)*(.45+.35*smoothstep(-.9,.9,normalize(nl+vec3(0.,.001,0.)).y)+.9*L),-pousse.x*.92);
 vec3 e=vec3(r.xy-oeil.xy,abs(r.z)-oeil.z);float d=length(e)/rOeil;yeux=1.-smoothstep(.9,1.15,d);
 if(taches<1.){float L0=dot(k0,vec3(.3,.6,.1));float me=.62+.75*bruit(vec3(r.x*34.,r.y*150.,r.z*150.));k0+=vec3(.016,.013,.011)*me*me*(1.-yeux);k0=mix(k0,vec3(.34,.35,.385)*(.16+4.2*sqrt(max(0.,L0)))*me*(.72+.5*smoothstep(.35,1.,r.y)),gris*(1.-yeux));
  float n=.55*bruit(r*9.)+.45*bruit(r*31.);k=mix(k0,k,mix(smoothstep(n-.10,n+.10,taches*1.25-.12),mt,yeux));L=dot(k,vec3(.3,.6,.1));}

 if(paup>0.&&d<1.22){vec2 u=vec2(e.x*cos(incl)-e.y*sin(incl),e.x*sin(incl)+e.y*cos(incl))/rOeil;float b=mix(1.2,-.28,paup)+.24*u.x*u.x,b2=mix(-1.5,-.34,paup)+.24*u.x*u.x,bo=max(u.y-b,b2-u.y);vec3 pl=oeilp*(.62+.75*bruit(vec3(r.x*70.,r.y*260.,r.z*260.)))*(1.-.35*smoothstep(.35,1.1,u.y));if(bo>0.)k=mix(k,mix(vec3(.018,.015,.013),pl,smoothstep(.06,.26,bo)),smoothstep(1.22,.96,d));}
 float gf=max(0.,givre.y-givre.x)*smoothstep(oeil.x-.30,oeil.x+.16,r.x);if(gf>0.){float a=.5*bruit(r*30.)+.3*bruit(r*74.)+.2*bruit(r*vec3(60.,330.,330.));k=mix(k,k*vec3(.62,.86,1.15),.6*gf*(1.-yeux));k=mix(k,vec3(.56,.71,.88)*(.45+.9*a),(1.-.95*yeux)*smoothstep(.83-.35*gf,.99-.35*gf,a+.16*smoothstep(oeil.x,oeil.x+.22,r.x))*min(1.,gf*1.4));}float g=givre.x;g*=1.-.8*yeux;float gl=.65*bruit(r*26.)+.35*bruit(r*90.);k=mix(k,vec3(.36,.58,.82)*(.45+.75*gl+.5*sqrt(L)),g*smoothstep(0.,.35,g*1.25-.5*gl+.1));
 if(patte.z>0.&&r.y<.045){vec2 u=r.xz-patte.xy-vec2(.035,0.);float s=length((u+vec2(.012,0.))/vec2(.038,.042));for(int i=0;i<4;i++){float a=(float(i)-1.5)*.58;s=min(s,length((u-vec2(.070*cos(a),.072*sin(a)))/vec2(.019,.015)));}
  k=mix(k,vec3(.20,.125,.12)*(.7+.6*bruit(r*120.)),.85*patte.z*smoothstep(1.15,.70,s+.9*(bruit(r*vec3(45.,45.,230.))-.5)));}
 // peau brûlée : rougie sur le dessus, fendillée
 if(brule>0.){float h=smoothstep(.70,1.0,r.y),f=abs(bruit(r*46.)-.5)+.6*abs(bruit(r*120.)-.5);k=mix(k,k*vec3(1.18,.80,.74),.8*brule*h*(1.-yeux));k*=1.-.8*brule*smoothstep(.55,.9,r.y)*smoothstep(.06,.0,f)*(1.-yeux);}
 // sueur rouge : gouttes et coulures luisantes
 if(sueur>0.){float s=.55*bruit(vec3(r.x*70.,r.y*16.,r.z*70.))+.45*bruit(r*190.),w=smoothstep(.66,.84,s+.36*sueur-.30)*min(1.,sueur*2.)*(1.-yeux);k=mix(k,vec3(.46,.07,.03)*(.6+.8*bruit(r*95.)),w*.75);k+=vec3(1.,.50,.42)*w*.22*pow(max(0.,normalize(nl).y),4.);}
 k*=lum;return mix(brume,k,exp(-pow(distance(m,cameraPosition)*dens,2.)));}
bool vitre(){float j=.05*(bruit(r*34.)-.5)+.018*(bruit(r*110.)-.5);return regions>0.&&r.y>peauB+j&&r.y<peauH+j;}   /* bord de peau déchiqueté, sans couture droite */
`.replace('uniform vec3 lum','uniform vec3 oeilp,lum');
const cache={};
async function donnees(nom){if(cache[nom])return cache[nom];
 const t=await (await fetch('../vue3d/'+nom+'.txt')).text(),b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
 const lh=new DataView(u.buffer).getUint32(0,true),T=JSON.parse(new TextDecoder().decode(u.subarray(4,4+lh)));let o=4+lh;const D={};
 const KL={int16:Int16Array,uint32:Uint32Array,uint8:Uint8Array};for(const[q,ty,k]of T.ordre){D[q]=new KL[ty](u.buffer,o,k);o+=D[q].byteLength;}
 const att=(g,p,c,i,w)=>{const A=(n,a,k,z)=>g.setAttribute(n,new THREE.BufferAttribute(a,k,z));A('position',p,3);A('teinte',c,3,true);A('vi',i,4);A('vw',w,4,true);};
 const peau=new THREE.BufferGeometry();att(peau,D.vp,D.vc,D.vi,D.vw);peau.setIndex(new THREE.BufferAttribute(D.f,1));peau.computeVertexNormals();peau.setAttribute('lisse',peau.attributes.normal);peau.setAttribute('brin',new THREE.BufferAttribute(new Int16Array(D.vp.length),3));
 const N=T.poils,c=new Uint8Array(N*9),vi=new Uint8Array(N*12),vw=new Uint8Array(N*12),br=new Int16Array(N*9);
 for(let j=0;j<N;j++){const s=D.ref[j]*4;for(let q=0;q<3;q++)br[j*9+6+q]=D.gp[j*9+6+q]-(D.gp[j*9+q]+D.gp[j*9+3+q])/2;
  for(let k=0;k<3;k++){const e=k<2?.92:1.1;for(let q=0;q<3;q++)c[j*9+k*3+q]=Math.min(255,D.gc[j*3+q]*e);for(let q=0;q<4;q++){vi[j*12+k*4+q]=D.vi[s+q];vw[j*12+k*4+q]=D.vw[s+q];}}}
 const poil=new THREE.BufferGeometry();att(poil,D.gp,c,vi,vw);poil.setAttribute('lisse',new THREE.BufferAttribute(new Float32Array(N*9),3));poil.setAttribute('brin',new THREE.BufferAttribute(br,3));
 return cache[nom]={T,peau,poil,ref:D.ref};}
// avant : nom de l'animal de départ ; le corps passe de l'un à l'autre, os par os, avec A.muer (fichier fait par moteur/outils/mue.py)
async function mue(avant,nom){const t=atob(await (await fetch(`../vue3d/mue-${avant}-${nom}.txt`)).text()),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);
 const D=cache[nom],n=D.T.sommets,p=new Int16Array(u.buffer,0,n*3),c=new Uint8Array(u.buffer,n*6,n*3),P=D.peau.attributes.position.array,G=D.poil.attributes.position.array,N=D.T.poils,q=new Int16Array(N*9),k=new Uint8Array(N*9);
 for(let j=0;j<N;j++){const s=D.ref[j]*3;for(let i=0;i<3;i++)for(let x=0;x<3;x++){q[j*9+i*3+x]=p[s+x]+.5*(G[j*9+i*3+x]-P[s+x]);k[j*9+i*3+x]=c[s+x];}}
 const A=(g,a,b)=>{g.setAttribute('avant',new THREE.BufferAttribute(a,3));g.setAttribute('teinteA',new THREE.BufferAttribute(b,3,true));};A(D.peau,p,c);A(D.poil,q,k);}
const palier=(nom)=>new THREE.Color(...(nom==='chat'?[.012,.011,.010]:nom==='mouflon'?[.07,.05,.04]:nom==='dahu'?[.10,.065,.038]:nom==='bouquetin'?[.085,.066,.05]:nom==='elephant'?[.20,.165,.135]:nom[0]==='l'&&nom[1]==='a'?[.30,.22,.14]:nom==='renard'?[.42,.14,.035]:nom==='girafe'?[.30,.17,.08]:nom==='hippopotame'?[.26,.18,.18]:nom==='ours'?[.20,.13,.08]:[.46,.42,.37]));
// longueurs et angles des os au repos
function mesures({T,elev,lon,pattes}){for(let i=0;i<6;i++){const a=T.queue[i],b=T.queue[i+1];elev[i]=Math.atan2(b[1]-a[1],Math.hypot(b[0]-a[0],b[2]-a[2]));lon[i]=V(...a).distanceTo(V(...b));}
 T.pattes.forEach((J,k)=>{const L=(a,b)=>Math.hypot(J[b][0]-J[a][0],J[b][1]-J[a][1]),an=(a,b)=>Math.atan2(J[b][1]-J[a][1],J[b][0]-J[a][0]);
  pattes[k]={J,l1:L(0,1),l2:L(1,2),a1:an(0,1),a2:an(1,2),sens:Math.sign((J[1][0]-J[0][0])*(J[2][1]-J[0][1])-(J[1][1]-J[0][1])*(J[2][0]-J[0][0]))};});}
async function creer(nom,avant){
 const{T:T1,peau,poil}=await donnees(nom),T=JSON.parse(JSON.stringify(T1)),os=Array.from({length:36},()=>new M4()),y=YEUX[nom],ca=Math.cos(y[2]),sa=Math.sin(y[2]);
 const uni={os:{value:os},poil:{value:1},nez:{value:0},nezp:{value:new THREE.Vector4(1.07,1.045,0,.0095)},sueur:{value:0},brule:{value:0},gonfle:{value:new THREE.Vector4(0,0,1,0)},pousse:{value:new THREE.Vector2(0,1)},lum:{value:new THREE.Color(1,1,1)},brume:{value:new THREE.Color()},dens:{value:0},gris:{value:0},givre:{value:new THREE.Vector2()},patte:{value:V(T.pattes[0][3][0],T.pattes[0][3][2],0)},paup:{value:0},incl:{value:-y[2]},
  oeil:{value:V(y[0]+y[3]*ca-y[4]*sa,y[1]+y[3]*sa+y[4]*ca,y[5])},rOeil:{value:y[6]},oeilp:{value:palier(nom)},taches:{value:1},peauX:{value:9},mue:{value:new Float32Array(36).fill(1)},fant:{value:0},vif:{value:0},peauB:{value:-9},peauH:{value:9},regions:{value:0}};   // regions=1 : peau seulement sous peauB et au-dessus de peauH (hauteur au repos), transparence entre les deux
 const defines=avant?{MUE:1}:{};if(avant)await mue(avant,nom);
 const mat=new THREE.ShaderMaterial({defines,uniforms:uni,vertexShader:SOMMET,side:THREE.DoubleSide,fragmentShader:COULEUR+'void main(){if(r.x>peauX||vitre())discard;gl_FragColor=vec4(pelage()+vec3(.9,.55,.20)*smoothstep(.016,0.,peauX-r.x),1.);}'});
 const ombre=new THREE.ShaderMaterial({defines,uniforms:uni,vertexShader:SOMMET,side:THREE.DoubleSide,fragmentShader:'#include <packing>\nuniform float peauX,peauB,peauH,regions;varying vec3 r;\nvoid main(){if(r.x>peauX||(regions>0.&&r.y>peauB&&r.y<peauH))discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}'});
 const verre=new THREE.ShaderMaterial({defines,uniforms:uni,vertexShader:SOMMET,side:THREE.DoubleSide,transparent:true,depthWrite:false,fragmentShader:COULEUR+`uniform float fant,vif;
void main(){if(regions>0.&&!vitre())discard;vec3 n=normalize(nl),v=normalize(cameraPosition-m);float b=pow(max(0.,1.-abs(dot(n,v))),1.8);vec3 p=pelage();gl_FragColor=vec4(mix(p,mix(vec3(.28,.52,.80),vec3(.05,.20,.46),b)*lum*(1.+.5*vif*b),.80*min(1.,fant*1.6)*(1.-yeux)),mix(1.,max(.30+.22*vif+.60*b,yeux),fant));}`});
 const G=new THREE.Group(),mk=(g,m)=>{const x=new THREE.Mesh(g,m);x.frustumCulled=false;G.add(x);return x;};
 const corps=mk(peau,mat),fourrure=mk(poil,mat),spectre=mk(peau,verre),fond=new THREE.Mesh(peau,verre.clone());corps.castShadow=true;corps.customDepthMaterial=ombre;spectre.renderOrder=3;/* profondeur seule d'abord : une seule couche de peau, sans éclats */fond.material.uniforms=uni;fond.material.colorWrite=false;fond.material.depthWrite=true;fond.frustumCulled=false;fond.renderOrder=2.9;spectre.add(fond);spectre.visible=false;
 const elev=[],lon=[],pattes=[];
 const mesurer=()=>mesures({T,elev,lon,pattes});mesurer();
 const A={nom,G,os,T,uni,forme:{pied:1,queue:1},e:1,elev,lon,pattes,poser:P=>poser(A,P),
  // point du corps au repos (x,y,z) porté par l'os i, en coordonnées du monde
  point:(i,x,y,z=0)=>V(x,y,z).applyMatrix4(os[i]).applyMatrix4(G.matrixWorld),
  place(x,yy,z,ry=0,e=A.e,rx=0,rz=0){A.e=e;G.position.set(x,yy,z);G.rotation.set(rx,ry,rz,'YXZ');G.scale.setScalar(e);G.updateMatrixWorld(true);},
  transparent(a){uni.fant.value=a;spectre.visible=a>.01;corps.visible=fourrure.visible=a<=.01;}};
 if(avant){const T0=(await donnees(avant)).T,y0=YEUX[avant],oe=z=>V(z[0]+z[3]*Math.cos(z[2])-z[4]*Math.sin(z[2]),z[1]+z[3]*Math.sin(z[2])+z[4]*Math.cos(z[2]),z[5]),o0=oe(y0),o1=oe(y),p0=palier(avant),p1=palier(nom),mel=(d,a,b,k)=>{for(let i=0;i<3;i++)d[i]=a[i]+(b[i]-a[i])*k;};
  A.muer=f=>{const m=uni.mue.value;for(let i=0;i<27;i++)m[i]=f(i);for(let i=0;i<5;i++)mel(T.tronc[i],T0.tronc[i],T1.tronc[i],m[i]);for(let i=0;i<7;i++)mel(T.queue[i],T0.queue[i],T1.queue[i],m[5+Math.min(i,5)]);
   for(let k=0;k<4;k++)for(let i=0;i<4;i++)mel(T.pattes[k][i],T0.pattes[k][i],T1.pattes[k][i],m[11+k*4+i]);mesurer();
   const h=m[4];uni.oeil.value.lerpVectors(o0,o1,h);uni.rOeil.value=lerp(y0[6],y[6],h);uni.incl.value=-lerp(y0[2],y[2],h);uni.oeilp.value.copy(p0).lerp(p1,h);};}
 A.os[0].identity();K.scene.add(G);return A;}
const FERMEE=4.5,tmp=new M4(),t2=new M4(),pt=V();
function tourne(dest,parent,J,z,y=0,e=1){tmp.makeRotationZ(z);if(y)tmp.premultiply(t2.makeRotationY(y));if(e!==1)tmp.multiply(t2.makeScale(e,e,e));
 dest.copy(parent).multiply(t2.makeTranslation(J[0],J[1],J[2])).multiply(tmp).multiply(t2.makeTranslation(-J[0],-J[1],-J[2]));}
// pose : c=[avance, hauteur, bassin, rein, poitrail, cou, tête, regard côté] ; y=[rein, poitrail, cou, tête] de côté ; q, abs, o : queue ; p : 4 x [avance, levée, métapode, doigts]
const neuve=()=>({pn:0,ma:0,oc:[0,0],lc:0,et:1,eo:1,tr:[0,0,0,0,0,0,0],cu:[0,0,0,0,0],cs:0,ec:0,ts:0,or:[0,0],c:[0,0,0,0,0,0,0,0],y:[0,0,0,0],q:[0,0,0,0,0,0],abs:0,libre:0,suit:0,o:[0,0,0,0,0,0],p:[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]]});
const fig=(c,q,p,x={})=>Object.assign(neuve(),{c,q,p},x);
function melange(a,b,k){const m=(x,y)=>x.map((v,i)=>v+(y[i]-v)*k);return{pn:lerp(a.pn,b.pn,k),ma:lerp(a.ma,b.ma,k),oc:m(a.oc,b.oc),lc:lerp(a.lc,b.lc,k),et:lerp(a.et,b.et,k),eo:lerp(a.eo,b.eo,k),tr:m(a.tr,b.tr),cu:m(a.cu,b.cu),cs:lerp(a.cs,b.cs,k),ec:lerp(a.ec,b.ec,k),ts:lerp(a.ts,b.ts,k),or:m(a.or,b.or),c:m(a.c,b.c),y:m(a.y,b.y),q:m(a.q,b.q),abs:lerp(a.abs,b.abs,k),libre:lerp(a.libre,b.libre,k),suit:lerp(a.suit,b.suit,k),o:m(a.o,b.o),p:a.p.map((v,i)=>m(v,b.p[i]))};}
const clef=(u,L)=>{if(u<=L[0][0])return L[0][1];let i=0;while(i<L.length-2&&u>L[i+1][0])i++;const[a,x]=L[i],[b,y]=L[i+1];return melange(x,y,ss(a,b,u));};
function poser(A,P){const{T,os,elev,lon}=A,t=T.tronc,c=P.c,f=A.forme;
 os[0].makeTranslation(c[0],c[1],0);tourne(os[0],os[0].clone(),t[0],c[2]*rad);
 for(let i=1;i<5;i++)tourne(os[i],i===4&&P.lc?os[3].clone().multiply(new M4().makeTranslation(P.lc,.12*P.lc,0)):os[i-1],t[i],c[2+i]*rad,P.y[i-1]*rad+(i>2?c[7]*rad*.5:0));
 if(T.cou){const L=P.cl??1,J=T.cou;let p=os[3];   // girafe : le cou plie sur toute sa longueur ; cl < 1 : cou plus court (tranches 2 à 6 raccourcies)
  for(let i=0;i<6;i++){const a=J[i],q=J[i+1],F=new M4();if(i)p=p.clone().multiply(t2.makeTranslation((q[0]-a[0])*(L-1),(q[1]-a[1])*(L-1),0));
   if(i<5){tourne(F,p,q,P.cu[i]*rad,(c[7]*.08+P.cs)*rad);const n=J[i+2],u=V(n[0]-q[0],n[1]-q[1],0).normalize(),B=new M4().makeBasis(u,V(-u.y,u.x,0),V(0,0,1));
    os[27+i].copy(F).multiply(t2.makeTranslation(...q)).multiply(B).multiply(tmp.makeScale(L,1,1)).multiply(B.clone().transpose()).multiply(t2.makeTranslation(-q[0],-q[1],-q[2]));p=F;}
   else tourne(os[4],p,t[4],c[6]*rad,P.y[3]*rad+c[7]*rad*.1);}}
 const autour=(i,par,J,r)=>os[i].copy(par).multiply(t2.makeTranslation(J[0],J[1],J[2])).multiply(r).multiply(t2.makeTranslation(-J[0],-J[1],-J[2]));
 if(P.pn)autour(4,os[4].clone(),t[4],tmp.makeRotationX(P.pn*rad));                                    // tête penchée de côté
 if(T.oreilles)for(const s of[0,1]){const z=s?-1:1,e=T.oreilles;autour(34+s,os[4],[e[0],e[1],e[2]*z],tmp.makeRotationZ(P.oc[s]*rad).multiply(t2.makeRotationY(P.or[s]*rad*z)));}   // oc : couchée vers l'arrière, or : tournée
 if(T.charniere){const s=.009*clamp(1-P.ma/12,0,1);tmp.makeRotationZ(((T.repos??FERMEE)-P.ma)*rad);tmp.elements[13]=s;autour(27,os[4],T.charniere,tmp);
  if(T.canines)for(const i of[31,32])os[i].copy(os[27]);
  if(T.etages)for(let i=1;i<4;i++){tmp.makeRotationZ(((T.repos??FERMEE)-P.ma)*rad*i/4);autour(27+i,os[4],T.charniere,tmp);}}   // os 28-30 : quarts d'ouverture, pour que la peau entre tête et mâchoire tourne en éventail                     // gueule : ma degrés d'ouverture
 let prec=c[2]*rad,par=os[0];
 for(let i=0;i<6;i++){const J=T.queue[i];pt.set(...J).applyMatrix4(par);let e=elev[i]*(1-P.abs)+P.q[i]*rad;e=lerp(Math.max(e,Math.asin(clamp((.075-pt.y)/(lon[i]*f.queue),-1,.95))),e,P.libre);
  const d=-(e-elev[i]);tourne(os[5+i],par,J,d-prec,P.o[i]*rad,i?1:f.queue);prec=d;par=os[5+i];}
 if(T.trompe){let p=os[4];for(let i=0;i<7;i++){tourne(os[27+i],!i&&P.et<1?p.clone().multiply(new M4().makeTranslation(-.06*(1-P.et),0,0)):p,T.trompe[i],P.tr[i]*rad,P.ts*rad*(.4+.2*i),i?1:P.et);p=os[27+i];}
  for(const s of[0,1]){const z=s?-1:1,e=T.oreille;tourne(os[34+s],os[4],[e[0],e[1],e[2]*z],0,(P.or[s]-e[3])*rad*z,P.eo);}}
 A.pattes.forEach((L,k)=>{const J=L.J,g=P.p[k],s=V(...J[0]).applyMatrix4(k<2?os[2]:os[0]),dz=s.z-J[0][2];
  let px=J[3][0]+g[0]+P.suit*(s.x-J[0][0]),py=J[3][1]+g[1];const ea=k<2&&P.ec?P.ec*rad:0;if(ea)py=s.y-(s.y-py)/Math.cos(ea);/* pattes avant écartées : le sabot reste au sol */const m=g[2]*rad,ux=J[2][0]-J[3][0],uy=J[2][1]-J[3][1];let wx=px+ux*Math.cos(m)-uy*Math.sin(m),wy=py+ux*Math.sin(m)+uy*Math.cos(m);
  if(T.cuisse&&k>1){const a=wx-s.x,b=wy-s.y,l=Math.hypot(a,b),q=Math.max(0,T.cuisse*(P.plie??1)*Math.hypot(J[2][0]-J[0][0],J[2][1]-J[0][1])-l)/l;wx+=a*q;wy+=b*q;px+=a*q;py+=b*q;}
  let dx=wx-s.x,dy=wy-s.y,d=Math.hypot(dx,dy);const max=(L.l1+L.l2)*.985,min=Math.abs(L.l1-L.l2)*1.04;
  if(d>max){const h=(d-max)/d;s.x+=dx*h;s.y+=dy*h;}else if(d<min){const h=(d-min)/(d||1);s.x+=dx*h;s.y+=dy*h;}
  dx=wx-s.x;dy=wy-s.y;d=Math.hypot(dx,dy);const h1=Math.atan2(dy,dx)-L.sens*Math.acos(clamp((L.l1*L.l1+d*d-L.l2*L.l2)/(2*L.l1*d),-1,1));
  const kx=s.x+L.l1*Math.cos(h1),ky=s.y+L.l1*Math.sin(h1),h2=Math.atan2(wy-ky,wx-kx),b=11+k*4;
  const pose=(i,x,y,a,q)=>os[b+i].makeTranslation(x,y,q[2]+dz).multiply(tmp.makeRotationZ(a)).multiply(t2.makeTranslation(-q[0],-q[1],-q[2]));
  pose(0,s.x,s.y,h1-L.a1,J[0]);pose(1,kx,ky,h2-L.a2,J[1]);pose(2,wx,wy,m,J[2]);pose(3,px,py,g[3]*rad,J[3]);
  if(f.pied!==1)for(const i of[3])os[b+i].multiply(tmp.makeTranslation(J[3][0],0,J[3][2])).multiply(t2.makeScale(f.pied,lerp(1,f.pied,.6),f.pied)).multiply(t2.makeTranslation(-J[3][0],0,-J[3][2]));
  if(f.jambe&&f.jambe!==1)for(const i of[1,2])os[b+i].multiply(new M4().makeTranslation(J[i][0],0,J[i][2]).multiply(new M4().makeScale(f.jambe,1,f.jambe)).multiply(new M4().makeTranslation(-J[i][0],0,-J[i][2])));   // pattes gonflées
  if(ea){const R=new M4().makeTranslation(0,s.y,J[0][2]+dz).multiply(new M4().makeRotationX(-ea*Math.sign(J[0][2]))).multiply(new M4().makeTranslation(0,-s.y,-J[0][2]-dz));for(let i=0;i<4;i++)os[b+i].premultiply(R);}});}
// ---- mouvements (validés sur la page 3D) ; ph = nombre de cycles
const doux=t=>ss(0,1,t),onde=(t,v,a,d=.7)=>[0,1,2,3,4,5].map(i=>a*(.35+i*.17)*Math.sin(t*v-i*d));
function pas(ph,appui,foulee,haut,av){ph-=Math.floor(ph);
 if(ph<appui){const u=ph/appui;return[foulee*(.5-u),0,(av?-10:-14)*doux((u-.6)/.4)+(av?6:8)*(1-doux(u/.35)),-22*doux((u-.72)/.28)];}
 const u=(ph-appui)/(1-appui);return[foulee*(-.5+doux(u)),haut*Math.sin(Math.PI*Math.pow(u,.85)),(av?-62:-34)*Math.sin(Math.PI*Math.pow(u,.8))+(1-doux(u*3))*(av?-10:-14)+(av?6:8)*doux((u-.7)/.3),-45*Math.sin(Math.PI*Math.pow(u,.7))-22*(1-doux(u*2.5))];}
const allure=(ph,appui,foulee,haut,f)=>Object.assign(neuve(),{p:f.map((x,k)=>pas(ph+x,appui,foulee,haut,k<2))}),TAU=Math.PI*2;
const CYCLE={marche:.50/.64,course:.78/.30,affut:.30/.74};   // distance parcourue en un cycle : aucun pied ne glisse
const FAIRE={
 debout(t){const P=neuve(),s=Math.sin(t*1.7);P.c=[0,.004*s,0,.5*s,0,1.2*Math.sin(t*.8),-1.5*Math.sin(t*.8+.6),0];P.o=onde(t,1.3,13);return P;},
 marche(ph){const P=allure(ph,.64,.50,.085,PHASES),w=TAU*ph;P.c=[0,-.030+.010*Math.sin(2*w),1.2*Math.sin(2*w),-Math.sin(2*w),.8*Math.sin(2*w+1),-5+2*Math.sin(2*w+.6),4-2*Math.sin(2*w+.6),0];P.q=[8,10,8,4,0,0];P.o=onde(w,1,9);return P;},
 course(ph){const P=allure(ph,.30,.78,.20,GALOP),w=TAU*ph,s=Math.sin(w),c=Math.cos(w);P.c=[0,.02+.055*Math.sin(w+2.6),7*s,-9*c,-7*c,-8-5*s,9+4*c,0];P.q=[30,32,26,14,4,0];P.o=onde(w,1,5);return P;},
 affut(ph){const P=allure(ph,.74,.30,.06,PHASES),w=TAU*ph;P.c=[0,-.20+.008*Math.sin(2*w),-2,2,-3,-27,27,0];P.q=[2,10,12,6,0,0];P.o=onde(w,1,8);return P;},
 assis(t){const s=Math.sin(t*1.6);return fig([.02,-.43,44,-7,-9+.6*s,-6,-20,0],[-35,-14,0,0,0,4],[[-.10,0,0,0],[-.06,0,0,0],[.40,-.012,78,0],[.36,-.012,78,0]],{abs:1,o:onde(t,1.4,16)});},
 couche(t){const s=Math.sin(t*1.4);return fig([0,-.43+.004*s,1,0,2,10,-8,0],[-55,-32,-8,0,0,3],[[.20,-.02,76,0],[.14,-.02,76,0],[.32,-.012,78,0],[.28,-.012,78,0]],{abs:1,o:onde(t,1.1,16)});}};
// éléphant (validé sur la page 3D) : marche lente, trompe et oreilles toujours en mouvement ; jamais de course ni de saut
const bat=(t,a,b)=>15+a+b*Math.pow(.5+.5*Math.sin(t*2.1),2),vers=(P,a,b,k)=>{P.tr=P.tr.map((v,i)=>v+(a?a[i]*(1-k)+b[i]*k:b[i]*k));return P;};
const TROMPE={leve:[26,30,30,24,16,4,-8],touffe:[6,2,0,4,8,14,10],bouche:[34,10,-38,-62,-62,-44,-10],branche:[44,32,22,14,6,-10,-28]};
const ELE={cycle:.50,
 debout(t){const P=neuve(),s=Math.sin(t*1.7);P.c=[0,.004*s,0,.5*s,0,1.2*Math.sin(t*.8),-1.5*Math.sin(t*.8+.6),6.4*Math.sin(t*.45)];P.o=onde(t,1.3,13);P.tr=[0,1,2,3,4,5,6].map(i=>(1.5+i*.9)*Math.sin(t*.9-i*.45));P.ts=3*Math.sin(t*.6);P.or=[bat(t,0,16),bat(t-.2,0,16)];return P;},
 pas(ph,t=ph*2.1){const P=allure(ph,.68,.34,.055,[.25,.75,0,.5]),w=TAU*ph;for(const f of P.p){f[2]*=.42;f[3]*=.25;}P.c=[0,-.012+.005*Math.sin(2*w),.5*Math.sin(2*w),-.5*Math.sin(2*w),.5*Math.sin(2*w+1),-2+2.2*Math.sin(2*w+.6),1-1.2*Math.sin(2*w+.6),0];P.o=onde(w,1,8);P.tr=[0,1,2,3,4,5,6].map(i=>(2+i*1.1)*Math.sin(2*w-i*.5));P.ts=3*Math.sin(w);P.or=[bat(t,2,12),bat(t-.15,2,12)];return P;}};
const SOL=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
const BOND={tasse:fig([-.10,-.20,-7,3,3,-8,9,0],[10,10,5,0,0,0],SOL),
 pousse:fig([.14,.16,27,2,2,2,-20,0],[30,30,25,15,0,-10],[[.22,.42,-45,-35],[.18,.38,-45,-35],[-.10,.02,-32,-30],[-.10,.02,-32,-30]]),
 vol:fig([.12,0,4,-5,-4,2,2,0],[45,45,45,25,5,-10],[[.40,.14,20,10],[.34,.10,15,10],[-.38,-.02,-55,-55],[-.34,-.06,-55,-55]]),
 descend:fig([.08,0,-20,-4,-4,8,18,0],[55,60,50,30,10,0],[[.28,-.20,12,0],[.22,-.26,10,0],[.12,.20,-30,-35],[.06,.16,-30,-35]]),
 recoit:fig([.02,-.14,-9,4,5,4,6,0],[35,35,30,15,0,0],[[.10,0,4,0],[.06,0,4,0],[.22,.03,14,0],[.16,.01,14,0]])};
// ---- lapin : pied arrière à plat au repos ; en bond, les deux pieds arrière retombent devant les pattes avant
const SOL2=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],mouv=(P,f)=>{f(P);return P;},fraction=x=>x-Math.floor(x);
function foulee(u,duree,x0,L,haut,arr){u=fraction(u);
 if(u<duree){const k=u/duree;return[x0-L*u,0,arr?-62*doux((k-.30)/.70):-34*doux((k-.5)/.5),arr?-26*doux((k-.72)/.28):-18*doux((k-.7)/.3)];}
 const k=(u-duree)/(1-duree),e=1-doux(k*1.5);return[x0-L*duree*(1-doux(k)),haut*Math.sin(Math.PI*Math.pow(k,.8)),arr?-62*e-18*Math.sin(Math.PI*k):-34*e-46*Math.sin(Math.PI*k),arr?-26*e:-18*e-30*Math.sin(Math.PI*k)];}
const LAP={cycle:1.30,cycleFuite:2.5,
 oreilles(P,t,a=0){P.oc=[a+3*Math.sin(t*1.1)+9*Math.pow(Math.max(0,Math.sin(t*.9)),12),a+3*Math.sin(t*1.3+1)];P.or=[10*Math.sin(t*.7),10*Math.sin(t*.8+2)];},
 debout(t){return mouv(neuve(),P=>{P.c=[0,.006*Math.sin(t*5.2),0,.7*Math.sin(t*5.2),0,1.5*Math.sin(t*.7),.9*Math.sin(t*9)*(.5+.5*Math.sin(t*1.3)),7*Math.sin(t*.45)];P.q=[2*Math.sin(t*2),0,0,0,0,0];LAP.oreilles(P,t);});},
 bond(ph,L=1.30,k=1,x0=.26,d=.46){return mouv(neuve(),P=>{const w=TAU*ph,s=a=>Math.sin(w-a);
  P.p=[foulee(ph+.40,.28,.26*k,L,.13*k,0),foulee(ph+.33,.28,.24*k,L,.13*k,0),foulee(ph,d,x0,L,.17*k,1),foulee(ph-.02,d,x0,L,.17*k,1)];
  P.c=[0,.03*k+.085*k*s(1.15),9*k*s(.35),13*k*s(.75),5*k*s(.75),-5*k*s(.45),-12*k*s(.45),0];P.q=[14,10,0,0,0,0];P.oc=[14+8*s(2),14+8*s(2.1)];});},
 fuite(ph){return mouv(LAP.bond(ph,2.5,1.5,.54,.34),P=>{P.oc=[52+6*Math.sin(TAU*ph),52+6*Math.sin(TAU*ph+.2)];P.c[5]-=10;P.c[6]+=8;P.q=[40,24,0,0,0,0];});},
 dresse(t){const b=.5+.5*Math.sin(t*1.1);return mouv(fig([.02,.10,60,4,2,-16,-34,24*Math.sin(t*.6)],[-30,-10,0,0,0,0],[[-.36,.66,-58,-40],[-.39,.63,-62,-40],[0,0,0,0],[0,0,0,0]],{}),P=>{P.c[1]+=.004*Math.sin(t*5);LAP.oreilles(P,t,-4);P.p[0][1]+=.01*b;});},
 creuse(t){const w=t*TAU*2.6,g=a=>{const u=fraction((w+a)/TAU);return u<.45?[.36-.42*u/.45,.035,-46*u/.45,-30*u/.45]:[-.06+.42*doux((u-.45)/.55),.035+.17*Math.sin(Math.PI*(u-.45)/.55),-46*(1-doux((u-.45)/.4)),-30*(1-doux((u-.45)/.3))];};
  return mouv(fig([.02,-.01+.012*Math.sin(2*w),-6,-3,-6+1.5*Math.sin(w),-22,2+2*Math.sin(w),0],[10,6,0,0,0,0],[g(0),g(Math.PI),[.04,0,0,0],[.02,0,0,0]]),P=>{P.oc=[38,38];P.y=[0,2*Math.sin(w),0,0];});},
 arrache(t){const u=fraction(t/1.7),tire=doux((u-.35)/.12)*(1-doux((u-.62)/.25));return mouv(fig([-.10,.05,24,-4,6,-74+14*tire,-62+16*tire,0],[-14,0,0,0,0,0],[[.02,0,0,0],[.0,0,0,0],[0,0,0,0],[0,0,0,0]]),P=>{P.pn=12*tire;P.c[6]+=2.5*Math.sin(t*17)*(1-tire);P.oc=[24,24];});},
 allaite(t){return mouv(fig([0,.115+.006*Math.sin(t*4.4),2,-2,2,-12,-20,8*Math.sin(t*.5)],[-8,0,0,0,0,0],[[.03,0,0,0],[-.01,0,0,0],[-.04,0,0,0],[-.06,0,0,0]]),P=>LAP.oreilles(P,t,16));},
 tasse(t){const w=t*TAU*1.7,n=.5+.5*Math.sin(w),a=Math.max(0,Math.sin(w*.5)),b=Math.max(0,-Math.sin(w*.5));return mouv(fig([.05,-.04,-8,-3,-10,-42-7*n,10+9*n,0],[14,8,0,0,0,0],[[.10+.10*a,.10*a,-26*a,-14*a],[.08+.10*b,.10*b,-26*b,-14*b],[0,0,0,0],[0,0,0,0]]),P=>{P.oc=[34,36];});},
 couche(t){return mouv(fig([0,-.135+.006*Math.sin(t*3.6),0,0,2,-6,2,0],[-10,0,0,0,0,0],[[.10,-.004,0,0],[.07,-.004,0,0],[.02,0,0,0],[.02,0,0,0]]),P=>{LAP.oreilles(P,t,46);P.c[7]=4*Math.sin(t*.4);});}};
// nouveau-né : respire vite, tressaille, cherche la mamelle
const NU={dort(t){const r=Math.sin(t*7),s=Math.pow(Math.max(0,Math.sin(t*1.3)),20);return mouv(fig([0,.004*r,0,.8*r,0,-4,-3+2*s,0],[0,0,0,0,0,0],[[.02*s,.012*s,-8*s,0],[0,0,0,0],[-.03*s,.01*s,-8*s,0],[0,0,0,0]]),P=>{P.oc=[2*s,0];});},
 rampe(t){const w=t*3.4,a=(k,x)=>[x*Math.cos(w+k),.035*Math.max(0,Math.sin(w+k)),-16*Math.max(0,Math.sin(w+k)),0];return mouv(fig([0,.006,0,0,2,3*Math.sin(w),5+5*Math.sin(w*.5),0],[0,0,0,0,0,0],[a(0,.06),a(3.14,.06),a(3.14,.06),a(0,.06)]),P=>{P.y=[4*Math.sin(w),-5*Math.sin(w),9*Math.sin(w*.5),14*Math.sin(w*.5)];P.pn=8*Math.sin(w*.5);});},
 tete(t){return mouv(fig([0,.004*Math.sin(t*7),0,3,6,16,16+3*Math.sin(t*13),0],[0,0,0,0,0,0],[[.03,.03+.02*Math.sin(t*5),-12,0],[.03,.03-.02*Math.sin(t*5),-12,0],[0,0,0,0],[0,0,0,0]]),P=>{P.oc=[4*Math.sin(t*13),4*Math.sin(t*13)];});}};
// renard : pas croisé, trot, flair au sol, écoute tête penchée, mulotage, creuse, claque des dents
const HAUT=(P,t)=>{P.oc=[2*Math.sin(t*1.2),2*Math.sin(t*1.5+1)];P.or=[14*Math.sin(t*.8),14*Math.sin(t*.9+2)];return P;};
const REN={cycle:.50/.64,
 debout:t=>HAUT(mouv(FAIRE.debout(t),P=>{P.o=P.o.map(v=>v*.5);P.c[7]=10*Math.sin(t*.45);}),t),
 marche:(ph,t=ph*1.1)=>HAUT(mouv(FAIRE.marche(ph),P=>{P.q=[4,6,6,4,0,0];P.o=P.o.map(v=>v*.6);}),t),
 trot(ph,t=ph*.6){const w=TAU*ph;return HAUT(mouv(allure(ph,.46,.56,.12,[.5,0,0,.5]),P=>{P.c=[0,.012+.018*Math.sin(2*w+.6),.8*Math.sin(2*w),0,0,-12,8,0];P.q=[22,30,34,26,10,0];P.o=onde(w,1,6);}),t);},
 course:(ph,t=ph*.5)=>mouv(FAIRE.course(ph),P=>{P.oc=[34,34];P.o=P.o.map(v=>v*.6);}),
 flaire(ph,t=ph*1.4){const w=TAU*ph;return mouv(allure(ph,.70,.34,.07,PHASES),P=>{P.c=[0,-.055+.006*Math.sin(2*w),-3,-1,-13,-62+3*Math.sin(t*2.1),30+2.5*Math.sin(t*15),12*Math.sin(t*1.6)];P.q=[6,10,10,6,0,0];P.o=onde(w,1,7);P.oc=[6,6];P.or=[-10,-10];});},
 ecoute(t){const k=doux(t/.5),r=doux((t%3.4-1.5)/.35)*(1-doux((t%3.4-3.0)/.35));return mouv(neuve(),P=>{P.c=[.03,-.02+.003*Math.sin(t*2),-2,0,-6*k,-34*k,6*k,10*r];P.pn=(26-46*r)*k;P.q=[14,18,14,8,0,0];P.o=onde(t,1.2,4);P.oc=[-6*k,-6*k];P.or=[-16+3*Math.sin(t*7),-16];});},
 gueule(t){const u=t%1.1,o=u<.45?doux(u/.35):1-doux((u-.45)/.07);return mouv(neuve(),P=>{P.c=[.05+.07*o,-.05,-4,0,-8,-30+10*o,10+12*o,0];P.ma=34*o;P.q=[16,20,16,8,0,0];P.oc=[28,28];P.p[0]=[.08,0,0,0];P.p[1]=[-.02,0,0,0];P.o=onde(t,3,5);});},
 creuse(t){const w=t*TAU*2.3,g=a=>{const u=fraction((w+a)/TAU);return u<.45?[.24-.40*u/.45,.015,-40*u/.45,-25*u/.45]:[-.16+.40*doux((u-.45)/.55),.015+.20*Math.sin(Math.PI*(u-.45)/.55),-40*(1-doux((u-.45)/.4))-30*Math.sin(Math.PI*(u-.45)/.55),-25*(1-doux((u-.45)/.3))];};
  return mouv(fig([-.02,-.10+.012*Math.sin(2*w),-12,-3,-12+1.5*Math.sin(w),-48,22+2*Math.sin(w),0],[20,24,20,10,0,0],[g(0),g(Math.PI),[-.06,0,0,0],[.04,0,0,0]]),P=>{P.oc=[30,30];P.o=onde(t,6,6);P.y=[0,2.5*Math.sin(w),0,0];});},
 // bond du mulotage : se tasse, saute haut, retombe museau et pattes avant en premier
 mulote(t){const P=clef(t%2.8,MULOTE);P.oc=[-6,-6];P.or=[-16,-16];P.o=onde(t,2,4);return P;}};
const MULOTE=[[0,neuve()],[.65,fig([-.12,-.20,-5,2,2,-22,14,0],[14,16,10,0,0,0],SOL2)],[.88,fig([.10,.18,36,3,2,-14,-18,0],[0,10,15,15,0,-10],[[.18,.46,-50,-40],[.14,.42,-50,-40],[-.10,.02,-34,-30],[-.10,.02,-34,-30]])],
 [1.20,fig([.10,.66,6,-8,-8,-28,-8,0],[50,50,40,20,0,0],[[.22,.74,-30,-30],[.18,.70,-30,-30],[-.16,.62,-60,-55],[-.12,.58,-60,-55]])],[1.48,fig([.14,.42,-38,-8,-8,-22,6,0],[70,60,40,20,0,0],[[.30,.14,16,0],[.26,.10,14,0],[-.06,.78,-50,-45],[-.02,.74,-50,-45]])],
 [1.70,fig([.04,-.10,-14,2,-4,-34,22,0],[40,40,30,15,0,0],[[.12,0,4,0],[.08,0,4,0],[.18,.02,10,0],[.14,0,10,0]])],[2.2,neuve()],[2.8,neuve()]];
// girafe : marche à l'amble (les deux pattes d'un même côté ensemble), galop cou en balancier, boit pattes avant écartées, broute en haut, combat de cou
const GIR={cycle:.62/.64,cycleGalop:.66/.30,
 debout(t){const P=neuve();P.c=[0,.003*Math.sin(t*1.7),0,.4*Math.sin(t*1.7),0,2*Math.sin(t*.5),-3*Math.sin(t*.5+.8),14*Math.sin(t*.35)];P.cu=[0,1,2,3,4].map(i=>1.2*Math.sin(t*.5-i*.35));P.o=onde(t,2.2,14);return P;},
 marche(ph){const P=allure(ph,.64,.62,.07,[0,.5,.05,.55]),w=TAU*ph;for(const f of P.p)f[3]*=.45;P.c=[0,-.012+.006*Math.sin(2*w),.6*Math.sin(2*w),-.5*Math.sin(2*w),.5*Math.sin(2*w+1),-3+4*Math.sin(2*w+.4),3-3.5*Math.sin(2*w+.4),3*Math.sin(w)];P.cu=[0,1,2,3,4].map(i=>(1+.5*i)*Math.sin(2*w+.4-i*.25));P.q=[4,4,2,0,0,0];P.o=onde(w,1,10);return P;},
 course(ph){const P=allure(ph,.30,.66,.16,GALOP),w=TAU*ph,s=Math.sin(w),c=Math.cos(w);P.plie=1.12;   /* genou arrière moins replié : la cuisse reste dans la peau */for(const f of P.p)f[3]*=.55;P.c=[0,.03+.05*Math.sin(w+2.6),5*s,-6*c,-5*c,-6-12*s,6+10*s,0];P.cu=[0,1,2,3,4].map(i=>(2+i)*Math.sin(w-i*.3));P.q=[40,40,30,15,5,0];P.o=onde(w,1,4);return P;},
 boire(t){const u=t%7,P=clef(u,BOIRE),b=ss(1.8,2.3,u)*(1-ss(4.6,5.0,u));P.c[6]+=2.5*Math.sin(t*7)*b;P.o=onde(t,2.2,12);return P;},
 brouter(t){const k=ss(0,1.3,t),m=Math.sin(t*4.6),P=GIR.debout(t);P.c[5]+=8*k;P.cu=P.cu.map(v=>v+3*k);P.c[6]+=(40+3*m)*k;P.c[7]*=1-.6*k;return P;},
 combat(t){const P=clef(t%3.6,COMBAT);P.o=onde(t,3,10);return P;}};
const GJ=(c,cu,p,x)=>fig(c,[0,0,0,0,0,0],p,Object.assign({cu},x));
const BOIRE=[[0,GIR.debout(0)],[.6,GJ([0,0,-1,0,0,4,-4,0],[0,0,0,0,0],[[.06,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],{ec:10})],
 [1.9,GJ([0,-.02,-9,-2,-2,-62,74,0],[-12,-12,-12,-12,-10],[[.06,0,0,0],[.02,0,0,0],[0,0,0,0],[0,0,0,0]],{ec:34})],[4.7,GJ([0,-.02,-9,-2,-2,-62,74,0],[-12,-12,-12,-12,-10],[[.06,0,0,0],[.02,0,0,0],[0,0,0,0],[0,0,0,0]],{ec:34})],
 [5.6,GJ([0,0,-1,0,0,6,-8,0],[2,2,2,1,0],[[.06,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],{ec:10})],[6.6,GIR.debout(0)],[7,GIR.debout(0)]];
const BRACE=[[.08,0,0,0],[-.04,0,0,0],[.02,0,0,0],[-.06,0,0,0]];
const COMBAT=[[0,GJ([0,0,0,0,0,0,0,0],[0,0,0,0,0],BRACE,{ec:6})],[.9,GJ([0,-.01,0,0,0,-14,10,0],[-2,-2,-1,0,0],BRACE,{ec:6,y:[0,0,-26,-10],cs:-6})],
 [1.25,GJ([0,-.01,0,0,0,-30,22,0],[-4,-4,-3,-2,0],BRACE,{ec:6,y:[0,0,30,14],cs:8})],[1.45,GJ([0,-.01,0,0,0,-26,20,0],[-4,-4,-3,-2,0],BRACE,{ec:6,y:[0,0,24,10],cs:6})],
 [2.6,GJ([0,0,0,0,0,-4,4,0],[0,0,0,0,0],BRACE,{ec:6})],[3.6,GJ([0,0,0,0,0,0,0,0],[0,0,0,0,0],BRACE,{ec:6})]];
// hippopotame : marche lourde (pas latéral comme l'éléphant), petit galop, broute au ras du sol, bâillement de menace (gueule à 150°)
const HIP={cycle:.42/.66,cycleGalop:.70/.36,
 debout(t){const P=neuve(),s=Math.sin(t*1.5);P.c=[0,.004*s,0,.5*s,0,1.2*Math.sin(t*.6),-1.5*Math.sin(t*.6+.8),9*Math.sin(t*.35)];P.q=[0,0,0,0,0,0];P.o=onde(t,2.4,10);P.ma=1.5+1.5*Math.max(0,Math.sin(t*.9));return P;},
 marche(ph){const P=allure(ph,.66,.42,.06,[.25,.75,0,.5]),w=TAU*ph;for(const f of P.p){f[2]*=.55;f[3]*=.35;}P.c=[0,-.010+.006*Math.sin(2*w),.8*Math.sin(2*w),-.8*Math.sin(2*w),.8*Math.sin(2*w+1),-2+2*Math.sin(2*w+.6),1.5-1.5*Math.sin(2*w+.6),4*Math.sin(w)];P.o=onde(w,1,10);return P;},
 course(ph){const P=allure(ph,.36,.70,.12,[.5,.40,.08,0]),w=TAU*ph,s=Math.sin(w),c=Math.cos(w);for(const f of P.p){f[2]*=.7;f[3]*=.5;}P.c=[0,.018+.035*Math.sin(w+2.6),4*s,-5*c,-4*c,-4-4*s,4+3*c,0];P.q=[20,20,14,6,0,0];P.o=onde(w,1,6);return P;},
 broute(t){const k=ss(0,1.2,t),m=Math.max(0,Math.sin(t*5.2)),P=HIP.debout(t);P.c[1]-=.02*k;P.c[5]+=-22*k;P.c[6]+=-16*k;P.c[7]*=.4;P.ma=(1.5+5*m)*k;P.p[0][0]+=.03*k;return P;},
 baille(t){const u=t%5.5,o=ss(.6,1.5,u)*(1-ss(3.6,4.4,u)),P=HIP.debout(t);P.c[0]-=.02*o;P.c[2]+=-3*o;P.c[5]+=20*o;P.c[6]+=44*o;P.ma=Math.max(P.ma,150*o+2*o*Math.sin(t*6));P.c[7]+=18*o*Math.sin(t*.8);return P;}};
// ours brun : plantigrade, marche lourde qui roule des épaules, course, flaire le nez en l'air, creuse d'une patte avant, dort couché, plonge la tête pour un saumon
const OURS={cycle:.48/.64,cycleCourse:.72/.34,
 debout(t){const P=neuve(),s=Math.sin(t*1.4);P.c=[0,.004*s,0,.6*s,0,-2+1.5*Math.sin(t*.7),-3+2*Math.sin(t*.7+.8),5*Math.sin(t*.3)];P.q=[0,0,0,0,0,0];P.o=onde(t,1.2,4);return P;},
 marche(ph){const P=allure(ph,.64,.48,.07,PHASES),w=TAU*ph;for(const f of P.p){f[2]*=.6;f[3]*=.45;}P.c=[0,-.012+.008*Math.sin(2*w),1.0*Math.sin(2*w),-1.2*Math.sin(2*w),1.0*Math.sin(2*w+1),-5+2*Math.sin(2*w+.6),-2-2*Math.sin(2*w+.6),6*Math.sin(w)];P.q=[0,0,0,0,0,0];P.o=onde(w,1,3);return P;},
 course(ph){const P=allure(ph,.34,.72,.13,GALOP),w=TAU*ph,s=Math.sin(w),c=Math.cos(w);for(const f of P.p){f[2]*=.7;f[3]*=.5;}P.c=[0,.012+.04*Math.sin(w+2.6),5*s,-7*c,-5*c,-8-4*s,4+3*c,0];P.q=[0,0,0,0,0,0];P.o=onde(w,1,3);return P;},
 flaire(t){const P=OURS.debout(t),k=ss(0,1,t),r=Math.sin(t*9)*Math.max(0,Math.sin(t*1.3));P.c[5]+=22*k;P.c[6]+=24*k+3*r;P.c[4]+=4*k;return P;},
 creuse(t){const P=OURS.debout(t),u=(t*1.6)%1,k=ss(0,.8,t);P.c[1]-=.03*k;P.c[2]+=3*k;P.c[5]-=14*k;P.c[6]-=16*k;
  const g=u<.45?[.10-.30*(u/.45),0,-6,-10]:[-.20+.30*ss(.45,1,u),.09*Math.sin(Math.PI*(u-.45)/.55),-50*Math.sin(Math.PI*(u-.45)/.55),-35*Math.sin(Math.PI*(u-.45)/.55)];P.p[0]=g.map(v=>v*k);P.p[1][0]+=.02*k;return P;},
 dort(t){const s=Math.sin(t*.9);return fig([0,-.31+.006*s,2,0,-2,-14,-10,0],[0,0,0,0,0,0],[[.12,-.02,80,0],[.08,-.02,80,0],[.30,-.012,82,0],[.26,-.012,82,0]],{abs:1,o:onde(t,.6,2)});},
 peche(t){const u=t%3.2,d=ss(.8,1.15,u)*(1-ss(1.8,2.4,u)),P=OURS.debout(t);P.c[1]-=.02*d;P.c[5]-=30*d;P.c[6]-=36*d;P.c[2]+=4*d;P.p[0][0]+=.06*d;P.p[1][0]+=.06*d;return P;}};
return{HIP,OURS,GIR,LAP,NU,REN,mesurerRepos(T){const A={T,forme:{pied:1,queue:1},elev:[],lon:[],pattes:[]};mesures(A);return A;},poser,creer,neuve,fig,melange,clef,onde,FAIRE,ELE,TROMPE,vers,CYCLE,PHASES,BOND,SOL};}
