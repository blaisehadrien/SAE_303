'use strict';
/* =====================================================================
   Fortnite en chiffres : script principal (SAE 3.03)
   1. Constantes   2. Données   3. Panneau de détail   4. Graphiques
   5. Waffle   6. Chiffres clés   7. Menu   8. Démarrage
   ===================================================================== */

/* ---------- 1. Constantes et outils ---------- */
const $ = id => document.getElementById(id);
const C = { y:'#ffe94d', c:'#35e0ff', p:'#ff5fcf', g:'#7dff9b', v:'#7a3bff', grid:'#ffffff1a' };
const reduit  = matchMedia('(prefers-reduced-motion: reduce)').matches; // animations coupées
const tactile = matchMedia('(hover: none)').matches;                     // pas de survol : on clique/touche
const petit   = matchMedia('(max-width: 560px)').matches;                // petit écran : graphique allégé
// Formate un nombre à la française (virgule décimale, espace des milliers)
const fr = (n, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits:d, minimumFractionDigits:d });
// Événement repère affiché dans le détail de l'année correspondante
const EVENEMENT = { annee:2020, texte:'Août 2020 : Fortnite est retiré de l’App Store et Epic attaque Apple en justice.' };

const REG = {};   // registre des graphiques : REG[id] = { chart, sel }
let S = {};       // séries préparées pour chaque graphique

/* ---------- 2. Données : préparation (les données brutes sont dans data/fortnite.js) ---------- */
// Transforme le JSON brut en séries {l: libellés, v: valeurs, ...} prêtes à tracer
function preparer(d) {
  const col = (arr, k) => arr.map(x => x[k]);
  const parAnnee = (arr, k) => Object.fromEntries(arr.map(x => [x.Year, x[k]]));
  const rev = parAnnee(d.revenus, 'Revenue ($bn)');
  const ins = parAnnee(d.inscrits, 'Users (mm)');
  const act = parAnnee(d.actifs, 'Users (mm)');
  const ans = col(d.actifs, 'Year');
  return {
    rev:   { titre:'Revenus annuels', l:col(d.revenus,'Year'), v:col(d.revenus,'Revenue ($bn)'), u:' Md$', d:1, t:1, sum:1, ev:1, col:C.p, type:'bar', y:'Milliards de $' },
    users: { titre:'Joueurs inscrits', l:col(d.inscrits,'Year'), v:col(d.inscrits,'Users (mm)'), u:' M', d:0, t:1, ev:1, col:C.c, type:'line', y:'Millions' },
    mau:   { titre:'Joueurs actifs par mois', l:ans, v:col(d.actifs,'Users (mm)'), u:' M', d:0, t:1, ev:1, col:C.c, type:'line', y:'Millions' },
    // Ratio calculé : joueurs actifs par mois ÷ joueurs inscrits
    ratio: { titre:'Part des inscrits actifs dans le mois', l:ans, v:ans.map(y => act[y] / ins[y] * 100), u:' %', d:1, t:1, col:C.y, sel:'#ffffff', type:'line', y:'% des inscrits' },
    // Ratio calculé : revenus annuels ÷ joueurs actifs par mois (Md$ × 1000 / M = $)
    rpp:   { titre:'Revenu par joueur actif', l:ans, v:ans.map(y => rev[y] * 1000 / act[y]), u:' $', d:0, t:1, col:C.y, sel:'#ffffff', type:'bar', y:'$ par joueur actif' },
    age:   { titre:'Répartition des joueurs par âge', l:col(d.ages,'Age'), v:col(d.ages,'Percentage of users'), u:' %', d:1, cum:1, col:C.g, type:'bar', h:1 },
    hours: { titre:'Heures regardées sur Twitch', l:col(d.heures,'Year'), v:col(d.heures,'Hours watched (mm)'), u:' M h', d:0, t:1, sum:1, ev:1, col:'#a98bff', type:'bar', y:'Millions d’heures' }
  };
}

/* ---------- 3. Panneau de détail (apparaît au clic) ---------- */
// Petite explosion sobre de carrés jaunes à l'endroit du clic
function burst(x, y) {
  if (reduit) return;
  for (let k = 0; k < 8; k++) {
    const e = document.createElement('i'); e.className = 'pt';
    e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.appendChild(e);
    const a = k / 8 * 6.28, r = 36 + Math.random() * 30;
    e.animate([{ transform:'translate(0,0) scale(1)', opacity:1 },
               { transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px) scale(.2)`, opacity:0 }],
              { duration:550, easing:'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => e.remove();
  }
}

// Affiche le panneau en relançant l'animation "squish"
function pop(el, html) {
  el.className = 'detail'; el.innerHTML = html;
  void el.offsetWidth;                       // force le navigateur à relancer l'animation
  el.className = 'detail on';
}

// Construit le contenu du panneau pour la valeur i de la série id
function show(id, i) {
  const s = S[id], v = s.v[i], tot = s.v.reduce((a, b) => a + b), max = Math.max(...s.v);
  const rang = [...s.v].sort((a, b) => b - a).indexOf(v) + 1;
  let ch = '';
  if (s.t && i > 0) {                        // évolution par rapport à l'année précédente
    const p = (v - s.v[i-1]) / s.v[i-1] * 100;
    ch += `<span class="chip ${p >= 0 ? 'up' : 'dn'}">${p >= 0 ? '+' : ''}${fr(p,1)} % vs ${s.l[i-1]}</span>`;
  }
  ch += `<span class="chip">${rang === 1 ? 'meilleur score, ' : ''}rang ${rang} sur ${s.v.length}</span>`;
  if (rang > 1) ch += `<span class="chip">${fr(v / max * 100)} % du maximum</span>`;
  if (s.sum) ch += `<span class="chip">${fr(v / tot * 100,1)} % du cumul (${fr(tot,s.d)}${s.u})</span>`;
  if (s.cum) ch += `<span class="chip">≈ ${fr(v)} joueurs sur 100</span><span class="chip">cumul ${fr(s.v.slice(0,i+1).reduce((a,b)=>a+b),1)} %</span>`;
  if (id === 'users' && i > 0) ch += `<span class="chip">× ${fr(v / s.v[0],1)} vs 2017</span>`;
  const ev = s.ev && s.l[i] === EVENEMENT.annee ? `<p class="ev">Repère : ${EVENEMENT.texte}</p>` : '';
  pop($('d-' + id), `<div class="big">${fr(v,s.d)}${s.u}</div><div><b>${s.l[i]}</b><div class="chips">${ch}</div>${ev}</div>`);
}

// Sélectionne un élément (clic sur le graphique OU bouton du tableau, au clavier)
function choisir(id, i, xy) {
  const r = REG[id]; r.sel.i = i;
  if (r.chart) r.chart.update('active');     // recolore la barre / le point sélectionné
  show(id, i);
  if (xy) burst(xy[0], xy[1]);
}

/* ---------- 4. Graphiques (Chart.js) ---------- */
function make(id) {
  const s = S[id], cv = $(id), sel = { i:-1 }, bar = s.type === 'bar', ax = s.h ? 'y' : 'x';
  REG[id] = { chart:null, sel };

  // Panneau de détail : créé vide et caché, il s'affiche seulement au clic
  const pan = document.createElement('div');
  pan.id = 'd-' + id; pan.className = 'detail'; pan.setAttribute('role', 'status');
  cv.closest('.chart').after(pan);
  tableau(id, s, pan);

  // Couleurs : sélection en jaune, les autres barres légèrement estompées (transition douce de 300 ms)
  const choix = s.sel || C.y;
  const couleur = c => sel.i < 0 ? s.col : (c.dataIndex === sel.i ? choix : s.col + '80');
  const jeu = bar
    ? { data:s.v, backgroundColor:couleur, borderColor:C.y, borderWidth:2, borderRadius:4 }
    : { data:s.v, borderColor:s.col, backgroundColor:s.col + '33', fill:true, tension:.25, borderWidth:4,
        pointRadius:c => c.dataIndex === sel.i ? 11 : 5, pointHoverRadius:10, pointBorderWidth:3,
        pointBackgroundColor:c => c.dataIndex === sel.i ? choix : '#120a2e',
        pointBorderColor:c => c.dataIndex === sel.i ? choix : s.col };
  const echelle = { beginAtZero:true, grid:{ color:C.grid }, title:{ display:!petit, text:s.y || '% des joueurs' } };

  const options = {
    responsive:true, maintainAspectRatio:false, indexAxis:ax,
    // Les tailles rebondissent (effet "squishy") ; les couleurs, elles, restent sobres (linéaires et courtes)
    animation: reduit ? false : { duration:1300, easing: bar ? 'easeOutElastic' : 'easeOutBack' },
    animations: reduit ? false : { colors:{ type:'color', properties:['backgroundColor','borderColor','pointBackgroundColor','pointBorderColor'], duration:300, easing:'easeOutQuad' } },
    transitions: { active:{ animation:{ duration:350, easing:'easeOutCubic' } } },
    interaction: { mode:'index', axis:ax, intersect:false },
    onHover: (e, a) => { e.native.target.style.cursor = a.length ? 'pointer' : 'default'; },
    onClick: (e, a) => { if (a.length) choisir(id, a[0].index, [e.native.clientX, e.native.clientY]); },
    plugins: {
      legend:{ display:false },
      // Sur écran tactile, pas d'infobulle de survol : le panneau de détail la remplace
      tooltip:{ enabled:!tactile, backgroundColor:'#0a0620', borderColor:C.y, borderWidth:1, padding:10,
                callbacks:{ label:c => fr(c.parsed[ax === 'y' ? 'x' : 'y'], s.d) + s.u } }
    },
    scales: s.h ? { x:echelle, y:{ grid:{ display:false } } } : { x:{ grid:{ display:false } }, y:echelle }
  };

  // Le graphique est créé quand il entre à l'écran : l'animation d'entrée est donc visible
  let fait = false;
  new IntersectionObserver((e, o) => {
    if (e[0].isIntersecting && !fait) { fait = true; REG[id].chart = new Chart(cv, { type:s.type, data:{ labels:s.l, datasets:[jeu] }, options }); o.disconnect(); }
  }, { rootMargin:'0px 0px -10% 0px' }).observe(cv);
}

// Alternative accessible au graphique : tableau de données, dont chaque ligne est un bouton clavier
function tableau(id, s, apres) {
  const det = document.createElement('details'); det.className = 'tbl';
  const lignes = s.l.map((l, i) => `<tr><th scope="row"><button class="an" data-i="${i}">${l}</button></th><td>${fr(s.v[i],s.d)}${s.u}</td></tr>`).join('');
  det.innerHTML = `<summary>Voir les données en tableau</summary><table><caption>${s.titre}</caption>
    <thead><tr><th scope="col">${s.t ? 'Année' : 'Tranche d’âge'}</th><th scope="col">Valeur (${s.u.trim()})</th></tr></thead><tbody>${lignes}</tbody></table>`;
  det.addEventListener('click', e => { const b = e.target.closest('.an'); if (b) choisir(id, +b.dataset.i); });
  apres.after(det);
}

/* ---------- 5. Waffle : 1 carré = 1 joueur sur 100 ---------- */
function waffle(genres) {
  const w = $('waffle'), pct = g => genres.find(x => x.Gender === g)['Percentage of users'];
  const nbF = Math.round(pct('Female'));
  for (let k = 0; k < 100; k++) { const i = document.createElement('i'); if (k >= 100 - nbF) i.className = 'f'; w.appendChild(i); }

  const afficher = (f, xy) => {
    // Les carrés du groupe choisi sautent en cascade
    [...w.children].filter(c => c.classList.contains('f') === f).forEach((c, n) => {
      c.classList.remove('wave'); void c.offsetWidth; c.style.animationDelay = n * 14 + 'ms'; c.classList.add('wave');
    });
    const p = pct(f ? 'Female' : 'Male');
    pop($('d-gender'), `<div class="big" style="color:${f ? C.p : C.c}">${fr(p,1)} %</div><div><b>${f ? 'Femmes' : 'Hommes'}</b><div class="chips"><span class="chip">≈ ${f ? nbF : 100 - nbF} joueurs sur 100</span></div></div>`);
    if (xy) burst(xy[0], xy[1]);
  };
  w.addEventListener('click', e => { if (e.target.tagName === 'I') afficher(e.target.classList.contains('f'), [e.clientX, e.clientY]); });
  document.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => afficher(b.dataset.g === 'f')));
}

/* ---------- 6. Chiffres clés : compteurs animés ---------- */
function compteurs() {
  document.querySelectorAll('.num').forEach(el => {
    const n = +el.dataset.n, d = +el.dataset.d || 0, f = v => fr(v, d) + el.dataset.s;
    if (reduit) { el.textContent = f(n); return; }
    new IntersectionObserver((e, o) => {
      if (!e[0].isIntersecting) return; o.disconnect();
      const t0 = performance.now();
      (function pas(t) { const k = Math.min((t - t0) / 1200, 1); el.textContent = f(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(pas); })(t0);
    }).observe(el);
  });
}

/* ---------- 7. Menu : barre de progression et section active ---------- */
function navigation() {
  const barre = $('progres'), racine = document.documentElement;
  const maj = () => { barre.style.transform = `scaleX(${racine.scrollTop / (racine.scrollHeight - racine.clientHeight || 1)})`; };
  addEventListener('scroll', maj, { passive:true }); maj();
  const liens = [...document.querySelectorAll('nav a[href^="#"]:not(.brand)')];
  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) liens.forEach(a => a.classList.toggle('actif', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin:'-45% 0px -50% 0px' });   // la section qui croise le milieu de l'écran est "active"
  liens.forEach(a => { const sec = document.querySelector(a.getAttribute('href')); if (sec) obs.observe(sec); });
}

/* ---------- 8. Démarrage ---------- */
navigation();
compteurs();
S = preparer(DONNEES);
Object.keys(S).forEach(make);
waffle(DONNEES.genres);
