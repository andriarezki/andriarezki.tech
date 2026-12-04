/* Warkop POS Pro demo: kasir, stok, kasbon (utang pelanggan), struk WhatsApp, tutup kasir, laporan 7 hari, ekspor CSV, offline (PWA). Data fiktif di localStorage. */
(function () {
  const KEY = 'pos_demo_v2';
  const DAY = 86400000;
  const MENU = [
    ['m1', 'Kopi Hitam', 'Black Coffee', 5000, 'coffee', 60], ['m2', 'Kopi Susu', 'Milk Coffee', 8000, 'coffee', 45], ['m3', 'Es Teh', 'Iced Tea', 4000, 'drink', 50],
    ['m4', 'Teh Tarik', 'Pulled Tea', 9000, 'drink', 30], ['m5', 'Air Mineral', 'Mineral Water', 3000, 'drink', 4], ['m6', 'Mi Goreng', 'Fried Noodles', 10000, 'food', 25],
    ['m7', 'Mi Rebus Telur', 'Noodle Soup + Egg', 12000, 'food', 25], ['m8', 'Nasi Goreng', 'Fried Rice', 15000, 'food', 20], ['m9', 'Roti Bakar', 'Toasted Bread', 10000, 'food', 18],
    ['m10', 'Pisang Goreng', 'Fried Banana', 7000, 'snack', 6], ['m11', 'Mendoan', 'Tempeh Fritters', 6000, 'snack', 22], ['m12', 'Tahu Isi', 'Stuffed Tofu', 6000, 'snack', 20],
  ].map(([id, id_, en, price, cat, st]) => ({ id, n: { id: id_, en }, price, cat, on: true, st }));
  const seed = () => {
    let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280; const sales = []; const now = Date.now();
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const start = d0.getTime(); let no = 1000;
    for (let d = 6; d >= 0; d--) {
      const n = d === 0 ? 9 : 11 + Math.floor(rnd() * 8);
      for (let i = 0; i < n; i++) {
        const lines = []; const k = 1 + Math.floor(rnd() * 3);
        for (let j = 0; j < k; j++) { const m = MENU[Math.floor(rnd() * MENU.length)]; if (!lines.find((l) => l.id === m.id)) lines.push({ id: m.id, q: 1 + Math.floor(rnd() * 2), p: m.price }); }
        const at = d === 0 ? Math.min(now - 60000, start + (7 + i * 1.1) * 3600000) : start - d * DAY + (8 + rnd() * 12) * 3600000;
        const r = rnd(); sales.push({ no: no++, at, lines, pay: r > 0.4 ? 'cash' : r > 0.12 ? 'qris' : 'bon', cid: r <= 0.12 ? (rnd() > 0.5 ? 'c1' : 'c2') : null });
      }
    }
    sales.sort((a, b) => a.at - b.at); sales.forEach((x, i) => { x.no = 1000 + i; });
    const cust = [{ id: 'c1', name: 'Pak Haji Rahman', phone: '081200000001' }, { id: 'c2', name: 'Mbak Sari', phone: '081200000002' }, { id: 'c3', name: 'Bang Ujang', phone: '081200000003' }];
    const debts = sales.filter((x) => x.pay === 'bon').map((x) => ({ cid: x.cid, at: x.at, amt: x.lines.reduce((a, l) => a + l.q * l.p, 0), kind: 'bon', ref: x.no }));
    debts.push({ cid: 'c3', at: now - 3 * DAY, amt: 45000, kind: 'bon', ref: 0 });
    return { menu: JSON.parse(JSON.stringify(MENU)), sales, next: 1000 + sales.length, cust, debts, closings: [], open: 200000, nc: 4 };
  };
  let D = ARZ.store.get(KEY, null) || seed();
  let cart = {}, pay = 'cash', cat = 'all', cid = '', newName = '', newPhone = '', last = null, closeCash = '';
  const save = () => ARZ.store.set(KEY, D);
  const item = (id) => D.menu.find((m) => m.id === id);
  const total = (lines) => lines.reduce((a, l) => a + l.q * l.p, 0);
  const cartLines = () => Object.entries(cart).filter(([, q]) => q > 0).map(([id, q]) => ({ id, q, p: item(id).price }));
  const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const balance = (id) => D.debts.filter((x) => x.cid === id).reduce((a, x) => a + (x.kind === 'bon' ? x.amt : -x.amt), 0);
  const todaySales = () => D.sales.filter((s) => s.at >= startOfDay(Date.now()));
  const CATS = ['all', 'coffee', 'drink', 'food', 'snack'];
  const digits = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('0') ? '62' + d.slice(1) : d; };

  const T = {
    id: { tab_kasir: 'Kasir', tab_laporan: 'Laporan', tab_kasbon: 'Kasbon', tab_menu: 'Menu & Stok', all: 'Semua', coffee: 'Kopi', drink: 'Minuman', food: 'Makanan', snack: 'Camilan', cart: 'Pesanan', empty: 'Belum ada pesanan. Ketuk menu untuk menambah.', total: 'Total', cash: 'Tunai', qris: 'QRIS', bon: 'Kasbon', pay: 'Bayar', clear: 'Kosongkan',
      rev: 'Omzet hari ini', trx: 'Transaksi', avg: 'Rata-rata per nota', top: 'Menu terlaris', recent: 'Transaksi terakhir', time: 'Jam', items: 'Item', method: 'Metode', price: 'Harga', avail: 'Tersedia', menuHint: 'Atur harga, stok, dan sembunyikan menu yang habis.', pcs: 'pcs', stock: 'Stok', low: 'Stok tipis', out: 'Habis', restock: '+10 stok',
      week: 'Omzet 7 hari terakhir', exportCsv: 'Ekspor CSV (Excel)', closeTitle: 'Tutup kasir', openCash: 'Kas awal', cashSales: 'Penjualan tunai', expected: 'Seharusnya ada di laci', counted: 'Uang di laci (hitung)', diff: 'Selisih', closeBtn: 'Simpan tutup kasir', closings: 'Riwayat tutup kasir', closed: 'Tutup kasir tersimpan', match: 'Pas', over: 'Lebih', short: 'Kurang',
      cust: 'Pelanggan', pickCust: 'Pilih pelanggan', newCust: 'Pelanggan baru', name: 'Nama', phone: 'No. WhatsApp', needCust: 'Pilih atau isi pelanggan untuk kasbon', owes: 'Utang', settle: 'Bayar', amount: 'Jumlah', remind: 'Ingatkan lewat WhatsApp', noDebt: 'Lunas', totalDebt: 'Total kasbon beredar', paidDebt: 'Pembayaran kasbon dicatat', maxStock: 'Stok tidak cukup',
      receipt: 'Struk', sendWa: 'Kirim ke WhatsApp', print: 'Cetak', close: 'Tutup', paid: 'Pembayaran berhasil, nota #', shop: 'Warkop Demo', thanks: 'Terima kasih sudah mampir!', customer: 'Pelanggan' },
    en: { tab_kasir: 'Register', tab_laporan: 'Reports', tab_kasbon: 'Tab (credit)', tab_menu: 'Menu & Stock', all: 'All', coffee: 'Coffee', drink: 'Drinks', food: 'Food', snack: 'Snacks', cart: 'Order', empty: 'No items yet. Tap a menu item to add.', total: 'Total', cash: 'Cash', qris: 'QRIS', bon: 'On tab', pay: 'Pay', clear: 'Clear',
      rev: 'Revenue today', trx: 'Transactions', avg: 'Average per receipt', top: 'Best sellers', recent: 'Latest transactions', time: 'Time', items: 'Items', method: 'Method', price: 'Price', avail: 'Available', menuHint: 'Set prices and stock, and hide items that sold out.', pcs: 'pcs', stock: 'Stock', low: 'Low stock', out: 'Sold out', restock: '+10 stock',
      week: 'Revenue, last 7 days', exportCsv: 'Export CSV (Excel)', closeTitle: 'Close register', openCash: 'Opening cash', cashSales: 'Cash sales', expected: 'Expected in drawer', counted: 'Cash in drawer (counted)', diff: 'Difference', closeBtn: 'Save closing', closings: 'Closing history', closed: 'Closing saved', match: 'Exact', over: 'Over', short: 'Short',
      cust: 'Customer', pickCust: 'Pick customer', newCust: 'New customer', name: 'Name', phone: 'WhatsApp number', needCust: 'Pick or enter a customer for credit', owes: 'Owes', settle: 'Pay', amount: 'Amount', remind: 'Remind on WhatsApp', noDebt: 'Settled', totalDebt: 'Total credit outstanding', paidDebt: 'Payment recorded', maxStock: 'Not enough stock',
      receipt: 'Receipt', sendWa: 'Send on WhatsApp', print: 'Print', close: 'Close', paid: 'Payment done, receipt #', shop: 'Demo Warkop', thanks: 'Thank you for stopping by!', customer: 'Customer' },
  };

  const receiptText = (c, s) => {
    const L = c.lang; const cu = s.cid ? D.cust.find((x) => x.id === s.cid) : null;
    const rows = s.lines.map((l) => `${item(l.id).n[L]} ${l.q} x ${c.num(l.p)} = ${c.num(l.q * l.p)}`).join('\n');
    return `${c.t('shop')}\n#${s.no} · ${c.date(s.at)} ${c.time(s.at)}\n--------------------------\n${rows}\n--------------------------\n${c.t('total')}: ${c.money(total(s.lines))}\n${c.t('method')}: ${c.t(s.pay)}${cu ? '\n' + c.t('customer') + ': ' + cu.name : ''}\n\n${c.t('thanks')}`;
  };

  const modal = (c) => {
    if (!last) return '';
    const txt = receiptText(c, last); const cu = last.cid ? D.cust.find((x) => x.id === last.cid) : null;
    const wa = 'https://wa.me/' + (cu ? digits(cu.phone) : '') + '?text=' + encodeURIComponent(txt);
    return `<div class="modal"><div class="card"><h3>${c.ic('receipt')} ${c.t('receipt')} #${last.no}</h3><div class="mono print-area">${c.esc(txt)}</div>
<div class="row no-print" style="margin-top:12px"><a class="btn primary" href="${wa}" target="_blank" rel="noopener">${c.ic('send')} ${c.t('sendWa')}</a><button class="btn" data-act="print">${c.ic('printer')} ${c.t('print')}</button><button class="btn" data-act="closeReceipt">${c.t('close')}</button></div></div></div>`;
  };

  const csv = (c) => {
    const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const rows = [['no', 'date', 'time', 'items', 'method', 'customer', 'total'].join(',')].concat(D.sales.map((s) => { const cu = s.cid ? D.cust.find((x) => x.id === s.cid) : null; return [s.no, c.date(s.at), c.time(s.at), q(s.lines.map((l) => item(l.id).n[c.lang] + ' x' + l.q).join('; ')), s.pay, q(cu ? cu.name : ''), total(s.lines)].join(','); }));
    const blob = new Blob(['﻿' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sales-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  };

  const view = (c, tab) => {
    const { t, ic, esc, money } = c; const L = c.lang;
    if (tab === 'kasir') {
      const tabs = CATS.map((k) => `<button class="pill ${cat === k ? 'on' : ''}" data-act="cat" data-cat="${k}">${t(k)}</button>`).join('');
      const items = D.menu.filter((m) => m.on && (cat === 'all' || m.cat === cat)).map((m) => `<button class="card" style="text-align:left;cursor:pointer;${m.st <= 0 ? 'opacity:.5' : ''}" data-act="add" data-id="${m.id}"><b>${esc(m.n[L])}</b><div class="muted">${money(m.price)}</div>
${m.st <= 0 ? `<span class="chip bad">${t('out')}</span>` : m.st <= 8 ? `<span class="chip warn">${t('low')}: ${m.st}</span>` : ''} ${cart[m.id] ? `<span class="chip brand">×${cart[m.id]}</span>` : ''}</button>`).join('');
      const lines = cartLines();
      const rows = lines.map((l) => `<div class="row" style="justify-content:space-between;margin:8px 0"><span>${esc(item(l.id).n[L])}<br><small class="muted">${money(l.p)}</small></span><span class="row"><button class="btn sm" data-act="dec" data-id="${l.id}" aria-label="-">${ic('minus')}</button><b>${l.q}</b><button class="btn sm" data-act="add" data-id="${l.id}" aria-label="+">${ic('plus')}</button></span></div>`).join('');
      const bonBox = pay === 'bon' ? `<div class="stack" style="margin-bottom:12px"><select data-f="cid"><option value="">${t('pickCust')}</option>${D.cust.map((x) => `<option value="${x.id}" ${cid === x.id ? 'selected' : ''}>${esc(x.name)}${balance(x.id) > 0 ? ' · ' + t('owes') + ' ' + c.num(balance(x.id)) : ''}</option>`).join('')}</select>
<small class="muted">${t('newCust')}</small><input class="input" data-f="newName" placeholder="${t('name')}" value="${esc(newName)}"><input class="input" data-f="newPhone" placeholder="${t('phone')}" value="${esc(newPhone)}"></div>` : '';
      return `<div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(280px,1fr);align-items:start">
<section><div class="row" style="margin-bottom:12px">${tabs}</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${items}</div></section>
<aside class="card" style="position:sticky;top:76px"><h3>${ic('receipt')} ${t('cart')}</h3>${rows || `<p class="muted">${t('empty')}</p>`}
<hr style="border:0;border-top:1px solid var(--line);margin:12px 0"><div class="row" style="justify-content:space-between;font-size:20px"><span>${t('total')}</span><b>${money(total(lines))}</b></div>
<div class="row" style="margin:12px 0">${['cash', 'qris', 'bon'].map((m) => `<button class="pill ${pay === m ? 'on' : ''}" data-act="pay" data-m="${m}">${t(m)}</button>`).join('')}</div>${bonBox}
<div class="row"><button class="btn primary" style="flex:1" data-act="checkout" ${lines.length ? '' : 'disabled'}>${ic('check')} ${t('pay')}</button><button class="btn" data-act="clear" ${lines.length ? '' : 'disabled'}>${ic('trash')}</button></div></aside></div>`;
    }
    if (tab === 'laporan') {
      const today = todaySales(); const rev = today.reduce((a, s) => a + total(s.lines), 0);
      const qty = {}; today.forEach((s) => s.lines.forEach((l) => { qty[l.id] = (qty[l.id] || 0) + l.q; }));
      const topList = Object.entries(qty).sort((a, b) => b[1] - a[1]).slice(0, 6); const mx = topList.length ? topList[0][1] : 1;
      const bars = topList.map(([id, q]) => `<div style="margin:10px 0"><div class="row" style="justify-content:space-between"><span>${esc(item(id).n[L])}</span><b>${q} ${t('pcs')}</b></div><div class="bar"><i style="width:${(q / mx) * 100}%"></i></div></div>`).join('');
      const recent = today.slice().sort((a, b) => b.at - a.at).slice(0, 8).map((s) => `<tr><td>#${s.no}</td><td>${c.time(s.at)}</td><td>${s.lines.map((l) => esc(item(l.id).n[L]) + ' ×' + l.q).join(', ')}</td><td><span class="chip">${t(s.pay)}</span></td><td class="right"><b>${money(total(s.lines))}</b></td></tr>`).join('');
      const sod = startOfDay(Date.now()); const days = [];
      for (let i = 6; i >= 0; i--) { const a = sod - i * DAY; const v = D.sales.filter((s) => s.at >= a && s.at < a + DAY).reduce((x, s) => x + total(s.lines), 0); days.push([a, v]); }
      const dm = Math.max(1, ...days.map((d) => d[1]));
      const chart = `<div style="display:flex;align-items:flex-end;gap:8px;height:150px">${days.map(([a, v], i) => `<div style="flex:1;text-align:center"><div title="${money(v)}" style="height:${Math.max(4, (v / dm) * 120)}px;background:var(--brand);border-radius:6px 6px 0 0;opacity:${i === 6 ? 1 : .55}"></div><small class="muted">${new Intl.DateTimeFormat(c.lang === 'id' ? 'id-ID' : 'en-GB', { weekday: 'short' }).format(a)}</small></div>`).join('')}</div>`;
      const cashSales = today.filter((s) => s.pay === 'cash').reduce((a, s) => a + total(s.lines), 0); const expected = D.open + cashSales;
      const diff = closeCash === '' ? null : Number(closeCash) - expected;
      const closeBox = `<div class="card"><h3>${ic('wallet')} ${t('closeTitle')}</h3><div class="stack"><div class="row" style="justify-content:space-between"><span>${t('openCash')}</span><input class="input" type="number" data-f="open" value="${D.open}" style="width:140px"></div>
<div class="row" style="justify-content:space-between"><span>${t('cashSales')}</span><b>${money(cashSales)}</b></div><div class="row" style="justify-content:space-between"><span>${t('expected')}</span><b>${money(expected)}</b></div>
<div class="row" style="justify-content:space-between"><span>${t('counted')}</span><input class="input" type="number" data-f="closeCash" value="${closeCash}" style="width:140px"></div>
${diff === null ? '' : `<div class="row" style="justify-content:space-between"><span>${t('diff')}</span><span class="chip ${diff === 0 ? 'ok' : diff > 0 ? 'warn' : 'bad'}">${diff === 0 ? t('match') : (diff > 0 ? t('over') : t('short')) + ' ' + money(Math.abs(diff))}</span></div>`}
<button class="btn primary" data-act="closeDay" ${diff === null ? 'disabled' : ''}>${t('closeBtn')}</button></div>
${D.closings.length ? `<h3 style="margin-top:16px">${t('closings')}</h3>${D.closings.slice(-3).reverse().map((x) => `<div class="row" style="justify-content:space-between"><span class="muted">${c.date(x.at)} ${c.time(x.at)}</span><span class="chip ${x.diff === 0 ? 'ok' : 'warn'}">${x.diff === 0 ? t('match') : (x.diff > 0 ? '+' : '−') + c.num(Math.abs(x.diff))}</span></div>`).join('')}` : ''}</div>`;
      return `<div class="grid g4"><div class="card stat"><small>${t('rev')}</small><b>${money(rev)}</b></div><div class="card stat"><small>${t('trx')}</small><b>${today.length}</b></div><div class="card stat"><small>${t('avg')}</small><b>${money(today.length ? Math.round(rev / today.length) : 0)}</b></div><div class="card stat"><small>${t('totalDebt')}</small><b>${money(D.cust.reduce((a, x) => a + Math.max(0, balance(x.id)), 0))}</b></div></div>
<div class="grid g3" style="margin-top:14px"><div class="card"><h3>${ic('chart')} ${t('week')}</h3>${chart}</div><div class="card"><h3>${t('top')}</h3>${bars || '<p class="muted">–</p>'}</div>${closeBox}</div>
<div class="card" style="margin-top:14px"><h3>${t('recent')}</h3><div class="tablewrap"><table><tr><th>No</th><th>${t('time')}</th><th>${t('items')}</th><th>${t('method')}</th><th class="right">${t('total')}</th></tr>${recent}</table></div></div>
<p class="row" style="margin-top:14px"><button class="btn" data-act="export">${ic('download')} ${t('exportCsv')}</button><button class="btn" data-act="reset">${t('reset')}</button></p>`;
    }
    if (tab === 'kasbon') {
      const rows = D.cust.map((x) => { const b = balance(x.id); const msg = c.lang === 'id' ? `Halo ${x.name}, mengingatkan kasbon di ${t('shop')} sebesar ${money(b)}. Terima kasih 🙏` : `Hi ${x.name}, a friendly reminder about your tab at ${t('shop')}: ${money(b)}. Thank you 🙏`;
        return `<tr><td><b>${esc(x.name)}</b><br><small class="muted">${esc(x.phone)}</small></td><td>${b > 0 ? `<span class="chip bad">${money(b)}</span>` : `<span class="chip ok">${t('noDebt')}</span>`}</td>
<td>${b > 0 ? `<div class="row"><input class="input" type="number" min="0" placeholder="${t('amount')}" value="${b}" style="width:120px"><button class="btn sm primary" data-act="settle" data-id="${x.id}">${t('settle')}</button><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${digits(x.phone)}?text=${encodeURIComponent(msg)}">${ic('send')} ${t('remind')}</a></div>` : ''}</td></tr>`; }).join('');
      return `<div class="card"><h3>${ic('wallet')} ${t('tab_kasbon')}</h3><div class="tablewrap"><table><tr><th>${t('cust')}</th><th>${t('owes')}</th><th></th></tr>${rows}</table></div></div>`;
    }
    const rows = D.menu.map((m) => `<tr><td>${esc(m.n[L])}</td><td><input class="input" type="number" min="0" step="500" value="${m.price}" data-price="${m.id}" style="width:110px"></td><td><input class="input" type="number" min="0" value="${m.st}" data-stock="${m.id}" style="width:80px"> ${m.st <= 0 ? `<span class="chip bad">${t('out')}</span>` : m.st <= 8 ? `<span class="chip warn">${t('low')}</span>` : ''}</td>
<td><button class="btn sm" data-act="restock" data-id="${m.id}">${t('restock')}</button></td><td><label class="row"><input type="checkbox" data-on="${m.id}" ${m.on ? 'checked' : ''}> ${t('avail')}</label></td></tr>`).join('');
    return `<div class="card"><h3>${t('tab_menu')}</h3><p class="muted">${t('menuHint')}</p><div class="tablewrap"><table><tr><th>Menu</th><th>${t('price')}</th><th>${t('stock')}</th><th></th><th></th></tr>${rows}</table></div></div>`;
  };

  ARZ.boot({
    id: 'pos', name: 'Warkop POS', version: '2.0.0', T, view, modal, sw: 'sw.js',
    tabs: [{ id: 'kasir', ic: 'coffee' }, { id: 'laporan', ic: 'chart' }, { id: 'kasbon', ic: 'wallet' }, { id: 'menu', ic: 'store' }],
    login: {
      org: 'Andria Rezki', icon: 'store',
      hi: { id: 'Kasir warkop yang paham kasbon', en: 'A café register that understands credit' },
      lead: { id: 'Dibuat untuk cara jualan warung di Indonesia: ada kasbon pelanggan, struk lewat WhatsApp, tutup kasir harian, dan tetap jalan saat internet putus.', en: 'Built for how Indonesian cafés really sell: customer credit (kasbon), receipts over WhatsApp, daily cash closing, and it keeps working when the internet drops.' },
      feats: [
        { ic: 'wallet', id: { t: 'Kasbon pelanggan', d: 'Catat utang, ingatkan lewat WhatsApp' }, en: { t: 'Customer credit', d: 'Track tabs, remind on WhatsApp' } },
        { ic: 'send', id: { t: 'Struk ke WhatsApp', d: 'Kirim nota ke pelanggan, atau cetak' }, en: { t: 'Receipts to WhatsApp', d: 'Send the receipt, or print it' } },
        { ic: 'clip', id: { t: 'Stok & tutup kasir', d: 'Stok tipis, selisih uang laci' }, en: { t: 'Stock & cash closing', d: 'Low stock, drawer difference' } },
        { ic: 'wifioff', id: { t: 'Jalan tanpa internet', d: 'Dipasang di HP, data tetap aman' }, en: { t: 'Works offline', d: 'Install on the phone, data stays safe' } },
      ],
    },
    onAct(c, a, el) {
      const id = el.dataset.id;
      if (a === 'cat') cat = el.dataset.cat;
      else if (a === 'add') { const m = item(id); if ((cart[id] || 0) + 1 > m.st) c.toast(c.t('maxStock')); else cart[id] = (cart[id] || 0) + 1; }
      else if (a === 'dec') cart[id] = Math.max(0, (cart[id] || 0) - 1);
      else if (a === 'pay') pay = el.dataset.m;
      else if (a === 'clear') cart = {};
      else if (a === 'checkout') {
        const lines = cartLines(); if (!lines.length) return; let who = null;
        if (pay === 'bon') {
          if (cid) who = cid; else if (newName.trim()) { who = 'c' + D.nc++; D.cust.push({ id: who, name: newName.trim(), phone: newPhone.trim() }); }
          else { c.toast(c.t('needCust')); return; }
        }
        const no = D.next++; const sale = { no, at: Date.now(), lines, pay, cid: who }; D.sales.push(sale);
        lines.forEach((l) => { item(l.id).st = Math.max(0, item(l.id).st - l.q); });
        if (pay === 'bon') D.debts.push({ cid: who, at: sale.at, amt: total(lines), kind: 'bon', ref: no });
        save(); last = sale; cart = {}; cid = ''; newName = ''; newPhone = '';
      }
      else if (a === 'closeReceipt') last = null;
      else if (a === 'print') { window.print(); return; }
      else if (a === 'settle') { const v = Math.round(Number(el.closest('tr').querySelector('input').value) || 0); if (v > 0) { D.debts.push({ cid: id, at: Date.now(), amt: Math.min(v, balance(id)), kind: 'pay', ref: 0 }); save(); c.toast(c.t('paidDebt')); } }
      else if (a === 'closeDay') { const exp = D.open + todaySales().filter((s) => s.pay === 'cash').reduce((x, s) => x + total(s.lines), 0); D.closings.push({ at: Date.now(), diff: Number(closeCash) - exp }); closeCash = ''; save(); c.toast(c.t('closed')); }
      else if (a === 'restock') { item(id).st += 10; save(); }
      else if (a === 'export') { csv(c); return; }
      else if (a === 'reset') { D = seed(); save(); cart = {}; last = null; }
      c.rerender();
    },
    onChange(c, el) {
      const f = el.dataset.f;
      if (f === 'cid') { cid = el.value; c.rerender(); }
      else if (f === 'newName') newName = el.value; else if (f === 'newPhone') newPhone = el.value;
      else if (f === 'open') { D.open = Math.max(0, Number(el.value) || 0); save(); c.rerender(); }
      else if (f === 'closeCash') { closeCash = el.value; c.rerender(); }
      else if (el.dataset.price) { item(el.dataset.price).price = Math.max(0, Number(el.value) || 0); save(); }
      else if (el.dataset.stock) { item(el.dataset.stock).st = Math.max(0, Math.round(Number(el.value) || 0)); save(); c.rerender(); }
      else if (el.dataset.on) { item(el.dataset.on).on = el.checked; save(); }
    },
  });
})();
