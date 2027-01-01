// Fill these in. Anything left empty shows as "to be added" on the page.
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
  const label = { phone: 'Phone', whatsapp: 'WhatsApp', email: 'Email', address: 'Address', hours: 'Hours' };
  for (const k in CONTACT) {
    const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label[k];
    if (CONTACT[k] && link[k]) {
      const a = document.createElement('a');
      a.href = link[k](CONTACT[k]); a.textContent = CONTACT[k]; dd.append(a);
    } else dd.textContent = CONTACT[k] || 'to be added';
    row.append(dt, dd); $('#details').append(row);
  }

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
  let last = scrollY, slim = false, queued = false;
  function paint() {
    queued = false;
    const y = scrollY, mid = innerHeight / 2;
    if (Math.abs(y - last) > 6) { slim = y > last && y > 40; last = y; }
    if (y < 40) slim = false;
    head.classList.toggle('slim', slim && menu.hidden);
    const under = el => { const r = el.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; };
    head.classList.toggle('over', [...stops.slice(0, -1), contact].some(under));
    let now = 0;
    stops.forEach((s, i) => { if (s.getBoundingClientRect().top <= mid) now = i; });
    links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    rail.classList.toggle('dark', now === stops.length - 1);
    rail.classList.toggle('onred', contact.getBoundingClientRect().top < mid + 190);
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  paint();

  // text slides in, numbers count up
  const count = el => {
    const to = +el.dataset.n, d = +el.dataset.d, t0 = performance.now();
    const step = t => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1400));
      el.textContent = (to * (1 - (1 - k) ** 3)).toFixed(d);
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
  }), { threshold: .35 });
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
  const index = [
    ...$$('#menu a').map(a => ({ name: a.textContent, href: a.getAttribute('href'), text: a.textContent })),
    ...$$('dialog[id^="g-"]').map(d => ({ name: $('h2', d).textContent, open: d.id, text: d.textContent }))
  ];
  index.forEach(o => {
    const body = o.href && $('#s-' + o.href.slice(1));
    o.text = (o.text + ' ' + (body ? body.textContent : '')).toLowerCase();
  });
  const search = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const found = index.filter(o => words.every(w => o.text.includes(w)));
    hits.replaceChildren(...(found.length ? found : [{ name: 'Nothing found. Try the name of an animal.' }]).map(o => {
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
      if (n.id === 'search') { q.value = ''; search(); }
      n.showModal(); n.scrollTop = 0;
      if (n.id === 'search') q.focus();
    }
  });
}
