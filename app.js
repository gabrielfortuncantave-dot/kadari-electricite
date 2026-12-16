/* Kadari Électricité : tableau, messages, focus au défilement, carte, formulaire. */
(() => {
  const KEYS = ['sejour', 'bain', 'ext', 'portail', 'chambre', 'bureau'];
  const NAMES = { sejour: 'Séjour', bain: 'Bain', ext: 'Dehors', portail: 'Portail', chambre: 'Chambre', bureau: 'Bureau' };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = { main: reduce, c: Object.fromEntries(KEYS.map((k) => [k, true])), fault: null, found: null };
  const live = () => Object.fromEntries(KEYS.map((k) => [k, st.main && st.c[k]]));
  const snap = () => ({ main: st.main, live: live(), found: st.found });
  window.KD = { get: snap };

  const mainBtn = document.querySelector('[data-main]');
  const levers = Object.fromEntries(KEYS.map((k) => [k, document.querySelector(`[data-c="${k}"]`)]));
  const msg = document.getElementById('msg');
  const msgBox = msg.parentElement;
  const repair = document.getElementById('repair');
  const DEFAULT = 'Ce tableau commande la maison. Coupez un circuit pour voir, ou appuyez sur T pour simuler une panne.';
  let touched = false;

  function say(text, alert = false) { msg.textContent = text; msgBox.classList.toggle('alert', alert); }
  function emit() {
    mainBtn.setAttribute('aria-checked', String(st.main));
    for (const k of KEYS) {
      levers[k].setAttribute('aria-checked', String(st.c[k]));
      levers[k].classList.toggle('locked', st.found === k);
    }
    repair.hidden = !st.found;
    window.dispatchEvent(new CustomEvent('kd:power', { detail: snap() }));
  }

  mainBtn.addEventListener('click', () => {
    touched = true;
    if (st.main) { st.main = false; emit(); return; }
    st.main = true; emit();
    if (st.fault && !st.found) {
      if (st.c[st.fault]) {
        setTimeout(() => { st.main = false; emit(); say('Il saute encore : le circuit en défaut est toujours branché. Coupez tous les circuits, réarmez le général, puis remettez-les un par un.', true); }, 450);
      } else {
        say('Le général tient. Remettez les circuits un par un : celui qui fait tout sauter est le coupable.', true);
      }
    } else if (!st.found) say(DEFAULT);
  });

  for (const k of KEYS) {
    levers[k].addEventListener('click', () => {
      touched = true;
      if (st.found === k) { say(`Le circuit « ${NAMES[k]} » est en défaut : il reste coupé tant qu'il n'est pas réparé.`, true); return; }
      st.c[k] = !st.c[k]; emit();
      if (st.c[k] && st.main && st.fault === k && !st.found) {
        setTimeout(() => {
          st.main = false; st.c[k] = false; st.found = k; emit();
          say(`Trouvé : le défaut est sur le circuit « ${NAMES[k]} ». Laissez-le coupé et réarmez le général, le reste de la maison fonctionne. La réparation, c'est le métier de M. Kadari.`, true);
        }, 450);
      }
    });
  }

  function simulate() {
    touched = true;
    st.fault = KEYS[Math.floor(Math.random() * KEYS.length)];
    st.found = null;
    for (const k of KEYS) st.c[k] = true;
    st.main = false; emit();
    say('Le différentiel a sauté : un des six circuits est en défaut. Coupez-les tous, réarmez le général, puis remettez-les un par un pour trouver lequel.', true);
    const t = document.querySelector('.tableau');
    const r = t.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) t.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  document.querySelectorAll('[data-test]').forEach((b) => b.addEventListener('click', simulate));

  repair.addEventListener('click', () => {
    st.fault = null; st.found = null;
    for (const k of KEYS) st.c[k] = true;
    st.main = true; emit();
    say('Circuit réparé, le courant est rétabli partout.');
  });

  // Première mise sous tension : une fois la maison affichée (ou après 4 s au plus tard).
  emit();
  const powerUp = () => { if (!touched && !st.main) { st.main = true; emit(); } };
  if (!reduce) {
    window.addEventListener('kd:ready', () => setTimeout(powerUp, 900), { once: true });
    setTimeout(powerUp, 4000);
  }

  // La maison suit la lecture.
  const rows = [...document.querySelectorAll('[data-focus]')];
  let current = null;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.target._in = e.isIntersecting;
    const el = rows.filter((r) => r._in).pop();
    if (!el || el === current) return;
    current = el;
    document.querySelectorAll('.wire li').forEach((li) => li.classList.toggle('on', li === el));
    window.dispatchEvent(new CustomEvent('kd:focus', { detail: el.dataset.focus }));
  }, { rootMargin: '-42% 0px -42% 0px' });
  rows.forEach((r) => io.observe(r));

  // Carte : 50 km autour de Ganges.
  const mapEl = document.getElementById('map');
  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting || !window.L) return;
    obs.disconnect();
    const ganges = [43.9337, 3.7086];
    const map = L.map(mapEl, { scrollWheelZoom: false, zoomControl: true, attributionControl: true, zoomSnap: 0.25 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 13, minZoom: 7, attribution: '&copy; contributeurs OpenStreetMap' }).addTo(map);
    map.fitBounds(L.latLng(ganges).toBounds(108000), { padding: [0, 0] });
    L.circle(ganges, { radius: 50000, color: '#1E3A80', weight: 2, fillColor: '#2C7FB8', fillOpacity: 0.12, interactive: false }).addTo(map);
    L.marker(ganges, { icon: L.divIcon({ className: '', html: '<div class="ganges-pin"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), keyboard: false })
      .addTo(map).bindTooltip('Ganges', { permanent: true, direction: 'top', offset: [0, -10], className: 'town' });
  }, { rootMargin: '200px' }).observe(mapEl);

  // Formulaire de démonstration : rien ne part.
  const form = document.getElementById('form');
  const note = document.getElementById('form-note');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let bad = null;
    for (const el of form.querySelectorAll('[required]')) { const empty = !el.value.trim(); el.classList.toggle('bad', empty); if (empty && !bad) bad = el; }
    if (bad) { note.textContent = 'Il manque votre nom ou votre téléphone pour pouvoir vous rappeler.'; note.classList.remove('ok'); bad.focus(); return; }
    note.textContent = "Maquette : rien n'a été envoyé. Sur le site définitif, ce message arrive directement à M. Kadari.";
    note.classList.add('ok');
  });
})();
