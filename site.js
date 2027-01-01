// Fill these in. Anything left empty shows as "uskoro" / "së shpejti" on the page.
const CONTACT = {
  phone: '',    // e.g. '+000 00 000 000'
  whatsapp: '', // digits only, with country code
  email: '',
  address: '',
  hours: ''
};

{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // contact details
  const link = {
    phone: v => 'tel:' + v.replace(/[^\d+]/g, ''),
    whatsapp: v => 'https://wa.me/' + v.replace(/\D/g, ''),
    email: v => 'mailto:' + v,
    address: v => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v)
  };
  const label = { phone: 'Telefon', whatsapp: 'WhatsApp', email: 'E-pošta', address: 'Adresa', hours: 'Radno vrijeme' };
  for (const k in CONTACT) {
    const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label[k];
    if (CONTACT[k] && link[k]) {
      const a = document.createElement('a');
      a.href = link[k](CONTACT[k]); a.textContent = CONTACT[k]; dd.append(a);
    } else dd.textContent = CONTACT[k] || 'uskoro';
    row.append(dt, dd); $('#details').append(row);
  }

  // languages: the page is written in Bosnian, WORDS holds the others
  const col = { bs: 0, sq: 1, en: 2 }, rowOf = new Map(WORDS.map(r => [r[0], r])), spots = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, full = n.data, row = rowOf.get(full.trim());
    if (row && !n.parentElement.closest('script,style')) spots.push(l => n.data = full.replace(full.trim(), () => row[col[l]]));
  }
  for (const a of ['aria-label', 'placeholder', 'alt']) $$('[' + a + ']').forEach(el => {
    const row = rowOf.get(el.getAttribute(a));
    if (row) spots.push(l => el.setAttribute(a, row[col[l]]));
  });
  let lang = 'bs';
  const say = bs => rowOf.get(bs)[col[lang]];
  const num = (v, d) => lang === 'en' ? v.toFixed(d) : v.toFixed(d).replace('.', ',');
  const pick = $('#lang');
  const setLang = l => {
    lang = l in col ? l : 'bs';
    document.documentElement.lang = lang; pick.value = lang;
    spots.forEach(f => f(lang));
    $$('img.lg').forEach(i => i.src = i.dataset[lang]);
    $$('[data-n]').forEach(n => n.textContent = num(+n.dataset.n, +n.dataset.d));
  };
  pick.onchange = () => { setLang(pick.value); try { localStorage.setItem('lang', lang); } catch {} };
  try { const l = localStorage.getItem('lang'); if (l) setLang(l); } catch {}

  // menu
  const menu = $('#menu'), burger = $('#burger'), head = $('header'), rail = $('#rail');
  const setMenu = open => {
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
    paint();
  };
  burger.onclick = () => setMenu(menu.hidden);
  menu.onclick = e => e.target.closest('a') && setMenu(false);
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); }
  });

  // header: full logo at the top and when scrolling up, red square when scrolling down
  const stops = $$('.panel,#hub'), links = $$('a', rail), contact = $('#contact');
  let last = scrollY, slim = false, queued = false, shown = -1, boxes = [], red;
  const set = (el, c, on) => { if (el.classList.contains(c) !== on) el.classList.toggle(c, on); };
  function paint() {
    queued = false;
    const y = scrollY, mid = innerHeight / 2;
    if (Math.abs(y - last) > 6) { slim = y > last && y > 40; last = y; }
    if (y < 40) slim = false;
    set(head, 'slim', slim && menu.hidden);
    const under = b => b.top <= y + 36 && b.end > y + 36;
    set(head, 'over', boxes.slice(0, -1).some(under) || under(red));
    let now = 0;
    boxes.forEach((b, i) => { if (b.top <= y + mid) now = i; });
    if (now !== shown) {
      shown = now;
      links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    }
    set(rail, 'dark', now === stops.length - 1);
    set(rail, 'onred', red.top < y + mid + 190);
  }
  // positions are measured only when the layout changes, so scrolling stays light
  function measure() {
    const box = el => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, end: r.bottom + scrollY }; };
    boxes = stops.map(box); red = box(contact); paint();
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', ask, { passive: true });
  new ResizeObserver(measure).observe(document.body);
  addEventListener('resize', measure);
  measure();

  // text slides in, numbers count up
  const count = el => {
    const to = +el.dataset.n, d = +el.dataset.d, t0 = performance.now();
    const step = t => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1400));
      el.textContent = num(to * (1 - (1 - k) ** 3), d);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('on');
    const n = $('[data-n]', e.target);
    if (n && !calm) count(n);
    seen.unobserve(e.target);
  }), { threshold: .15 });
  $$('.panel').forEach(p => seen.observe(p));

  // carousels
  $$('.car').forEach(c => {
    const t = $('.track', c), dots = $$('.dots button', c);
    const at = () => Math.round(t.scrollLeft / t.clientWidth);
    const go = i => t.scrollTo({ left: i * t.clientWidth, behavior: calm ? 'auto' : 'smooth' });
    dots.forEach((d, i) => d.onclick = () => go(i));
    t.addEventListener('scroll', () => dots.forEach((d, i) =>
      i === at() ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')), { passive: true });
    t.addEventListener('keydown', e => {
      const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (s) { e.preventDefault(); go(Math.max(0, Math.min(dots.length - 1, at() + s))); }
    });
  });

  // side sheets and search
  const hits = $('#hits'), q = $('#q');
  const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  let index = [];
  const fill = () => {
    index = [
      ...$$('#menu a').map(a => {
        const href = a.getAttribute('href'), d = $('#s-' + href.slice(1));
        return { name: a.textContent, href, text: plain(a.textContent + ' ' + (d ? d.textContent : '')) };
      }),
      ...$$('dialog[id^="g-"]').map(d => ({ name: $('h2', d).textContent, open: d.id, text: plain(d.textContent) }))
    ];
  };
  const search = () => {
    const words = plain(q.value).split(/\s+/).filter(Boolean);
    const found = index.filter(o => words.every(w => o.text.includes(w)));
    hits.replaceChildren(...(found.length ? found : [{ name: say('Ništa nije pronađeno. Pokušajte s nazivom životinje.') }]).map(o => {
      const li = document.createElement('li'), el = document.createElement(o.href ? 'a' : o.open ? 'button' : 'p');
      if (o.href) el.href = o.href;
      if (o.open) el.dataset.open = o.open;
      el.textContent = o.name; li.append(el); return li;
    }));
  };
  q.oninput = search;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open]'), d = e.target.closest('dialog');
    if (d && (e.target === d || e.target.closest('.x,a,[data-open]'))) d.close();
    if (b) {
      setMenu(false);
      const n = document.getElementById(b.dataset.open);
      if (n.id === 'search') { q.value = ''; fill(); search(); }
      n.showModal(); n.scrollTop = 0;
      if (n.id === 'search') q.focus();
    }
  });
}
