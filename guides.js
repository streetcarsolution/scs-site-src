/* La FAQ, le blog et ses guides : la recherche, l'ouverture des réponses, le filtre des guides.
   Se charge après site.js. Sans ce script, tout le texte reste lisible et les réponses s'ouvrent quand même.
   En ligne depuis le 14/12/2026. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var RACINE = doc.getAttribute('data-racine') || '';
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tous(sel, racine) { return Array.prototype.slice.call((racine || document).querySelectorAll(sel)); }
  function remesurer() { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }

  /* L'ancre #resa de la FAQ : site.js réserve ce nom au formulaire de devis, la section le reçoit donc ici, après lui. */
  tous('[data-ancre]').forEach(function (el) { el.id = el.getAttribute('data-ancre'); });

  /* Le lien « En savoir plus » du bandeau des cookies part du dossier de la page : on le ramène à la racine du site. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('.scs-consent a') : null;
    if (a && /^privacy\.html/.test(a.getAttribute('href') || '')) a.setAttribute('href', RACINE + a.getAttribute('href'));
  }, true);

  /* ---------- FAQ : une réponse s'ouvre et se referme en douceur ---------- */
  function basculer(d, ouvrir) {
    var a = d.querySelector('.qa-a');
    if (d._anim) { d._anim.onfinish = null; d._anim.cancel(); d._anim = null; }
    if (calme || !a || !a.animate) { d.classList.remove('is-closing'); d.open = ouvrir; remesurer(); return; }
    var h;
    if (ouvrir) {
      d.classList.remove('is-closing');
      d.open = true;
      h = a.offsetHeight;
      d._anim = a.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      d._anim.onfinish = function () { d._anim = null; remesurer(); };
    } else {
      h = a.offsetHeight;
      d.classList.add('is-closing');
      d._anim = a.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4, 0, .2, 1)' });
      d._anim.onfinish = function () { d._anim = null; d.open = false; d.classList.remove('is-closing'); remesurer(); };
    }
  }
  var reponses = tous('details.qa');
  reponses.forEach(function (d) {
    d.querySelector('summary').addEventListener('click', function (e) {
      e.preventDefault();
      basculer(d, !d.open || d.classList.contains('is-closing'));
    });
  });

  /* Un lien vers une question (#q-...) l'ouvre et la signale un instant */
  function montrer(d) {
    if (!d || !d.matches || !d.matches('details.qa')) return;
    if (d.hidden) effacer();
    if (!d.open) { d.classList.remove('is-closing'); d.open = true; }
    d.classList.add('is-cible');
    setTimeout(function () { d.classList.remove('is-cible'); }, 2600);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#q-"]') : null;
    if (a) montrer(document.getElementById(a.getAttribute('href').slice(1)));
  }, true);
  if (window.location.hash.indexOf('#q-') === 0) montrer(document.getElementById(window.location.hash.slice(1)));

  /* ---------- FAQ : la recherche filtre les questions au fil de la frappe ---------- */
  var champ = document.getElementById('faq-q');
  var croix = document.getElementById('faq-x');
  var compte = document.getElementById('faq-found');
  var rien = document.getElementById('faq-none');
  function simple(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/\s+/g, ' '); }
  var textes = reponses.map(function (d) { return simple(d.textContent); });
  function chercher() {
    var mots = simple(champ.value).split(' ').filter(function (m) { return m.length > 1; });
    var n = 0;
    reponses.forEach(function (d, i) {
      var oui = mots.every(function (m) { return textes[i].indexOf(m) !== -1; });
      d.hidden = !oui;
      if (oui) n++;
    });
    tous('.faq-sec').forEach(function (s) { s.hidden = !s.querySelector('details.qa:not([hidden])'); });
    croix.hidden = !champ.value;
    if (mots.length) {
      compte.hidden = false;
      compte.textContent = n === 0 ? 'Aucune réponse' : n === 1 ? '1 réponse' : n + ' réponses';
    } else compte.hidden = true;
    rien.hidden = n !== 0;
    remesurer();
  }
  function effacer() { if (!champ) return; champ.value = ''; chercher(); }
  if (champ) {
    var attente = 0;
    champ.addEventListener('input', function () { clearTimeout(attente); attente = setTimeout(chercher, 120); });
    champ.form.addEventListener('submit', function (e) { e.preventDefault(); chercher(); champ.blur(); });
    croix.addEventListener('click', function () { effacer(); champ.focus(); });
    /* Une pastille de section pendant une recherche : on revient d'abord à la liste complète */
    tous('#faq-nav a').forEach(function (a) { a.addEventListener('click', function () { if (champ.value) effacer(); }, true); });
  }

  /* ---------- FAQ : la pastille de la section qu'on lit s'allume ---------- */
  var barre = document.getElementById('faq-nav');
  if (barre && 'IntersectionObserver' in window) {
    var liens = {};
    tous('a', barre).forEach(function (a) { liens[a.getAttribute('href').slice(1)] = a; });
    var vues = {};
    var actif = null;
    /* Sur téléphone, la barre défile toute seule pour garder la pastille allumée à l'écran */
    var centrer = function (doux) {
      if (!actif || barre.scrollWidth <= barre.clientWidth) return;
      var a = liens[actif];
      barre.scrollTo({ left: Math.max(0, a.offsetLeft - (barre.clientWidth - a.offsetWidth) / 2), behavior: doux && !calme ? 'smooth' : 'auto' });
    };
    var guetteur = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) { vues[en.target.id] = en.isIntersecting; });
      actif = null;
      tous('.faq-sec').forEach(function (s) { if (!actif && vues[s.id]) actif = s.id; });
      Object.keys(liens).forEach(function (id) {
        if (id === actif) liens[id].setAttribute('aria-current', 'true'); else liens[id].removeAttribute('aria-current');
      });
      centrer(true);
    }, { rootMargin: '-35% 0px -55% 0px' });
    tous('.faq-sec').forEach(function (s) { guetteur.observe(s); });

    /* Sur téléphone, les 6 sections sont d'abord toutes visibles sous la recherche. Dès qu'on les a
       dépassées, elles deviennent la barre qui suit la lecture ; elles reprennent leur place en remontant.
       La marge --reste garde la même hauteur dans la page, pour que le texte ne saute pas. */
    var cadre = barre.parentNode;
    var etroit = window.matchMedia('(max-width: 979px)');
    var hauteur = 0, marge = 0, prevu = 0;
    var mesurer = function () {
      var etait = barre.classList.contains('is-barre');
      barre.classList.remove('is-barre');
      hauteur = barre.offsetHeight;
      marge = parseFloat(window.getComputedStyle(barre).marginTop) || 0;
      if (etait) barre.classList.add('is-barre');
      barre.style.setProperty('--reste', Math.max(0, hauteur - 52) + 'px');
    };
    var suivre = function () {
      prevu = 0;
      var enBarre = etroit.matches && cadre.getBoundingClientRect().top + marge + hauteur < 0;
      if (enBarre === barre.classList.contains('is-barre')) return;
      barre.classList.toggle('is-barre', enBarre);
      if (enBarre) centrer(false); else barre.scrollLeft = 0;
    };
    var demander = function () { if (!prevu) prevu = window.requestAnimationFrame(suivre); };
    mesurer(); suivre();
    window.addEventListener('scroll', demander, { passive: true });
    window.addEventListener('resize', function () { mesurer(); demander(); });
    window.addEventListener('load', function () { mesurer(); demander(); });
  }

  /* ---------- Blog : le filtre par thème ---------- */
  var filtre = document.querySelector('.blog-filter');
  if (filtre) {
    var guides = tous('.blog [data-cat]:not(button)');
    var vide = document.getElementById('blog-none');
    filtre.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cat]');
      if (!b) return;
      var theme = b.getAttribute('data-cat'), n = 0;
      tous('button', filtre).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      guides.forEach(function (g) {
        var oui = theme === 'tous' || g.getAttribute('data-cat') === theme;
        g.hidden = !oui;
        if (oui) n++;
      });
      if (vide) vide.hidden = n !== 0;
      remesurer();
    });
  }

  /* ---------- Guide : le sommaire suit la lecture ---------- */
  var sommaire = document.querySelector('.art-toc');
  if (sommaire && 'IntersectionObserver' in window) {
    var entrees = {};
    tous('a', sommaire).forEach(function (a) { entrees[a.getAttribute('href').slice(1)] = a; });
    var titres = tous('.art h2[id]');
    var veille = new IntersectionObserver(function () {
      var ici = null, limite = window.innerHeight * .4;
      titres.forEach(function (t) { if (t.getBoundingClientRect().top < limite) ici = t.id; });
      Object.keys(entrees).forEach(function (id) { entrees[id].classList.toggle('is-ici', id === ici); });
    }, { rootMargin: '0px 0px -60% 0px', threshold: [0, 1] });
    titres.forEach(function (t) { veille.observe(t); });
  }
})();
