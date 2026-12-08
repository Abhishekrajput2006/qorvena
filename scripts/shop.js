/* qorvena — shop engine: cart, checkout + payment, product pages, hero slider, product grids.
   Works on every page (index, collections, product, about, contact). No build step needed. */
(() => {
  'use strict';
  const P = window.QORVENA_PRODUCTS || [];
  const C = window.QORVENA_CONFIG || {};
  const BASE = document.currentScript.src.replace(/scripts\/shop\.js.*$/, '');
  const PAGE = BASE + 'pages/product.html?id=';
  const IMG = f => BASE + 'images/' + f;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = n => '₹' + Number(n).toLocaleString('en-IN');
  const byId = id => P.find(p => p.id === id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const off = p => (p.mrp && p.mrp > p.price) ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };

  /* ---------------- cart state ---------------- */
  const CART_KEY = 'qorvena-cart-v2';
  let cart = (ls.get(CART_KEY, []) || []).filter(i => byId(i.id) && i.qty > 0);
  const count = () => cart.reduce((a, i) => a + i.qty, 0);
  const lineItems = items => items.map(i => ({ p: byId(i.id), qty: i.qty }));
  const subtotal = items => lineItems(items).reduce((a, l) => a + l.p.price * l.qty, 0);
  const shipping = sub => (C.shippingFee && !(C.freeShippingAbove && sub >= C.freeShippingAbove)) ? C.shippingFee : 0;

  function persist() { ls.set(CART_KEY, cart); renderCart(); renderBadge(); }
  function addToCart(id, qty = 1, openDrawer = true) {
    const l = cart.find(i => i.id === id);
    if (l) l.qty = Math.min(20, l.qty + qty); else cart.push({ id, qty });
    persist();
    if (openDrawer) openCart();
    toast(byId(id).name + ' added to cart');
  }
  function setQty(id, q) {
    const l = cart.find(i => i.id === id); if (!l) return;
    l.qty = q; if (l.qty <= 0) cart = cart.filter(i => i.id !== id);
    l.qty = Math.min(20, l.qty); persist();
  }

  /* ---------------- shared UI shells ---------------- */
  const shell = document.createElement('div');
  shell.innerHTML = `
  <div class="qv-overlay" data-close-cart></div>
  <aside class="qv-drawer" id="qv-drawer" aria-label="Shopping cart" aria-hidden="true">
    <div class="qv-drawer-head"><h2>Your cart <span id="qv-drawer-n"></span></h2><button class="qv-x" data-close-cart aria-label="Close cart">×</button></div>
    <div class="qv-drawer-body" id="qv-drawer-body"></div>
    <div class="qv-drawer-foot" id="qv-drawer-foot"></div>
  </aside>
  <div class="qv-modal" id="qv-checkout" role="dialog" aria-modal="true" aria-label="Checkout" aria-hidden="true">
    <div class="qv-modal-card" id="qv-checkout-card"></div>
  </div>
  <div class="qv-toast" id="qv-toast" role="status" aria-live="polite"></div>`;
  document.body.append(...shell.children);

  let toastT;
  function toast(msg) {
    const t = $('#qv-toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* header cart button(s) */
  function wireCartButtons() {
    $$('button[aria-label^="Open cart"], [data-open-cart]').forEach(b => {
      b.classList.add('qv-cartbtn');
      if (!$('.qv-badge-n', b)) b.insertAdjacentHTML('beforeend', '<span class="qv-badge-n" data-cart-count>0</span>');
    });
  }
  function renderBadge() {
    const n = count();
    $$('[data-cart-count]').forEach(e => { e.textContent = n; e.classList.toggle('on', n > 0); });
    $$('button[aria-label^="Open cart"]').forEach(b => b.setAttribute('aria-label', `Open cart, ${n} items`));
  }

  /* ---------------- cart drawer ---------------- */
  const drawer = $('#qv-drawer');
  function openCart() { renderCart(); document.body.classList.add('qv-lock', 'qv-cart-open'); drawer.setAttribute('aria-hidden', 'false'); }
  function closeCart() { document.body.classList.remove('qv-cart-open'); if (!$('#qv-checkout').classList.contains('open')) document.body.classList.remove('qv-lock'); drawer.setAttribute('aria-hidden', 'true'); }
  function renderCart() {
    const body = $('#qv-drawer-body'), foot = $('#qv-drawer-foot');
    $('#qv-drawer-n').textContent = cart.length ? `(${count()})` : '';
    if (!cart.length) {
      body.innerHTML = `<div class="qv-empty"><img src="${BASE}images/logo-mark.png" alt=""><h3>Your cart is empty</h3><p>A little light is only a click away.</p><a class="qv-btn" href="${BASE}pages/collections.html">Shop lighting</a></div>`;
      foot.innerHTML = ''; return;
    }
    body.innerHTML = lineItems(cart).map(({ p, qty }) => `
      <div class="qv-line" data-id="${p.id}">
        <a href="${PAGE + p.id}"><img src="${IMG(p.img)}" alt="${esc(p.name)}"></a>
        <div><a class="qv-line-name" href="${PAGE + p.id}">${esc(p.name)}</a><p>${esc(p.tag)}</p>
          <div class="qv-qty"><button data-dec aria-label="Decrease">−</button><span>${qty}</span><button data-inc aria-label="Increase">+</button></div></div>
        <div class="qv-line-r"><b>${money(p.price * qty)}</b><button class="qv-link" data-remove>Remove</button></div>
      </div>`).join('');
    const sub = subtotal(cart);
    foot.innerHTML = `<div class="qv-row"><span>Subtotal</span><b>${money(sub)}</b></div>
      <p class="qv-note">Delivery details and payment are next.</p>
      <button class="qv-btn qv-btn-full" data-checkout-cart>Checkout · ${money(sub + shipping(sub))}</button>
      <button class="qv-btn qv-btn-ghost qv-btn-full" data-close-cart>Continue shopping</button>`;
  }

  /* ---------------- checkout + payment ---------------- */
  const modal = $('#qv-checkout'), mcard = $('#qv-checkout-card');
  let co = null; // current checkout session
  const PAY = {
    upi: { label: 'UPI', sub: 'Google Pay · PhonePe · Paytm · BHIM', ic: '⇄' },
    card: { label: 'Credit / Debit card', sub: 'Visa · Mastercard · RuPay', ic: '▭' },
    netbanking: { label: 'Net banking', sub: 'All major Indian banks', ic: '⌂' },
    cod: { label: 'Cash on delivery', sub: 'Pay when your lamp arrives', ic: '₹' }
  };
  const online = m => m !== 'cod';

  function openCheckout(items, fromCart) {
    items = items.filter(i => byId(i.id));
    if (!items.length) return;
    closeCart();
    co = { items, fromCart, step: 1, method: 'upi', d: ls.get('qorvena-addr', {}) };
    drawCheckout(); modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('qv-lock');
  }
  function closeCheckout() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); document.body.classList.remove('qv-lock'); co = null; }

  function summaryHTML() {
    const sub = subtotal(co.items), sh = shipping(sub), tot = sub + sh;
    co.total = tot;
    return `<div class="qv-sum"><h3>Order summary</h3>
      ${lineItems(co.items).map(({ p, qty }) => `<div class="qv-sum-line"><span class="qv-sum-img"><img src="${IMG(p.img)}" alt=""><i>${qty}</i></span><span>${esc(p.name)}</span><b>${money(p.price * qty)}</b></div>`).join('')}
      <div class="qv-row"><span>Subtotal</span><b>${money(sub)}</b></div>
      ${sh ? `<div class="qv-row"><span>Delivery</span><b>${money(sh)}</b></div>` : `<div class="qv-row"><span>Delivery</span><span class="qv-muted">Confirmed by our team</span></div>`}
      <div class="qv-row qv-total"><span>Total</span><b>${money(tot)}</b></div></div>`;
  }
  const stepsBar = n => `<ol class="qv-steps"><li class="${n >= 1 ? 'on' : ''}">1 Delivery</li><li class="${n >= 2 ? 'on' : ''}">2 Payment</li><li class="${n >= 3 ? 'on' : ''}">3 Done</li></ol>`;

  function drawCheckout() {
    const d = co.d;
    if (co.step === 1) {
      mcard.innerHTML = `<button class="qv-x qv-x-abs" data-close-checkout aria-label="Close">×</button>
      <div class="qv-co-grid"><div class="qv-co-main">
        <img class="qv-co-logo" src="${BASE}images/logo.png" alt="Qorvena">${stepsBar(1)}
        <h2>Delivery details</h2>
        <form id="qv-form" novalidate class="qv-form">
          <label>Full name<input name="name" required autocomplete="name" value="${esc(d.name || '')}"></label>
          <div class="qv-2"><label>Mobile number<input name="phone" required inputmode="numeric" maxlength="10" pattern="[6-9][0-9]{9}" autocomplete="tel" placeholder="10-digit number" value="${esc(d.phone || '')}"></label>
          <label>Email <small>(optional)</small><input name="email" type="email" autocomplete="email" value="${esc(d.email || '')}"></label></div>
          <label>Full address<textarea name="address" required rows="2" autocomplete="street-address" placeholder="House no., street, area, landmark">${esc(d.address || '')}</textarea></label>
          <div class="qv-3"><label>City<input name="city" required autocomplete="address-level2" value="${esc(d.city || '')}"></label>
          <label>State<input name="state" required autocomplete="address-level1" value="${esc(d.state || 'Delhi')}"></label>
          <label>Pincode<input name="pin" required inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="postal-code" value="${esc(d.pin || '')}"></label></div>
          <p class="qv-err" id="qv-err" role="alert"></p>
          <button class="qv-btn qv-btn-full" type="submit">Continue to payment →</button>
        </form></div>${summaryHTML()}</div>`;
    } else if (co.step === 2) {
      const methods = Object.entries(PAY).map(([k, v]) => `
        <label class="qv-pay ${co.method === k ? 'sel' : ''}"><input type="radio" name="pay" value="${k}" ${co.method === k ? 'checked' : ''}>
          <span class="qv-pay-ic">${v.ic}</span><span><b>${v.label}</b><small>${v.sub}</small></span><span class="qv-radio"></span></label>
        ${co.method === k ? `<div class="qv-pay-panel">${payPanel(k)}</div>` : ''}`).join('');
      const razor = !!C.razorpayKey && online(co.method);
      mcard.innerHTML = `<button class="qv-x qv-x-abs" data-close-checkout aria-label="Close">×</button>
      <div class="qv-co-grid"><div class="qv-co-main">
        <img class="qv-co-logo" src="${BASE}images/logo.png" alt="Qorvena">${stepsBar(2)}
        <h2>Choose payment method</h2>
        <div class="qv-pays">${methods}</div>
        <div class="qv-ship-to"><b>Deliver to</b><p>${esc(co.d.name)} · ${esc(co.d.phone)}<br>${esc(co.d.address)}, ${esc(co.d.city)}, ${esc(co.d.state)} ${esc(co.d.pin)}</p><button class="qv-link" data-back>Edit</button></div>
        <button class="qv-btn qv-btn-full" data-place>${co.method === 'cod' ? 'Place order' : (razor ? 'Pay securely' : 'Place order')} · ${money(co.total)}</button>
        <p class="qv-secure">🔒 Your details are used only to process this order.</p>
      </div>${summaryHTML()}</div>`;
    } else {
      const o = co.order;
      const upi = (o.method === 'upi' && C.upiId && !o.paid) ? `upi://pay?pa=${encodeURIComponent(C.upiId)}&pn=${encodeURIComponent('Qorvena')}&am=${o.total}&cu=INR&tn=${encodeURIComponent('Order ' + o.id)}` : '';
      mcard.innerHTML = `<button class="qv-x qv-x-abs" data-close-checkout aria-label="Close">×</button>
      <div class="qv-done"><img class="qv-co-logo" src="${BASE}images/logo.png" alt="Qorvena">${stepsBar(3)}
        <div class="qv-tick">✓</div><h2>Thank you, ${esc(o.cust.name.split(' ')[0])}!</h2>
        <p>Your order <b>${o.id}</b> is placed.${o.paid ? ' Payment received.' : (o.method === 'cod' ? ' You will pay cash on delivery.' : ' Please complete the payment below.')}</p>
        <div class="qv-done-box"><div class="qv-row"><span>Total</span><b>${money(o.total)}</b></div><div class="qv-row"><span>Payment</span><b>${PAY[o.method].label}${o.paid ? ' · Paid' : ''}</b></div></div>
        ${upi ? `<a class="qv-btn qv-btn-full" href="${upi}">Pay ${money(o.total)} with UPI app</a>` : ''}
        <a class="qv-btn qv-btn-wa qv-btn-full" href="${waLink(o)}" target="_blank" rel="noopener">Confirm order on WhatsApp</a>
        <p class="qv-note">Send this message so our team can confirm your order${(!o.paid && o.method !== 'cod' && !upi) ? ' and share a secure payment link' : ''}.</p>
        <button class="qv-btn qv-btn-ghost qv-btn-full" data-close-checkout>Continue shopping</button></div>`;
    }
  }
  function payPanel(k) {
    if (k === 'cod') return '<p>Pay in cash (or UPI) to our delivery partner when your order arrives.</p>';
    if (C.razorpayKey) return '<p>A secure payment window will open next to complete your payment.</p>';
    if (k === 'upi') return C.upiId
      ? '<p>After placing the order you can pay instantly in any UPI app (Google Pay, PhonePe, Paytm, BHIM).</p>'
      : '<p>Place your order and our team will share a UPI payment request / QR on WhatsApp within minutes.</p>';
    return '<p>Place your order and our team will share a secure payment link on WhatsApp to pay by ' + (k === 'card' ? 'card' : 'net banking') + '.</p>';
  }
  function waLink(o) {
    const lines = o.items.map(i => `• ${i.qty} × ${i.name} — ${money(i.price * i.qty)}`).join('\n');
    const msg = `Hello Qorvena, I placed order ${o.id}.\n\n${lines}\n\nTotal: ${money(o.total)}\nPayment: ${PAY[o.method].label}${o.paid ? ' (paid, ref ' + o.payRef + ')' : ''}\n\nName: ${o.cust.name}\nPhone: ${o.cust.phone}\nAddress: ${o.cust.address}, ${o.cust.city}, ${o.cust.state} ${o.cust.pin}`;
    return `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}`;
  }
  function finalize(paid, payRef) {
    const o = {
      id: 'QV-' + Date.now().toString(36).toUpperCase().slice(-6), at: new Date().toISOString(), method: co.method, paid: !!paid, payRef: payRef || '',
      total: co.total, cust: co.d, items: lineItems(co.items).map(l => ({ id: l.p.id, name: l.p.name, price: l.p.price, qty: l.qty }))
    };
    ls.set('qorvena-orders', [...ls.get('qorvena-orders', []), o]);
    if (co.fromCart) { cart = []; persist(); }
    co.order = o; co.step = 3; drawCheckout();
    try { window.open(waLink(o), '_blank', 'noopener'); } catch (e) { /* popup blocked – the WhatsApp button is shown */ }
  }
  function loadRazorpay() {
    return new Promise((res, rej) => {
      if (window.Razorpay) return res();
      const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = res; s.onerror = rej; document.head.append(s);
    });
  }
  async function place() {
    if (online(co.method) && C.razorpayKey) {
      try {
        await loadRazorpay();
        const rz = new window.Razorpay({
          key: C.razorpayKey, amount: co.total * 100, currency: 'INR', name: 'Qorvena', description: 'Lighting order',
          image: BASE + 'images/favicon.png', prefill: { name: co.d.name, contact: co.d.phone, email: co.d.email || '' },
          config: { display: { preferences: { show_default_blocks: true } } },
          handler: r => finalize(true, r.razorpay_payment_id), theme: { color: '#ad8753' }
        });
        rz.open(); return;
      } catch (e) { toast('Payment window could not open — placing order instead'); }
    }
    finalize(false);
  }

  /* ---------------- product cards / grids ---------------- */
  function cardHTML(p) {
    const o = off(p);
    return `<article class="qv-card" data-id="${p.id}">
      <a class="qv-card-img" href="${PAGE + p.id}" aria-label="${esc(p.name)} details"><img src="${IMG(p.img)}" alt="${esc(p.name)}" loading="lazy" width="600" height="600">
        ${p.badge ? `<span class="qv-ribbon">${esc(p.badge)}</span>` : ''}${o ? `<span class="qv-off">-${o}%</span>` : ''}</a>
      <div class="qv-card-body"><p class="qv-tag">${esc(p.tag)}</p><h3><a href="${PAGE + p.id}">${esc(p.name)}</a></h3>
        <p class="qv-price"><b>${money(p.price)}</b>${p.mrp ? `<s>${money(p.mrp)}</s>` : ''}</p>
        <div class="qv-actions"><button class="qv-btn qv-btn-ghost" data-add="${p.id}">Add to cart</button><button class="qv-btn" data-buy="${p.id}">Buy now</button></div></div></article>`;
  }
  const CATS = [['all', 'All'], ['table', 'Table lamps'], ['floor', 'Floor lamps'], ['pendant', 'Pendant lights'], ['wall', 'Wall lights']];
  const ROOMS = { living: 'Living room', bedroom: 'Bedroom', study: 'Study & work', dining: 'Dining' };

  function initGrid() {
    const mount = $('#shop-grid'); if (!mount) return;
    const q = new URLSearchParams(location.search);
    let cat = q.get('cat') || 'all', room = q.get('room') || '', term = (q.get('q') || '').trim().toLowerCase();
    const hay = p => (p.name + ' ' + p.tag + ' ' + p.cat + ' lamp light ' + p.rooms.join(' ') + ' ' + p.desc).toLowerCase();
    const draw = () => {
      $('.qv-filters', mount).innerHTML = CATS.map(([k, l]) => `<button class="${cat === k ? 'on' : ''}" data-cat="${k}">${l}</button>`).join('')
        + (room ? `<button class="on qv-room-chip" data-room="">${ROOMS[room]} ×</button>` : '')
        + (term ? `<button class="on qv-room-chip" data-term="">Search: ${esc(term)} ×</button>` : '');
      const words = term.split(/\s+/).filter(Boolean);
      const list = P.filter(p => (cat === 'all' || p.cat === cat) && (!room || p.rooms.includes(room)) && words.every(w => hay(p).includes(w)));
      $('.qv-grid', mount).innerHTML = list.length ? list.map(cardHTML).join('') : '<p class="qv-none">No lamps in this filter yet — try another one.</p>';
    };
    mount.innerHTML = '<div class="qv-filters"></div><div class="qv-grid"></div>'; draw();
    mount.addEventListener('click', e => {
      const c = e.target.closest('[data-cat]'), r = e.target.closest('[data-room]'), t = e.target.closest('[data-term]');
      if (c) { cat = c.dataset.cat; draw(); } else if (r) { room = ''; draw(); } else if (t) { term = ''; $$('.qvh-search input,.qvh-msearch input').forEach(i => i.value = ''); draw(); }
    });
    window.qvFilterRoom = k => { room = k; cat = 'all'; draw(); };
  }

  function initRooms() {
    $$('[data-room-tile]').forEach(t => t.addEventListener('click', e => {
      e.preventDefault();
      if (window.qvFilterRoom) { window.qvFilterRoom(t.dataset.roomTile); $('#shop-all').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else location.href = BASE + 'pages/collections.html?room=' + t.dataset.roomTile;
    }));
  }

  /* ---------------- product page ---------------- */
  function initProduct() {
    const root = $('#product-root'); if (!root) return;
    const id = new URLSearchParams(location.search).get('id');
    const p = byId(id);
    if (!p) { root.innerHTML = `<div class="qv-pd-miss"><h1>We couldn't find that lamp</h1><p>It may have moved. Browse the full collection instead.</p><a class="qv-btn" href="collections.html">View collections</a></div>`; return; }
    document.title = p.name + ' | qorvena';
    const o = off(p); let qty = 1;
    const cats = { table: 'Table lamp', floor: 'Floor lamp', pendant: 'Pendant light', wall: 'Wall light' };
    const more = P.filter(x => x.id !== p.id).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 4);
    root.innerHTML = `
    <div class="qv-crumb" aria-label="Breadcrumb"><a href="../index.html">Home</a> / <a href="collections.html">Collections</a> / <a href="collections.html?cat=${p.cat}">${cats[p.cat]}s</a> / <span>${esc(p.name)}</span></div>
    <div class="qv-pd">
      <div class="qv-pd-img"><img src="${IMG(p.img)}" alt="${esc(p.name)}">${p.badge ? `<span class="qv-ribbon">${esc(p.badge)}</span>` : ''}</div>
      <div class="qv-pd-info">
        <p class="qv-eyebrow">${cats[p.cat].toUpperCase()}</p><h1>${esc(p.name)}</h1><p class="qv-tag">${esc(p.tag)}</p>
        <p class="qv-pd-price"><b>${money(p.price)}</b>${p.mrp ? `<s>${money(p.mrp)}</s>` : ''}${o ? `<em>${o}% off</em>` : ''}</p>
        <p class="qv-pd-desc">${esc(p.desc)}</p>
        <div class="qv-pd-buy"><div class="qv-qty qv-qty-lg"><button id="pd-dec" aria-label="Decrease">−</button><span id="pd-q">1</span><button id="pd-inc" aria-label="Increase">+</button></div>
          <button class="qv-btn" id="pd-add">Add to cart</button><button class="qv-btn qv-btn-dark" id="pd-buy">Buy now</button></div>
        <ul class="qv-pd-points"><li><b>Pay your way</b> UPI, card, net banking or cash on delivery</li><li><b>Need help choosing?</b> <a target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent('Hello Qorvena, I have a question about ' + p.name)}">Ask us on WhatsApp</a></li></ul>
        <dl class="qv-spec"><div><dt>Category</dt><dd>${cats[p.cat]}</dd></div><div><dt>Material & finish</dt><dd>${esc(p.tag)}</dd></div>${p.size ? `<div><dt>Size</dt><dd>${esc(p.size)}</dd></div>` : ''}<div><dt>Best for</dt><dd>${p.rooms.map(r => ROOMS[r]).join(', ')}</dd></div></dl>
      </div></div>
    <section class="qv-more"><h2>You may also like</h2><div class="qv-grid">${more.map(cardHTML).join('')}</div></section>`;
    const set = n => { qty = Math.max(1, Math.min(20, n)); $('#pd-q').textContent = qty; };
    $('#pd-dec').onclick = () => set(qty - 1); $('#pd-inc').onclick = () => set(qty + 1);
    $('#pd-add').onclick = () => addToCart(p.id, qty);
    $('#pd-buy').onclick = () => openCheckout([{ id: p.id, qty }], false);
  }

  /* ---------------- hero slider (home) ---------------- */
  function initHero() {
    const hero = $('#hero'); if (!hero) return;
    const ids = ['noor-arc-floor-lamp', 'zoya-glass-globe-lamp', 'aurelia-brass-table-lamp', 'sunbeam-floor-lamp', 'serene-pleated-table-lamp', 'diya-mushroom-lamp', 'meher-ceramic-table-lamp'];
    const items = ids.map(byId).filter(Boolean), n = items.length;
    const stage = $('#qh-stage'), card = $('#qh-card'), dots = $('#qh-dots'), look = $('#qh-look');
    let cur = 0, timer = null;
    stage.innerHTML = items.map((p, i) => `<button class="qh-slide" data-i="${i}" aria-label="${esc(p.name)}"><span class="qh-shadow"></span><img src="${IMG(p.img)}" alt="${esc(p.name)}" width="900" height="900" ${i < 3 ? '' : 'loading="lazy"'}></button>`).join('');
    dots.innerHTML = items.map((p, i) => `<button data-i="${i}" aria-label="Look ${i + 1}: ${esc(p.name)}">${i + 1}</button>`).join('');
    const slides = $$('.qh-slide', stage), dotB = $$('button', dots);
    function paint(animateCard) {
      slides.forEach((s, i) => {
        const pos = (i - cur + n) % n;
        s.dataset.pos = Math.min(pos, 3);
        s.style.zIndex = 10 - Math.min(pos, 9);
        s.tabIndex = pos > 2 ? -1 : 0;
        s.setAttribute('aria-label', pos === 0 ? `${items[i].name} — view details` : `Bring ${items[i].name} to the front`);
      });
      dotB.forEach((d, i) => { d.classList.toggle('on', i === cur); d.setAttribute('aria-pressed', i === cur); });
      const p = items[cur], nx = items[(cur + 1) % n], o = off(p);
      look.innerHTML = `<p class="qh-look-n">Look <span>${cur + 1}</span></p><p class="qh-look-t">${esc(p.name)}</p><a class="qh-look-a" href="${PAGE + p.id}">Shop the look</a>`;
      const html = `<a class="qh-card-img" href="${PAGE + p.id}"><img src="${IMG(p.img)}" alt="${esc(p.name)}">${p.badge ? `<span class="qv-ribbon">${esc(p.badge)}</span>` : ''}</a>
        <div class="qh-card-body"><p class="qv-tag">${esc(p.tag)}</p><h2><a href="${PAGE + p.id}">${esc(p.name)}</a></h2>
        <p class="qv-price"><b>${money(p.price)}</b>${p.mrp ? `<s>${money(p.mrp)}</s>` : ''}${o ? `<em>-${o}%</em>` : ''}</p>
        <div class="qv-actions"><button class="qv-btn qv-btn-ghost" data-add="${p.id}">Add to cart</button><button class="qv-btn" data-buy="${p.id}">Buy now</button></div>
        <a class="qv-link" href="${PAGE + p.id}">View details →</a></div>
        <button class="qh-next" data-next aria-label="Show next product"><img src="${IMG(nx.img)}" alt=""><span><small>Up next</small>${esc(nx.name)}</span><i>→</i></button>`;
      if (animateCard) { card.classList.add('swap'); setTimeout(() => { card.innerHTML = html; card.classList.remove('swap'); }, 200); } else card.innerHTML = html;
    }
    function go(i, user) { cur = ((i % n) + n) % n; paint(true); if (user) restart(); }
    function restart() { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => { if (!document.hidden && !hero.matches(':hover')) go(cur + 1); }, 4500); }
    stage.addEventListener('click', e => {
      const s = e.target.closest('.qh-slide'); if (!s) return;
      const i = +s.dataset.i; if (i === cur) location.href = PAGE + items[i].id; else go(i, true);
    });
    dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i, true); });
    card.addEventListener('click', e => { if (e.target.closest('[data-next]')) go(cur + 1, true); });
    paint(false); restart();
  }

  /* ---------------- site-wide click handling ---------------- */
  document.addEventListener('click', e => {
    const t = e.target;
    let el;
    if ((el = t.closest('[data-add]'))) { e.preventDefault(); addToCart(el.dataset.add); return; }
    if ((el = t.closest('[data-buy]'))) { e.preventDefault(); openCheckout([{ id: el.dataset.buy, qty: 1 }], false); return; }
    if (t.closest('button[aria-label^="Open cart"], [data-open-cart]')) { e.preventDefault(); openCart(); return; }
    if (t.closest('[data-close-cart]')) { closeCart(); return; }
    if (t.closest('[data-checkout-cart]')) { openCheckout(cart.map(i => ({ ...i })), true); return; }
    if (t.closest('[data-close-checkout]') || t === modal) { closeCheckout(); return; }
    if (t.closest('[data-back]')) { co.step = 1; drawCheckout(); return; }
    if (t.closest('[data-place]')) { place(); return; }
    if ((el = t.closest('.qv-line'))) {
      const id = el.dataset.id, l = cart.find(i => i.id === id);
      if (t.closest('[data-inc]')) setQty(id, l.qty + 1);
      else if (t.closest('[data-dec]')) setQty(id, l.qty - 1);
      else if (t.closest('[data-remove]')) setQty(id, 0);
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'qv-form') return;
    e.preventDefault();
    const f = e.target, err = $('#qv-err');
    const bad = $$('input,textarea', f).find(i => !i.value.trim() && i.required) || $$('input', f).find(i => i.pattern && i.value && !new RegExp('^' + i.pattern + '$').test(i.value.trim()));
    if (bad) { err.textContent = bad.name === 'phone' ? 'Enter a valid 10-digit mobile number.' : bad.name === 'pin' ? 'Enter a 6-digit pincode.' : 'Please fill in the highlighted field.'; bad.focus(); return; }
    const d = Object.fromEntries(new FormData(f).entries()); Object.keys(d).forEach(k => d[k] = d[k].trim());
    co.d = d; ls.set('qorvena-addr', d); co.step = 2; drawCheckout();
  });
  document.addEventListener('change', e => {
    if (e.target.name === 'pay' && co) { co.method = e.target.value; drawCheckout(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (co) closeCheckout(); else closeCart(); } });

  /* home page: tiles in "Top Collections", quick-view buttons, 3D rack */
  function initHomeLinks() {
    const nameOf = s => (s.replace(/^Quick view\s+/, '').replace(/,\s*[₹R].*$/, '')).trim();
    const goName = name => { const p = P.find(x => x.name === name); if (p) { location.href = PAGE + p.id; return true; } return false; };
    document.addEventListener('click', e => {
      const b = e.target.closest('button[aria-label^="Quick view"]');
      if (b && !b.closest('#qh-card') && goName(nameOf(b.getAttribute('aria-label')))) { e.preventDefault(); e.stopPropagation(); return; }
      const a = e.target.closest('article a[href="#best-selling"], article h3 a');
      if (a) { const art = a.closest('article'); const nm = ($('h3', art)?.textContent || '').trim(); if (goName(nm)) { e.preventDefault(); e.stopPropagation(); } }
    }, true);
    // rack uses pointer capture for dragging, which swallows the click -> detect a tap ourselves
    const rack = $('.rack-spotlight'); let down = null;
    if (rack) {
      rack.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; }, true);
      rack.addEventListener('pointerup', e => {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
        down = null;
        const hit = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest && x.closest('button[aria-label^="Quick view"]')).find(Boolean);
        if (hit) goName(nameOf(hit.getAttribute('aria-label')));
      }, true);
    }
  }

  /* ---------------- unified header: mobile menu, search prefill ---------------- */
  const setMenu = open => {
    document.body.classList.toggle('qvh-open', open);
    document.body.classList.toggle('qv-lock', open || document.body.classList.contains('qv-cart-open'));
    const m = $('#qvh-menu'); if (m) m.setAttribute('aria-hidden', String(!open));
    $$('[data-open-menu]').forEach(b => b.setAttribute('aria-expanded', String(open)));
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-open-menu]')) setMenu(true);
    else if (e.target.closest('[data-close-menu]') || e.target.closest('#qvh-menu a')) setMenu(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  matchMedia('(min-width: 901px)').addEventListener?.('change', ev => { if (ev.matches) setMenu(false); });
  const qTerm = new URLSearchParams(location.search).get('q');
  if (qTerm) $$('.qvh-search input,.qvh-msearch input').forEach(i => i.value = qTerm);

  /* fade-in for the editorial sections on the home page */
  const reveal = $$('.q-extra-section');
  if ('IntersectionObserver' in window) {
    const ob = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('q-visible'); ob.unobserve(x.target); } }), { threshold: .08 });
    reveal.forEach(x => ob.observe(x));
  } else reveal.forEach(x => x.classList.add('q-visible'));

  wireCartButtons(); renderBadge(); renderCart();
  initGrid(); initRooms(); initProduct(); initHero();
  if ($('#hero')) initHomeLinks();
  window.qorvena = { addToCart, openCart, openCheckout };
})();
