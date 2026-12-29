const $ = s => document.querySelector(s);
const paths = {search:'M11 4a7 7 0 100 14 7 7 0 000-14M16 16l5 5',user:'M12 4a4 4 0 100 8 4 4 0 000-8M4 21c1-8 15-8 16 0',cart:'M3 4h3l2 11h10l3-8H7M9 20h.01M17 20h.01',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5L5 19',trash:'M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13',check:'M5 12l5 5 9-10',menu:'M4 7h16M4 12h16M4 17h16'};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const som = n => n.toLocaleString('ru-RU') + ' so‘m';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const cats = {all:'Barchasi', kiyim:'Kurtka va kiyim', uy:'Termos va uy', elektronika:'Elektronika'};
let products = [], cat = 'all', cart = load('cart', {}), user = load('user', null), current, shot = 0;

async function api(url, body) {
  const res = await fetch(url, body && {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Server xatosi. Qayta urinib ko‘ring.');
  return data;
}
const find = id => products.find(p => p.id === +id);
const price = p => `<div class="price">${som(p.price)}${p.oldPrice ? `<s>${som(p.oldPrice)}</s>` : ''}</div>`;
const meta = p => `<div class="muted">★ ${p.rating} · ${p.stock ? (p.stock < 6 ? `Kam qoldi: ${p.stock} dona` : 'Sotuvda bor') : 'Tugagan'}</div>`;
const addBtn = p => `<button class="btn" data-add="${p.id}" ${(cart[p.id] || 0) >= p.stock ? 'disabled' : ''}>${!p.stock ? 'Tugagan' : (cart[p.id] || 0) >= p.stock ? 'Hammasi savatda' : 'Savatga qo‘shish'}</button>`;
const closeBtn = `<button class="icon" data-close aria-label="Yopish">${icon('close')}</button>`;

function render() {
  const q = $('#q').value.trim().toLowerCase();
  const list = products.filter(p => (cat === 'all' || p.category === cat) && p.name.toLowerCase().includes(q));
  $('#tabs').innerHTML = Object.entries(cats).map(([k, v]) => `<button data-cat="${k}" class="${k === cat ? 'on' : ''}">${v}</button>`).join('');
  $('#title').textContent = `${cats[cat]} (${list.length})`;
  $('#grid').innerHTML = list.map(p => `<article class="card">
    <button class="open" data-open="${p.id}" aria-label="${esc(p.name)}ni ko‘rish"><div class="photo"><img src="${p.images[0]}" alt="${esc(p.name)}" loading="lazy">${p.oldPrice ? `<span class="badge">−${Math.round((1 - p.price / p.oldPrice) * 100)}%</span>` : ''}</div></button>
    <div class="info" data-open="${p.id}"><h3>${p.name}</h3>${meta(p)}${price(p)}${addBtn(p)}</div></article>`).join('') || '<p>Hech narsa topilmadi. Boshqa so‘z bilan qidiring.</p>';
}
function badge() {
  $('#count').textContent = Object.values(cart).reduce((a, b) => a + b, 0);
  $('#userBtn').innerHTML = icon('user') + (user ? esc(user.name.split(' ')[0]) : '<span class="label">Kirish / Ro‘yxatdan o‘tish</span>');
}
let timer;
function toast(msg) {
  $('#toast').innerHTML = icon('check') + `<span>${esc(msg)}</span>`;
  $('#toast').classList.add('on');
  clearTimeout(timer); timer = setTimeout(() => $('#toast').classList.remove('on'), 4000);
}
function show(dialog) { if (!dialog.open) dialog.showModal(); }

function quick() {
  const p = current;
  $('#quick').innerHTML = `<div class="top"><h2>${p.name}</h2>${closeBtn}</div><div class="cols"><div>
    <div class="photo"><img src="${p.images[shot]}" alt="${esc(p.name)}, ${shot + 1}-rasm"><button class="icon prev" data-shot="${(shot + 2) % 3}" aria-label="Oldingi">${icon('left')}</button><button class="icon next" data-shot="${(shot + 1) % 3}" aria-label="Keyingi">${icon('right')}</button></div>
    <div class="thumbs">${p.images.map((src, i) => `<button data-shot="${i}" class="${i === shot ? 'on' : ''}" aria-label="${i + 1}-rasm"><img src="${src}" alt=""></button>`).join('')}</div></div>
    <div class="stack">${meta(p)}${price(p)}<p>${p.description}</p><ul>${p.specs.map(s => `<li>${s}</li>`).join('')}</ul>${addBtn(p)}<button class="btn ghost" data-cart>Savatni ochish</button></div></div>`;
  show($('#quick'));
}
function cartView() {
  const items = Object.entries(cart).map(([id, qty]) => ({p: find(id), qty}));
  const total = items.reduce((s, i) => s + i.p.price * i.qty, 0);
  const keep = Object.fromEntries(['name','phone','address'].map(k => [k, $('#o-' + k)?.value]));
  $('#cart').innerHTML = `<div class="top"><h2>Savat</h2>${closeBtn}</div>` + (items.length ? items.map(({p, qty}) => `<div class="row">
    <div class="thumb"><img src="${p.images[0]}" alt=""></div><div><b>${p.name}</b><div class="muted">${som(p.price * qty)}</div>
    <div class="qty"><button class="icon" data-qty="${p.id}" data-d="-1" aria-label="Kamaytirish">−</button>${qty}<button class="icon" data-qty="${p.id}" data-d="1" aria-label="Ko‘paytirish" ${qty >= p.stock ? 'disabled' : ''}>+</button></div></div>
    <button class="icon" data-remove="${p.id}" aria-label="O‘chirish">${icon('trash')}</button></div>`).join('') +
    `<form id="order" class="stack" novalidate><p class="price">Jami: ${som(total)}</p>
    <label class="field">Ism<input id="o-name" value="${esc(keep.name ?? user?.name ?? '')}"></label>
    <label class="field">Telefon<input id="o-phone" type="tel" placeholder="+998 90 123 45 67" value="${esc(keep.phone ?? user?.phone ?? '')}"></label>
    <label class="field">Yetkazib berish manzili<textarea id="o-address" rows="2">${esc(keep.address ?? '')}</textarea></label>
    <div class="error" role="alert"></div><button class="btn">Buyurtma berish</button></form>` : '<p>Savat bo‘sh. Katalogdan mahsulot tanlang.</p>');
  show($('#cart'));
}
function authView(mode = 'login') {
  const reg = mode === 'register';
  $('#auth').innerHTML = user
    ? `<div class="top"><h2>${esc(user.name)}</h2>${closeBtn}</div><div class="stack"><p>${esc(user.phone)}</p><button class="btn ghost" data-logout>Chiqish</button></div>`
    : `<div class="top"><div class="tabs"><button class="btn ${reg ? 'ghost' : ''}" data-mode="login">Kirish</button><button class="btn ${reg ? '' : 'ghost'}" data-mode="register">Ro‘yxatdan o‘tish</button></div>${closeBtn}</div>
    <form id="authForm" data-type="${mode}" class="stack" novalidate>${reg ? '<label class="field">Ism<input name="name" autocomplete="name"></label>' : ''}
    <label class="field">Telefon<input name="phone" type="tel" placeholder="+998 90 123 45 67" autocomplete="tel"></label>
    <label class="field">Parol<input name="password" type="password" autocomplete="${reg ? 'new' : 'current'}-password"></label>
    <div class="error" role="alert"></div><button class="btn">${reg ? 'Ro‘yxatdan o‘tish' : 'Kirish'}</button></form>`;
  show($('#auth'));
}
function setQty(id, qty) {
  qty = Math.min(qty, find(id).stock);
  if (qty > 0) cart[id] = qty; else delete cart[id];
  store('cart', cart); badge(); render();
}
const validPhone = v => /^998\d{9}$/.test(v.replace(/\D/g, ''));

document.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target, error = form.querySelector('.error'), button = form.querySelector('.btn');
  const isOrder = form.id === 'order';
  const data = isOrder
    ? {name: $('#o-name').value.trim(), phone: $('#o-phone').value, address: $('#o-address').value.trim(), items: Object.entries(cart).map(([id, qty]) => ({id: +id, qty}))}
    : Object.fromEntries(new FormData(form));
  const reg = form.dataset.type === 'register';
  if ((isOrder || reg) && data.name.trim().length < 2) return error.textContent = 'Ismingizni kiriting.';
  if (!validPhone(data.phone)) return error.textContent = 'Telefonni +998 XX XXX XX XX ko‘rinishida kiriting.';
  if (!isOrder && data.password.length < 6) return error.textContent = 'Parol kamida 6 belgidan iborat bo‘lsin.';
  if (isOrder && data.address.length < 5) return error.textContent = 'To‘liq manzilni kiriting.';
  button.disabled = true; error.textContent = '';
  try {
    if (isOrder) {
      const order = await api('/api/orders', data);
      cart = {}; store('cart', cart); $('#cart').close(); $('#cart').innerHTML = '';
      products = await api('/api/products'); badge(); render();
      toast(`Buyurtma №${order.number} qabul qilindi. Jami: ${som(order.total)}`);
    } else {
      user = await api(reg ? '/api/register' : '/api/login', data);
      store('user', user); $('#auth').close(); badge();
      toast(`Xush kelibsiz, ${user.name}!`);
    }
  } catch (err) { error.textContent = err.message; button.disabled = false; }
});

document.addEventListener('click', e => {
  const el = e.target.closest('button, [data-open]');
  if (!el) return;
  const d = el.dataset;
  if (d.add) { setQty(+d.add, (cart[d.add] || 0) + 1); if ($('#quick').open) quick(); else toast('Savatga qo‘shildi'); }
  else if (d.open) { current = find(d.open); shot = 0; quick(); }
  else if (d.cat) { cat = d.cat; render(); }
  else if (d.shot) { shot = +d.shot; quick(); }
  else if (d.qty) { setQty(+d.qty, cart[d.qty] + +d.d); cartView(); }
  else if (d.remove) { setQty(+d.remove, 0); cartView(); }
  else if ('cart' in d) { $('#quick').close(); cartView(); }
  else if ('close' in d) el.closest('dialog').close();
  else if (d.mode) authView(d.mode);
  else if ('logout' in d) { user = null; localStorage.removeItem('user'); $('#auth').close(); $('#cart').innerHTML = ''; badge(); }
});

// Hero slayder
const slides = [['1614079290101-0c2181ac8ea3','Qishga tayyor kiyining','Kurtkalarni ko‘rish','kiyim'],['1767525804740-e141f0be2614','Sayrda ham issiq choy','Termos tanlash','uy'],['1637780852590-8ab27248ec41','Yangi yil uchun sovg‘a','Elektronikani ko‘rish','elektronika']];
let at = 0;
$('#hero').innerHTML = slides.map(([id, title, cta, c]) => `<div class="slide"><img src="https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=75" alt=""><div class="cap"><h1>${title}</h1><button class="btn" data-hero="${c}">${cta}</button></div></div>`).join('')
  + `<button class="icon prev" data-step="-1" aria-label="Oldingi">${icon('left')}</button><button class="icon next" data-step="1" aria-label="Keyingi">${icon('right')}</button><div class="dots">${slides.map((_, i) => `<button data-dot="${i}" aria-label="${i + 1}-slayd"></button>`).join('')}</div>`;
function go(i) {
  at = (i + slides.length) % slides.length;
  document.querySelectorAll('.slide').forEach((s, n) => s.classList.toggle('on', n === at));
  document.querySelectorAll('.dots button').forEach((b, n) => b.classList.toggle('on', n === at));
}
let auto;
const stop = () => clearInterval(auto);
const start = () => { stop(); auto = setInterval(() => go(at + 1), 4500); };
$('#hero').addEventListener('mouseenter', stop);
$('#hero').addEventListener('mouseleave', start);
$('#hero').addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset;
  if (!d) return;
  if (d.step) go(at + +d.step);
  if (d.dot) go(+d.dot);
  if (d.hero) { cat = d.hero; render(); $('#title').scrollIntoView({behavior:'smooth', block:'center'}); }
});

document.querySelectorAll('[data-icon]').forEach(n => n.innerHTML = icon(n.dataset.icon));
$('#q').addEventListener('input', render);
$('#userBtn').addEventListener('click', () => authView());
$('#cartBtn').addEventListener('click', cartView);
go(0); start(); badge();
api('/api/products').then(data => {
  products = data;
  for (const id in cart) { const p = find(id); if (!p || !p.stock) delete cart[id]; else cart[id] = Math.min(cart[id], p.stock); }
  store('cart', cart); badge(); render();
}).catch(() => { $('#grid').textContent = 'Mahsulotlar yuklanmadi. Server ishlayotganini tekshirib, sahifani yangilang.'; });
