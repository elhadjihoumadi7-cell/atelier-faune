// Mise à jour par captures TikTok : texte lu dans l'appareil (Tesseract, dossier lire/), puis chiffres. Aucune photo ne quitte le téléphone.
// node photos.test.cjs : vérifie la lecture et le calcul des jours
const Photos = (() => {
  const MOIS = ['jan', 'fev', 'mar', 'avr', 'mai', 'juin', 'juil', 'aou', 'sep', 'oct', 'nov', 'dec']
  const plat = s => (s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const net = s => plat(s).replace(/[^a-z0-9]/g, '')
  // TikTok écrit toujours deux décimales : un point oublié se rattrape (1115 = 11,15), un chiffre oublié (0.9) est refusé
  const euros = s => { const x = String(s).replace(/[.,]+$/, ''), n = x.replace(/\D/g, ''); return n.length > 2 && (!/[.,]/.test(x) || /[.,]\d\d$/.test(x)) ? +n / 100 : null }
  const jourDe = s => { const m = plat(s).match(/(\d{1,2})\s*(jan|fev|mar|avr|mai|juin|juil|aou|sep|oct|nov|dec)[a-z]*\.?\s*(20\d\d)/); return m && +m[1] > 0 && +m[1] < 32 ? `${m[3]}-${String(MOIS.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}` : null }
  const nombre = s => { const m = String(s).replace(/\s/g, '').match(/^([\d.,]+)([KM]?)$/i); if (!m) return null; const x = parseFloat(m[1].replace(',', '.')); return m[2] ? Math.round(x * (/k/i.test(m[2]) ? 1e3 : 1e6)) : +m[1].replace(/\D/g, '') }
  const r2 = x => Math.round(x * 100) / 100
  const M = '[€$£]\\s?(\\d[\\d.,]*)'

  // écran « Performances » ou « Récompenses estimées »
  function resume(L) {
    const p = L.map(plat), prends = (mot, k = 0) => { const l = L.filter((x, i) => p[i].includes(mot))[k]; const m = l?.match(new RegExp(M)); return m ? euros(m[1]) : null }
    const std = prends('recompense standard'), sup = prends('recompense suppl') ?? 0
    const per = L.find(x => /20\d\d\s*[-–—]\s*\d/.test(x)), date = per && jourDe(per.split(/\s[-–—]\s/).at(-1))
    if (std == null || !date) return null
    const createurs = r2(std + sup), iTitre = p.findIndex(x => /recompenses (de createurs|estimees)/.test(x) && /20\d\d/.test(x))
    const estimees = iTitre >= 0 && p[iTitre].includes('estimees'), grand = euros((L[iTitre + 1] || '').match(/\d[\d.,]*/)?.[0] ?? '')
    const rest = euros(L.find((x, i) => p[i].includes('incluent'))?.match(new RegExp(M))?.[1] ?? ''), activite = prends('incitation')
    const total = estimees ? r2(createurs + (rest || 0) + (activite || 0)) : createurs
    // la bulle du graphique répète le jour, avec son détail ; il faut au moins deux accords pour dire « vérifié »
    const court = plat(per.split(/\s[-–—]\s/).at(-1)).match(/^\D*(\d{1,2})\s*[a-z]+/), bulle = L.filter((x, i) => court && new RegExp('(^|\\D)' + court[1] + '\\s*[a-z]{3,4}\\b').test(p[i]) && new RegExp(M).test(x) && !/20\d\d/.test(x)).map(x => euros(x.match(new RegExp(M + '\\s*[^\\d]*$'))?.[1] ?? '')).filter(x => x != null)
    const s2 = prends('recompense standard', 1), u2 = prends('recompense suppl', 1), detail = s2 != null ? r2(s2 + (u2 || 0)) : null
    const entete = euros((L[iTitre + 1] || '').replace(/\([^)]*\)?.*$/, '').trim().split(/\s+/).slice(1).join(' ').match(/\d[\d.,]*/)?.[0] ?? '')
    const jour = detail ?? bulle[0] ?? entete, calc = L.map(x => x.match(new RegExp(`^\\W*[€$£]\\s?[\\d.,]+\\s+${M}\\s+([\\d.,]+\\s?[KM]?)$`, 'i'))).find(Boolean)
    return {type: 'resume', date, devise: L.some(x => /\$\s?\d/.test(x)) ? '$' : '€', createurs, total, estimees, sup, jour, rpm: calc ? euros(calc[1]) : null, vues: calc ? nombre(calc[2]) : null, sur: grand === total && jour != null && [detail, bulle[0], entete].filter(x => x === jour).length > 1}
  }

  // liste des vidéos : titre, date, puis montant et RPM
  function liste(L) {
    const V = []; let titre = '', maj = null
    for (let i = 0; i < L.length; i++) {
      const p = plat(L[i])
      const d = jourDe(L[i].replace(/^\D+/, ''))
      if (d) { const t = (L[i - 1] || ''); V.push({titre: t.replace(/[.…]+$/, '').trim(), date: d}); continue }
      const m = L[i].match(new RegExp(M + '\\s+' + M)), v = V.at(-1)
      if (m && v && v.total == null) { v.total = euros(m[1]); v.rpm = euros(m[2]); if (v.rpm == null) v.total = null }
    }
    return V.length ? {type: 'liste', videos: V.filter(v => v.total != null && net(v.titre).length > 2)} : null
  }
  const lireTexte = t => {
    const L = t.split('\n').map(x => x.trim()).filter(Boolean), maj = L.find(x => /mise a jour/.test(plat(x)))
    const r = resume(L) || liste(L); if (!r) return {type: 'autre'}
    if (r.type === 'liste') { const an = r.videos[0]?.date.slice(0, 4); r.date = maj && an ? jourDe(maj.replace(/.*jour\s*:?/i, '').replace(/[^\p{L}\d]+$/u, '') + ' ' + an) : null }
    return r
  }

  // vidéo du Studio dont la description commence par le titre lu, à un jour près
  const trouver = (v, fiches) => {
    const pres = f => f.jour && Math.abs(new Date(f.jour) - new Date(v.date)) <= 864e5, mots = v.titre.split(/\s+/)
    // la vignette laisse parfois un ou deux faux mots devant le titre
    const essais = [0, 1, 2].map(k => net(mots.slice(k).join(' '))).filter((t, k) => !k || t.length > 14)
    const ecart = (t, d) => { let n = 0; for (let i = 0; i < t.length; i++) if (t[i] !== d[i]) n++; return n / Math.max(t.length, 1) }
    const C = fiches.filter(f => pres(f) && f.desc).map(f => ({f, e: Math.min(...essais.map((t, k) => ecart(t, net(f.desc)) + k / 100))})).sort((a, b) => a.e - b.e || (a.f.jour === v.date ? -1 : 1))
    return C[0]?.e <= .13 && !(C[1]?.e === C[0].e && C[1].f.jour === C[0].f.jour) ? C[0].f : null
  }

  // compte probable d'un écran sans nom : celui dont le total déjà connu, plus le gain du jour, tombe le plus près
  const deviner = (r, g, CK) => {
    const m = r.date.slice(0, 7) === g?.id
    return CK.filter(c => r.devise !== '$' || c === 'c3').map(c => { const A = m ? r.estimees ? g.comptes?.[c] || 0 : g.admissibles?.[c]?.g ?? g.comptes?.[c] ?? 0 : 0, av = r.estimees ? r.total : r.createurs, der = m ? g.vus?.[c] || g.maj : '', base = der === r.date ? av : av - (r.jour || 0); return {c, e: Math.abs(base - A) / Math.max(A, base, 1)} }).sort((a, b) => a.e - b.e)[0]?.c
  }

  // ajoute un écran « résumé » au mois ; les jours sautés se partagent l'écart et sont marqués estimés
  function appliquer(g, c, r, taux = 1) {
    const n = +r.date.slice(8), x = v => r2((v || 0) * taux), comptes = {...g.comptes}, adm = {...g.admissibles}, jours = (g.jours || []).map(o => ({...o})), der = g.vus?.[c] || (g.comptes?.[c] != null ? g.maj : null), nd = der ? +der.slice(8) : 0
    if (nd > n) return null
    const cr0 = adm[c]?.g ?? comptes[c] ?? 0, avant = comptes[c] || 0, T = r.estimees ? x(r.total) : r2(avant - cr0 + x(r.createurs))
    while (jours.length < n) jours.push({})
    const j = x(r.jour), reste = r2(T - avant - (j - (jours[n - 1][c] || 0))), trous = Array.from({length: Math.max(0, n - 1 - nd)}, (_, i) => nd + i)
    jours[n - 1][c] = j
    if (trous.length) for (const i of trous) { jours[i][c] = r2(Math.max(0, reste) / trous.length); if (reste > .5) jours[i].e = true }
    else if (nd && n > 1 && jours[n - 2][c] != null) jours[n - 2][c] = r2(Math.max(0, jours[n - 2][c] + reste)) // petite correction de TikTok sur la veille
    comptes[c] = T
    if (r.vues != null && r.rpm != null) adm[c] = {g: x(r.createurs), r: r2(r.rpm * taux), v: r.vues, au: r.date, s: x(r.sup)}
    else adm[c] = {...adm[c], g: x(r.createurs), s: x(r.sup)}
    return {comptes, jours, admissibles: adm, vus: {...Object.fromEntries(Object.keys(comptes).map(k => [k, g.maj || r.date])), ...g.vus, [c]: r.date}, maj: [g.maj || '', r.date].sort().at(-1)}
  }

  let lecteur
  const outil = () => lecteur ||= (async () => {
    if (!window.Tesseract) await new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'lire/tesseract.min.js'; s.onload = ok; s.onerror = non; document.head.append(s) })
    const ici = new URL('lire/', location.href.split('#')[0]).href
    return Tesseract.createWorker('eng', 1, {workerPath: ici + 'worker.min.js', corePath: ici + 'tesseract-core-simd-lstm.wasm.js', langPath: ici})
  })().catch(e => { lecteur = null; throw e })
  async function lire(fichier) {
    const w = await outil(), im = await createImageBitmap(fichier), k = Math.min(1, 1000 / im.width), z = document.createElement('canvas')
    const passe = async x0 => { z.width = Math.round((im.width - im.width * x0) * k); z.height = Math.round(im.height * k); const c = z.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, z.width, z.height); c.drawImage(im, im.width * x0, 0, im.width * (1 - x0), im.height, 0, 0, z.width, z.height); return (await w.recognize(z)).data.text }
    const t = await passe(0); let r = lireTexte(t)
    if (r.type === 'liste') { const s = lireTexte(await passe(.265)); if (s.type === 'liste' && s.videos.length >= r.videos.length) r = {...s, date: r.date || s.date} } // sans les vignettes, les titres se lisent mieux
    im.close(); return r
  }
  return {lireTexte, trouver, deviner, appliquer, lire, jourDe}
})()
if (typeof module !== 'undefined') module.exports = Photos
