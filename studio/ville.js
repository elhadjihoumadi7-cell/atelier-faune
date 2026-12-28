/* La ville : un immeuble par vidéo, sa hauteur = ce qu'elle a rapporté. Construction à gauche du fleuve, Animaux à droite.
   Ville(cadre, {videos, image, calme, choisir, etiquette}) ; aucune donnée n'est écrite ici. */
window.Ville = (cadre, o) => {
  const T = THREE, HMAX = 21, J = [255 / 255, 218 / 255, 50 / 255], L = [164 / 255, 139 / 255, 1], FOND = '#0b0a10'
  const borne = (v, a, b) => Math.min(b, Math.max(a, v)), alea = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
  let r
  try { r = new T.WebGLRenderer({antialias: true, powerPreference: 'high-performance'}) } catch { return null }
  const petit = innerWidth < 861, toile = r.domElement
  r.setPixelRatio(Math.min(devicePixelRatio, petit ? 1.75 : 2)); r.setClearColor(FOND); cadre.prepend(toile)
  toile.tabIndex = 0; toile.setAttribute('role', 'application'); toile.setAttribute('aria-label', 'Ville en 3D. Flèches pour tourner, plus et moins pour zoomer.')
  const scene = new T.Scene, cam = new T.PerspectiveCamera(36, 1, .5, 600), temps = {value: 0}
  const V = o.videos.map((v, i) => ({v, i, f: v.compte[0] === 'c' ? 0 : 1, h: 0, but: 0, vit: 0, retard: 0, w: 1.62 + alea(i) * .38}))
  const BRUIT = 'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}'
  const BRUME = `vec3 brume(vec3 c,vec3 p){float d=distance(cameraPosition,p);return mix(c,vec3(.043,.039,.063),smoothstep(70.,190.,d));}`

  /* terrain : pâtés de 2 × 2 parcelles, les plus grosses vidéos au centre de chaque quartier */
  const pos = n => n * 2.5 + Math.floor(n / 2) * 1.5, QX = 17.5
  const LOTS = [0, 1].map(f => { const l = []; for (let x = 0; x < 13; x++) for (let z = -8; z < 8; z++) { const px = 6.2 + pos(x), pz = pos(z) + .75; l.push([(f ? 1 : -1) * px, pz, Math.hypot(px - QX, pz * 1.05) + alea(x * 31 + z) * 1.6]) } return l.sort((a, b) => a[2] - b[2]) })
  for (const f of [0, 1]) V.filter(b => b.f === f).sort((a, b) => (b.v.gain || 0) - (a.v.gain || 0) || (b.v.vues || 0) - (a.v.vues || 0)).slice(0, LOTS[f].length).forEach((b, i) => { b.x = LOTS[f][i][0]; b.z = LOTS[f][i][1]; b.rang = i })
  const B = V.filter(b => b.x != null), n = B.length

  /* toutes les couvertures dans une seule grande image */
  const grand = !petit && r.capabilities.maxTextureSize >= 8192, tw = grand ? 188 : 126, th = grand ? 338 : 226, W = grand ? 4096 : 2048, cols = Math.floor(W / tw), HA = 2 ** Math.ceil(Math.log2(Math.ceil(n / cols) * th))
  const pl = document.createElement('canvas'); pl.width = W; pl.height = HA; const cx = pl.getContext('2d'), tex = new T.CanvasTexture(pl)
  tex.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); let neuf = false, vivant = true
  B.forEach((b, i) => {
    const x = i % cols * tw, y = Math.floor(i / cols) * th; b.t = [(x + 1) / W, 1 - (y + th - 1) / HA, (tw - 2) / W, (th - 2) / HA]
    cx.fillStyle = b.f ? '#a48bff' : '#ffda32'; cx.fillRect(x, y, tw, th); cx.fillStyle = '#131118'; cx.font = `800 ${tw * .13}px Figtree,sans-serif`
    let l = '', yy = y + tw * .5; for (const m of b.v.titre.split(' ')) { if (cx.measureText(l + m).width > tw * .84 && l) { cx.fillText(l, x + tw * .08, yy); l = ''; yy += tw * .16 } l += m + ' ' } cx.fillText(l, x + tw * .08, yy, tw * .84)
    const u = o.image(b.v); if (!u) return; const im = new Image; im.crossOrigin = 'anonymous'; im.onload = () => { if (vivant) { cx.drawImage(im, x, y, tw, th); neuf = true } }; im.src = u
  })

  /* immeubles : un seul objet répété, fenêtres et affiches dessinées par la carte graphique */
  const boite = new T.BoxGeometry(1, 1, 1); boite.translate(0, .5, 0)
  const g = new T.InstancedBufferGeometry; g.index = boite.index; g.setAttribute('position', boite.attributes.position); g.setAttribute('normal', boite.attributes.normal); g.instanceCount = n
  const attr = (nom, k, f) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * k), k); B.forEach((b, i) => a.set([].concat(f(b, i)), i * k)); g.setAttribute(nom, a); return a }
  attr('iP', 3, b => [b.x, b.z, b.w]); attr('iT', 4, b => b.t); attr('iC', 4, (b, i) => [...(b.f ? L : J), alea(i + 7)]); const aH = attr('iH', 2, () => [0, 0]); aH.setUsage(T.DynamicDrawUsage)
  const mat = new T.ShaderMaterial({extensions: {derivatives: true}, uniforms: {tx: {value: tex}, t: temps},
    vertexShader: `attribute vec3 iP;attribute vec4 iT,iC;attribute vec2 iH;varying vec3 vN,vL,vW;varying vec4 vT,vC;varying vec3 vD;
      void main(){vec3 p=vec3(position.x*iP.z,position.y*iH.x,position.z*iP.z);vL=p;vN=normal;vT=iT;vC=iC;vD=vec3(iP.z,iH);vec3 w=p+vec3(iP.x,0.,iP.y);vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(iH.x<.004?vec3(0.,-9.,0.):w,1.);}`,
    fragmentShader: `uniform sampler2D tx;uniform float t;varying vec3 vN,vL,vW;varying vec4 vT,vC;varying vec3 vD;${BRUIT}${BRUME}
      void main(){float w=vD.x,h=vD.y,sel=vD.z;vec3 c;float jour=.72+.28*max(0.,dot(vN,normalize(vec3(.45,.5,.75))));
        if(vN.y>.5){vec2 q=vL.xz/w+.5;q.y=1.-q.y;vec2 m=abs(q-.5);float bord=step(.455,max(m.x,m.y));vec2 uv=vT.xy+vT.zw*vec2(q.x,.23+q.y*.555);c=mix(texture2D(tx,uv).rgb*.93,vC.rgb*.85,bord);}
        else{float u=abs(vN.x)>.5?-vL.z*sign(vN.x):vL.x*sign(vN.z);u=u/w+.5;float y=vL.y,ha=w*1.7778;
          if(h>ha+.25&&y>h-ha-.06){vec2 q=vec2(u,(y-(h-ha-.06))/ha);c=texture2D(tx,vT.xy+vT.zw*clamp(q,0.,1.)).rgb*(jour*.32+.72);if(y>h-.06)c=vC.rgb;}
          else{vec2 p=vec2(u*w,y)*vec2(5.2,3.6),id=floor(p),f=fract(p);float s=hash(id+floor(vC.a*97.)+vN.xz*13.),e=max(fwidth(p.x),fwidth(p.y));
            float fen=smoothstep(.16,.24,f.x)*smoothstep(.84,.76,f.x)*smoothstep(.2,.28,f.y)*smoothstep(.82,.74,f.y),al=step(.5,s+.05*sin(t*.4+s*40.));
            vec3 lum=mix(vC.rgb,vec3(1.,.93,.8),.45)*(.55+.6*fract(s*7.));vec3 mur=vec3(.105,.095,.15)*jour+vC.rgb*.035;
            c=mix(mur+lum*fen*al,mur+lum*.19,smoothstep(.35,1.1,e));c+=vC.rgb*.42*exp(-y*1.5);}
          float ar=min(u,1.-u)*w;c=mix(vC.rgb*.8,c,smoothstep(0.,.035,ar));}
        c+=sel*vC.rgb*.22;gl_FragColor=vec4(brume(c,vW),1.);}`})
  const imm = new T.Mesh(g, mat); imm.frustumCulled = false; scene.add(imm)

  /* sol, rues, fleuve */
  const sol = new T.Mesh(new T.PlaneGeometry(420, 420), new T.ShaderMaterial({extensions: {derivatives: true}, uniforms: {t: temps},
    vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `uniform float t;varying vec3 vW;${BRUIT}${BRUME}
      float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 J=vec3(1.,.855,.196),L=vec3(.643,.545,1.),q=vW.x<0.?J:L;float bx=abs(vW.x);vec3 c;
        if(bx<4.1){float v=bruit(vec2(vW.x*1.3+sin(vW.z*.7+t*.5)*.25,vW.z*.42-t*.22)),k=bruit(vec2(vW.x*7.,vW.z*1.1+t*.7));c=vec3(.03,.045,.1)+vec3(.05,.08,.17)*v;c+=J*.5*smoothstep(1.2,-4.1,vW.x)*pow(k,3.5)+L*.55*smoothstep(-1.2,4.1,vW.x)*pow(k,3.5);c+=q*.5*smoothstep(.16,0.,abs(bx-4.02));}
        else{float x=bx-6.2+1.25,z=vW.z-.75+1.25,mx=mod(x,6.5),mz=mod(z,6.5),rx=smoothstep(4.95,5.05,mx),rz=smoothstep(4.95,5.05,mz),rue=max(rx,rz);
          c=mix(vec3(.082,.074,.115),vec3(.05,.046,.072),rue);float e=fwidth(vW.x)+fwidth(vW.z);
          float tr=max(rx*smoothstep(.05+e,.02,abs(mx-5.75))*step(.5,fract(vW.z*.8)),rz*smoothstep(.05+e,.02,abs(mz-5.75))*step(.5,fract(vW.x*.8)));c+=tr*.32*(1.-rx*rz);
          vec2 lp=vec2(abs(mx-5.),mod(z,3.25)-1.6),l2=vec2(mod(x,3.25)-1.6,abs(mz-5.));c+=q*.34*rue*(exp(-dot(lp,lp)*2.4)+exp(-dot(l2,l2)*2.4));
          c+=q*.05*exp(-length(vec2(bx-21.,vW.z))*.06);}
        float loin=length(vec2(max(0.,bx-37.),max(0.,abs(vW.z)-25.)));c=mix(c,vec3(.043,.039,.063),smoothstep(0.,16.,loin));gl_FragColor=vec4(brume(c,vW),1.);}`}))
  sol.rotation.x = -Math.PI / 2; scene.add(sol)
  const ciel = new T.Mesh(new T.SphereGeometry(280, 32, 16), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;${BRUIT}void main(){vec3 n=normalize(d);float h=max(0.,n.y);vec3 c=vec3(.043,.039,.063);c+=mix(vec3(1.,.8,.2),vec3(.6,.5,1.),smoothstep(-.5,.5,n.x))*.17*exp(-h*7.)*smoothstep(-.01,.06,n.y);vec2 g=vec2(atan(n.z,n.x)*70.,n.y*90.);float s=hash(floor(g));c+=step(.992,s)*smoothstep(.45,.05,length(fract(g)-.5))*smoothstep(.06,.4,h)*.7;gl_FragColor=vec4(c,1.);}`}))
  scene.add(ciel)

  /* parcs : des arbres sur les parcelles libres */
  scene.fog = new T.Fog(FOND, 70, 190); scene.add(new T.HemisphereLight('#8f86c8', '#15121f', .75)); const lune = new T.DirectionalLight('#fff0cf', .75); lune.position.set(9, 12, 14); scene.add(lune)
  const verts = [], O = new T.Object3D; for (const f of [0, 1]) LOTS[f].slice(B.filter(b => b.f === f).length).forEach((l, i) => { for (let k = 0; k < (petit ? 3 : 6); k++) { const s = i * 7 + k * 3 + f * 900; if (alea(s) > 1.25 - l[2] / 45) continue; verts.push([l[0] + (alea(s + 1) - .5) * 2, l[1] + (alea(s + 2) - .5) * 2, .45 + alea(s + 4) * .45, alea(s + 5)]) } })
  const arbres = new T.InstancedMesh(new T.IcosahedronGeometry(.5, 1), new T.MeshPhongMaterial({flatShading: true, shininess: 0}), verts.length), tinte = new T.Color
  verts.forEach(([x, z, s, a], i) => { O.position.set(x, s * .62, z); O.rotation.y = a * 6; O.scale.set(s, s * (1.15 + a * .5), s); O.updateMatrix(); arbres.setMatrixAt(i, O.matrix); arbres.setColorAt(i, tinte.setHSL(.36 + a * .1, .42, .2 + a * .1)) }); arbres.frustumCulled = false; scene.add(arbres)

  /* pont suspendu, deux ponts simples */
  const uni = c => new T.MeshBasicMaterial({color: c}), bloc = (x, y, z, a, b, c, m) => { const k = new T.Mesh(boite, m); k.position.set(x, y, z); k.scale.set(a, b, c); scene.add(k); return k }
  const acier = uni('#3a3550'), clair = uni('#f8f6ff'); for (const z of [-14.25, 5.25, 18.25]) bloc(0, .12, z, 10.6, .14, 1.5, acier)
  for (const s of [-1, 1]) for (const x of [-2.7, 2.7]) bloc(x, 0, 5.25 + s * .8, .22, 4.4, .22, acier)
  const cab = []; for (const s of [-1, 1]) { const y = x => Math.abs(x) < 2.7 ? .7 + 3.6 * (x / 2.7) ** 2 : 4.3 - 4.1 * (Math.abs(x) - 2.7) / 2.6; for (let x = -5.3; x < 5.29; x += .265) { cab.push(x, y(x), 5.25 + s * .8, x + .265, y(x + .265), 5.25 + s * .8, x, y(x), 5.25 + s * .8, x, .2, 5.25 + s * .8) } }
  const gc = new T.BufferGeometry; gc.setAttribute('position', new T.Float32BufferAttribute(cab, 3)); scene.add(new T.LineSegments(gc, new T.LineBasicMaterial({color: '#ffda32', transparent: true, opacity: .75})))

  /* phares des voitures : des points qui roulent dans les rues */
  const nv = petit ? 220 : 460, vo = new Float32Array(nv * 4), sens = new Float32Array(nv)
  for (let i = 0; i < nv; i++) { const dx = i % 2, f = alea(i) < .5 ? -1 : 1, k = Math.floor(alea(i + 50) * (dx ? 8 : 6)); vo.set([dx, dx ? (k - 4) * 6.5 + 5.25 : f * (k * 6.5 + 10.7), alea(i + 99) * 80, 2 + alea(i + 3) * 3], i * 4); sens[i] = alea(i + 12) < .5 ? -1 : 1 }
  const gv = new T.BufferGeometry; gv.setAttribute('position', new T.BufferAttribute(new Float32Array(nv * 3), 3)); gv.setAttribute('a', new T.BufferAttribute(vo, 4)); gv.setAttribute('s', new T.BufferAttribute(sens, 1))
  const voit = new T.Points(gv, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: temps, e: {value: 1}},
    vertexShader: `attribute vec4 a;attribute float s;uniform float t,e;varying vec3 c;varying float o;void main(){float L=a.x>.5?80.:58.,v=mod(a.z+t*a.w,L)-L*.5;v*=s;float d=s*.3;vec3 p=a.x>.5?vec3(v,.22,a.y+d):vec3(a.y+d,.12,v);bool pont=abs(a.y-5.25)<.1||abs(a.y+14.25)<.1||abs(a.y-18.25)<.1;o=smoothstep(L*.5,L*.42,abs(v))*(a.x>.5&&abs(v)<5.&&!pont?0.:1.);vec4 m=viewMatrix*vec4(p,1.);vec3 vers=normalize(cameraPosition-p);float av=a.x>.5?vers.x*s:vers.z*s;c=mix(vec3(1.,.16,.12),vec3(1.,.95,.82),step(0.,av));gl_PointSize=min(13.,e*.34/-m.z);gl_Position=projectionMatrix*m;}`,
    fragmentShader: 'varying vec3 c;varying float o;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.0,d)*o*1.5,1.);}'}))
  voit.frustumCulled = false; scene.add(voit)

  /* grues : gains pas encore relevés */
  const jau = uni('#ffda32'), blanc = uni('#cfc9e0'), chant = B.filter(b => b.v.gain == null), grue = [[0, 0, 0, .09, 2.5, .09], [.42, 2.35, 0, 1.75, .08, .08], [-.4, 2.05, 0, .26, .3, .2], [1.05, 1.35, 0, .02, 1.02, .02]].map((d, i) => { const m = new T.InstancedMesh(boite, i === 2 ? blanc : jau, Math.max(1, chant.length)); m.count = chant.length; m.d = d; m.frustumCulled = false; scene.add(m); return m }), M = new T.Object3D

  /* noms des quartiers peints au sol */
  const peint = (t, x, c) => { const k = document.createElement('canvas'); k.width = 1024; k.height = 160; const q = k.getContext('2d'); q.font = '900 150px Figtree,sans-serif'; q.fillStyle = c; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, 512, 88, 1010); const m = new T.Mesh(new T.PlaneGeometry(24, 3.75), new T.MeshBasicMaterial({map: new T.CanvasTexture(k), transparent: true, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.set(x, .03, 27.4); scene.add(m) }
  peint('Construction', -QX - 1, '#ffda32'); peint('Animaux', QX + 1, '#a48bff')
  /* faisceau au-dessus de l'immeuble choisi */
  const fais = new T.Mesh(new T.CylinderGeometry(.5, 1.1, 60, 24, 1, true).translate(0, 30, 0), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {c: {value: new T.Vector3}, o: {value: 0}}, vertexShader: 'varying float y,b;void main(){y=uv.y;b=pow(abs(normalize(normalMatrix*normal).z),2.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float o;varying float y,b;void main(){gl_FragColor=vec4(c*b*o*.34*pow(1.-y,2.2),1.);}'}))
  scene.add(fais)

  /* caméra : elle rejoint toujours son but en douceur, on peut la reprendre à tout moment */
  const LOIN = () => cam.aspect < 1 ? {x: -2, y: 6.5, z: 0, a: 1.32, e: .64, d: 92} : {x: 0, y: 6.6, z: 0, a: .45, e: .36, d: 72}, but = LOIN(), c = {x: 0, y: 0, z: 0, a: 1.7, e: 1.15, d: 150}
  let choisi = -1, survol = -1, repos = 0, mesure = 'gain', filtre = '', jour = '', tour = null, base = performance.now(), avant = base, der = 0, etq = [], etqCle = '', haut = null
  const visible = b => (!filtre || b.v.compte === filtre) && (!jour || (b.v.jour || '') <= jour), rangs = () => B.filter(visible).sort((a, b) => (b.v[mesure] || 0) - (a.v[mesure] || 0))
  const viser = anime => { const mx = Math.max(...B.map(b => b.v[mesure] || 0), .01); B.forEach(b => { const h = visible(b) ? .34 + (b.v[mesure] || 0) / mx * HMAX : 0; if (h !== b.but) { b.but = h; b.retard = anime ? performance.now() + (h ? Math.min(b.rang, 90) * 16 : 0) : 0 } }); etiq() }
  const etiq = () => { const l = rangs().filter(b => b.v[mesure] > 0).slice(0, petit ? 3 : 6), cle = mesure + l.map(b => b.i); if (cle === etqCle) return; etqCle = cle; etq.forEach(e => e.el.remove()); etq = l.map((b, i) => { const el = document.createElement('button'); el.className = 'et ' + (b.f ? 'a' : 'c'); el.setAttribute('data-off', ''); el.innerHTML = o.etiquette(b.v, mesure, i); el.onclick = () => { finTour(); aller(b.i) }; cadre.append(el); return {b, el} }) }
  const aller = i => { const b = B.find(x => x.i === i); if (!b) return; choisi = b.i; const h = Math.max(b.but, .4); Object.assign(but, {x: b.x, z: b.z, y: h < 3.4 ? h * .7 : h - 1.75, e: h < 3.4 ? .72 : .2, d: h < 3.4 ? 9.5 : 10.5, a: Math.round((c.a - .4) / (Math.PI / 2)) * Math.PI / 2 + .42}); if (cam.aspect < 1) but.d *= 1.6; if (h >= 3.4 && o.panneau && cam.aspect < 1) but.y -= 1; o.choisir(b.v, rangs().indexOf(b) + 1, mesure); repos = 0 }
  const recule = () => { choisi = -1; Object.assign(but, LOIN(), {a: c.a}); o.choisir(null) }
  const finTour = () => { if (tour) { clearTimeout(tour); tour = null; o.visite?.(false) } }
  const visite = () => { if (tour) return finTour(); const l = rangs().slice(0, 8); let k = 0; if (!l.length) return; o.visite?.(true); const pas = () => { if (k === l.length) { finTour(); return recule() } aller(l[k++].i); tour = setTimeout(pas, 4300) }; tour = 1; pas() }

  /* gestes */
  const doigts = new Map; let bouge = 0, ecart = 0, vit = 0
  const pick = e => { const q = toile.getBoundingClientRect(), ray = new T.Raycaster; ray.setFromCamera({x: (e.clientX - q.left) / q.width * 2 - 1, y: 1 - (e.clientY - q.top) / q.height * 2}, cam); let m = 1e9, s = -1; const p = new T.Vector3, bx = new T.Box3; for (const b of B) { if (b.h < .05) continue; bx.min.set(b.x - b.w / 2, 0, b.z - b.w / 2); bx.max.set(b.x + b.w / 2, b.h, b.z + b.w / 2); if (ray.ray.intersectBox(bx, p)) { const d = p.distanceToSquared(ray.ray.origin); if (d < m) { m = d; s = b.i } } } return s }
  const zoom = k => { but.d = borne(but.d * k, 6, cam.aspect < 1 ? 150 : 115); repos = 0 }
  toile.addEventListener('pointerdown', e => { toile.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) bouge = 0; ecart = 0; vit = 0; finTour() })
  toile.addEventListener('pointermove', e => {
    const d = doigts.get(e.pointerId)
    if (!d) { if (e.pointerType === 'mouse') { const s = pick(e); if (s !== survol) { survol = s; toile.style.cursor = s < 0 ? 'grab' : 'pointer' } o.survoler?.(s < 0 ? null : B.find(b => b.i === s).v, e) } return }
    const dx = e.clientX - d[0], dy = e.clientY - d[1]; bouge += Math.abs(dx) + Math.abs(dy); doigts.set(e.pointerId, [e.clientX, e.clientY]); repos = 0; o.survoler?.(null)
    if (doigts.size === 2) { const [p, q] = [...doigts.values()], l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (ecart) zoom(ecart / l); ecart = l; return }
    if (e.buttons === 2 || e.shiftKey) { const k = c.d * .0011; but.x = borne(but.x - (Math.cos(c.a) * dx + Math.sin(c.a) * dy) * k, -40, 40); but.z = borne(but.z + (Math.sin(c.a) * dx - Math.cos(c.a) * dy) * k, -30, 30); return }
    but.a -= dx * .0055; c.a -= dx * .0028; vit = -dx * .0055; but.e = borne(but.e + dy * .004, .09, 1.35) })
  const leve = e => { if (!doigts.delete(e.pointerId)) return; if (e.type === 'pointerup' && bouge < 8) { const s = pick(e); s < 0 ? choisi >= 0 && recule() : aller(s) } else if (!doigts.size) but.a += vit * 9 }
  toile.addEventListener('pointerup', leve); toile.addEventListener('pointercancel', leve); toile.addEventListener('pointerleave', () => { survol = -1; o.survoler?.(null) }); toile.addEventListener('contextmenu', e => e.preventDefault())
  toile.addEventListener('wheel', e => { e.preventDefault(); finTour(); zoom(Math.exp(borne(e.deltaY, -120, 120) * .0016)) }, {passive: false})
  toile.addEventListener('keydown', e => { const k = {ArrowLeft: () => but.a -= .25, ArrowRight: () => but.a += .25, ArrowUp: () => but.e = borne(but.e + .12, .09, 1.35), ArrowDown: () => but.e = borne(but.e - .12, .09, 1.35), '+': () => zoom(.8), '=': () => zoom(.8), '-': () => zoom(1.25), Escape: recule}[e.key]; if (k) { e.preventDefault(); repos = 0; finTour(); k() } })

  const taille = () => { const w = cadre.clientWidth, h = cadre.clientHeight; if (!w || !h) return; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); voit.material.uniforms.e.value = h * r.getPixelRatio(); if (haut !== (haut = cam.aspect < 1) && choisi < 0) Object.assign(but, LOIN()) }
  const ro = new ResizeObserver(taille); ro.observe(cadre); taille()
  const pr = new T.Vector3
  const image = t => {
    if (!vivant) return; const dt = Math.min(.05, Math.max(0, (t - avant) / 1000)); avant = t; temps.value = o.calme ? 0 : (t - base) / 1000; repos += dt
    if (!o.calme && !doigts.size && (repos > 2.5 || tour)) but.a += dt * (choisi >= 0 ? .1 : .035)
    const k = o.calme ? 1 : 1 - Math.exp(-dt * (choisi >= 0 || tour ? 2.6 : 3.4)); for (const q in c) c[q] += (but[q] - c[q]) * (q === 'a' || q === 'e' ? Math.min(1, k * 1.25) : k)
    let change = false; B.forEach((b, i) => { const s = b.i === choisi ? 1 : b.i === survol ? .8 : 0; if (b.sel !== s) { b.sel = s; aH.array[i * 2 + 1] = s; change = true } if ((b.h === b.but && !b.vit) || t < b.retard) return; if (o.calme) { b.h = b.but; b.vit = 0 } else { b.vit += ((b.but - b.h) * 46 - b.vit * 9.5) * dt; b.h = Math.max(0, b.h + b.vit * dt); if (Math.abs(b.but - b.h) < .002 && Math.abs(b.vit) < .01) { b.h = b.but; b.vit = 0 } } aH.array[i * 2] = b.h; change = true }); if (change) aH.needsUpdate = true
    if (chant.length) { for (const m of grue) { chant.forEach((b, i) => { const s = mesure === 'gain' ? borne(b.h / .34, 0, 1) : 0, a = b.i * 2.4 + Math.sin(temps.value * .25 + b.i) * .7, [x, y, z, l, h, p] = m.d; M.position.set(b.x + b.w * .28 + Math.cos(a) * x * s, y * s, b.z - b.w * .28 - Math.sin(a) * x * s); M.rotation.y = a; M.scale.set(l * s || 1e-4, h * s || 1e-4, p * s || 1e-4); M.updateMatrix(); m.setMatrixAt(i, M.matrix) }); m.instanceMatrix.needsUpdate = true } }
    const sel = B.find(b => b.i === choisi), fu = fais.material.uniforms; fu.o.value += ((sel ? 1 : 0) - fu.o.value) * k; if (sel) { fais.position.set(sel.x, sel.h, sel.z); fu.c.value.set(...(sel.f ? L : J)) }
    if (neuf && t - der > 450) { tex.needsUpdate = true; neuf = false; der = t }
    cam.position.set(c.x + Math.sin(c.a) * Math.cos(c.e) * c.d, Math.max(.6, c.y + Math.sin(c.e) * c.d), c.z + Math.cos(c.a) * Math.cos(c.e) * c.d); cam.lookAt(c.x, c.y, c.z); r.render(scene, cam)
    const w = cadre.clientWidth, h = cadre.clientHeight, pris = []; for (const {b, el} of etq) { pr.set(b.x, b.h + .5, b.z).project(cam); const x = (pr.x + 1) / 2 * w, y = (1 - pr.y) / 2 * h, vu = pr.z < 1 && choisi < 0 && b.h > b.but * .7 && x > 50 && x < w - 50 && y > (petit ? 84 : 96) && !pris.some(q => Math.abs(q[0] - x) < 110 && Math.abs(q[1] - y) < 40); if (vu) pris.push([x, y]); el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; el.toggleAttribute('data-off', !vu); el.tabIndex = vu ? 0 : -1 }
  }
  r.setAnimationLoop(image); viser(!o.calme)
  return {
    mesurer(m) { mesure = m; choisi = -1; recule(); viser(true) }, filtrer(f) { filtre = f; recule(); viser(true) }, dater(j) { jour = j; if (choisi >= 0) recule(); viser(false) },
    aller, voisin(d) { finTour(); const l = rangs(), i = l.findIndex(b => b.i === choisi); aller(l[(i + d + l.length) % l.length].i) }, recule() { finTour(); recule() }, visite, zoom,
    compte: () => B.filter(visible).length, etat: () => ({n, choisi, d: c.d, hauteurs: B.map(b => b.h), appels: r.info.render.calls}),
    ecran: i => { const b = B.find(x => x.i === i); pr.set(b.x, b.h * .8, b.z).project(cam); const q = toile.getBoundingClientRect(); return [q.left + (pr.x + 1) / 2 * q.width, q.top + (1 - pr.y) / 2 * q.height] },
    arret() { vivant = false; finTour(); r.setAnimationLoop(null); ro.disconnect(); etq.forEach(e => e.el.remove()); scene.traverse(x => { x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.dispose() }); tex.dispose(); r.dispose(); r.forceContextLoss(); toile.remove() },
  }
}
