/* Fleet Ops Pro demo: jadwal perjalanan, P2H (cek kendaraan) wajib sebelum jalan, BBM + biaya per km, pengingat servis per km, surat jalan cetak, kirim ke driver lewat WhatsApp, ekspor CSV, offline (PWA). Data fiktif. */
(function () {
  const KEY = 'fleet_demo_v2';
  const DAY = 86400000;
  const CHECKS = ['tires', 'brakes', 'lights', 'oil', 'fuel', 'docs'];
  const seed = () => {
    const now = Date.now();
    return {
      vehicles: [
        { id: 'v1', plate: 'XX 1001 AA', model: 'Minibus 12 seat', km: 48210, next: 50000 }, { id: 'v2', plate: 'XX 1002 AA', model: 'SUV 7 seat', km: 61800, next: 62500 },
        { id: 'v3', plate: 'XX 1003 AA', model: 'Sedan', km: 33450, next: 40000 }, { id: 'v4', plate: 'XX 1004 AA', model: 'Pickup', km: 90320, next: 90500 },
        { id: 'v5', plate: 'XX 1005 AA', model: 'Minibus 12 seat', km: 27100, next: 30000 }, { id: 'v6', plate: 'XX 1006 AA', model: 'SUV 7 seat', km: 55900, next: 60000 },
      ],
      drivers: [
        { id: 'd1', name: 'Budi Santoso', phone: '081200010001' }, { id: 'd2', name: 'Rina Marlina', phone: '081200010002' }, { id: 'd3', name: 'Joko Prasetyo', phone: '081200010003' },
        { id: 'd4', name: 'Dewi Lestari', phone: '081200010004' }, { id: 'd5', name: 'Agus Salim', phone: '081200010005' },
      ],
      trips: [
        { id: 't1', dest: 'Bandara', who: 'Tim Sales', v: 'v1', d: 'd1', st: 'run', time: '08:00', issues: 0, km: 0 }, { id: 't2', dest: 'Kantor Cabang', who: 'Tim Finance', v: 'v3', d: 'd2', st: 'plan', time: '10:00', issues: 0, km: 0 },
        { id: 't3', dest: 'Gudang Pusat', who: 'Logistik', v: 'v4', d: 'd3', st: 'plan', time: '11:30', issues: 0, km: 0 }, { id: 't4', dest: 'Stasiun', who: 'Tamu', v: 'v5', d: 'd4', st: 'done', time: '07:00', issues: 0, km: 38 },
        { id: 't5', dest: 'Hotel Mawar', who: 'Direksi', v: 'v6', d: 'd5', st: 'done', time: '06:30', issues: 1, km: 52 },
      ],
      fuel: [
        { v: 'v1', at: now - 6 * DAY, l: 42, price: 10000, km: 47800 }, { v: 'v1', at: now - 12 * DAY, l: 40, price: 10000, km: 47100 }, { v: 'v2', at: now - 5 * DAY, l: 48, price: 10000, km: 61500 },
        { v: 'v2', at: now - 14 * DAY, l: 46, price: 10000, km: 60700 }, { v: 'v3', at: now - 4 * DAY, l: 30, price: 10000, km: 33200 }, { v: 'v3', at: now - 15 * DAY, l: 28, price: 10000, km: 32500 },
        { v: 'v4', at: now - 3 * DAY, l: 55, price: 6800, km: 90100 }, { v: 'v4', at: now - 11 * DAY, l: 50, price: 6800, km: 89200 }, { v: 'v5', at: now - 8 * DAY, l: 38, price: 10000, km: 26900 },
        { v: 'v6', at: now - 7 * DAY, l: 44, price: 10000, km: 55600 }, { v: 'v6', at: now - 16 * DAY, l: 41, price: 10000, km: 54800 },
      ],
      n: 6,
    };
  };
  let D = ARZ.store.get(KEY, null) || seed();
  let modal = null; // {k:'p2h'|'finish'|'sheet'|'fuel', id}
  const save = () => ARZ.store.set(KEY, D);
  const veh = (id) => D.vehicles.find((x) => x.id === id); const drv = (id) => D.drivers.find((x) => x.id === id); const trip = (id) => D.trips.find((x) => x.id === id);
  const busy = (kind, id) => D.trips.some((x) => x.st !== 'done' && x[kind] === id);
  const svcLeft = (v) => v.next - v.km; const svcState = (v) => (svcLeft(v) <= 300 ? 'due' : svcLeft(v) <= 1500 ? 'soon' : 'ok');
  const digits = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('0') ? '62' + d.slice(1) : d; };
  const fuelOf = (id) => D.fuel.filter((f) => f.v === id).sort((a, b) => a.km - b.km);
  const costPerKm = (id) => { const f = fuelOf(id); if (f.length < 2) return null; const km = f[f.length - 1].km - f[0].km; const cost = f.slice(1).reduce((a, x) => a + x.l * x.price, 0); return km > 0 ? cost / km : null; };
  const kmPerL = (id) => { const f = fuelOf(id); if (f.length < 2) return null; const km = f[f.length - 1].km - f[0].km; const l = f.slice(1).reduce((a, x) => a + x.l, 0); return l > 0 ? km / l : null; };

  const T = {
    id: { tab_dash: 'Dasbor', tab_trips: 'Perjalanan', tab_vehicles: 'Kendaraan', tab_drivers: 'Driver', plan: 'Terjadwal', run: 'Berjalan', done: 'Selesai', tripsToday: 'Perjalanan hari ini', vfree: 'Kendaraan tersedia', dfree: 'Driver tersedia', svcAlert: 'Perlu servis', fuelCost: 'Biaya BBM 30 hari', kmTotal: 'Km tempuh (hari ini)',
      start: 'Mulai', finish: 'Selesai', dest: 'Tujuan', who: 'Pemesan', vehicle: 'Kendaraan', driver: 'Driver', time: 'Jam', status: 'Status', add: 'Tambah perjalanan', addHint: 'Hanya kendaraan dan driver yang sedang bebas yang bisa dipilih.', none: 'Tidak ada yang bebas', added: 'Perjalanan ditambahkan',
      ok: 'Baik', soon: 'Servis segera', due: 'Servis jatuh tempo', avail: 'Tersedia', inuse: 'Dipakai', free: 'Bebas', onTrip: 'Bertugas', empty: 'Kosong',
      p2h: 'P2H · Cek kendaraan sebelum jalan', p2hHint: 'Centang yang kondisinya baik. Yang tidak dicentang dicatat sebagai temuan.', tires: 'Ban & tekanan angin', brakes: 'Rem', lights: 'Lampu & klakson', oil: 'Oli & air radiator', fuel: 'BBM cukup', docs: 'STNK & dokumen', startTrip: 'Mulai perjalanan', findings: 'temuan', cancel: 'Batal',
      finishTitle: 'Selesaikan perjalanan', kmDone: 'Jarak tempuh (km)', saveFinish: 'Simpan & selesai', odo: 'Odometer', nextSvc: 'Servis berikutnya', left: 'sisa', kmUnit: 'km', fuelTitle: 'Catat BBM', liters: 'Liter', ppl: 'Harga per liter', saveFuel: 'Simpan BBM', fuelSaved: 'BBM tercatat',
      eff: 'Efisiensi', cpk: 'Biaya BBM per km', kmpl: 'km per liter', noData: 'Belum cukup data', fuelCostChart: 'Biaya BBM per km (Rp)', sheet: 'Surat jalan', sendWa: 'Kirim ke driver (WhatsApp)', print: 'Cetak', close: 'Tutup', exportCsv: 'Ekspor CSV (Excel)',
      sheetTitle: 'SURAT JALAN', no: 'No', date: 'Tanggal', signDriver: 'Driver', signReq: 'Pemesan', signAdmin: 'Admin', notes: 'Catatan', waMsg: 'Halo {d}, tugas hari ini: {dest} jam {time}, kendaraan {plate}. Mohon isi P2H sebelum berangkat. Terima kasih.' },
    en: { tab_dash: 'Dashboard', tab_trips: 'Trips', tab_vehicles: 'Vehicles', tab_drivers: 'Drivers', plan: 'Scheduled', run: 'In progress', done: 'Completed', tripsToday: 'Trips today', vfree: 'Vehicles available', dfree: 'Drivers available', svcAlert: 'Need service', fuelCost: 'Fuel cost, 30 days', kmTotal: 'Km driven (today)',
      start: 'Start', finish: 'Finish', dest: 'Destination', who: 'Requested by', vehicle: 'Vehicle', driver: 'Driver', time: 'Time', status: 'Status', add: 'Add trip', addHint: 'Only vehicles and drivers that are free can be picked.', none: 'None free', added: 'Trip added',
      ok: 'Good', soon: 'Service soon', due: 'Service due', avail: 'Available', inuse: 'In use', free: 'Free', onTrip: 'On duty', empty: 'Empty',
      p2h: 'Pre-trip vehicle check', p2hHint: 'Tick what is in good condition. Anything unticked is logged as a finding.', tires: 'Tyres & pressure', brakes: 'Brakes', lights: 'Lights & horn', oil: 'Oil & coolant', fuel: 'Enough fuel', docs: 'Registration & papers', startTrip: 'Start trip', findings: 'findings', cancel: 'Cancel',
      finishTitle: 'Finish trip', kmDone: 'Distance driven (km)', saveFinish: 'Save & finish', odo: 'Odometer', nextSvc: 'Next service', left: 'left', kmUnit: 'km', fuelTitle: 'Log fuel', liters: 'Litres', ppl: 'Price per litre', saveFuel: 'Save fuel', fuelSaved: 'Fuel logged',
      eff: 'Efficiency', cpk: 'Fuel cost per km', kmpl: 'km per litre', noData: 'Not enough data', fuelCostChart: 'Fuel cost per km (IDR)', sheet: 'Trip sheet', sendWa: 'Send to driver (WhatsApp)', print: 'Print', close: 'Close', exportCsv: 'Export CSV (Excel)',
      sheetTitle: 'TRIP SHEET', no: 'No', date: 'Date', signDriver: 'Driver', signReq: 'Requester', signAdmin: 'Admin', notes: 'Notes', waMsg: 'Hi {d}, your trip today: {dest} at {time}, vehicle {plate}. Please complete the pre-trip check before leaving. Thank you.' },
  };
  const chipSt = (s) => (s === 'done' ? 'ok' : s === 'run' ? 'brand' : '');
  const waLink = (c, x) => 'https://wa.me/' + digits(drv(x.d).phone) + '?text=' + encodeURIComponent(c.t('waMsg').replace('{d}', drv(x.d).name).replace('{dest}', x.dest).replace('{time}', x.time).replace('{plate}', veh(x.v).plate));

  const actions = (c, x) => `<span class="row" style="gap:6px">${x.st === 'plan' ? `<button class="btn sm primary" data-act="p2h" data-id="${x.id}">${c.ic('play')} ${c.t('start')}</button>` : x.st === 'run' ? `<button class="btn sm primary" data-act="fin" data-id="${x.id}">${c.ic('check')} ${c.t('finish')}</button>` : ''}<button class="btn sm" data-act="sheet" data-id="${x.id}" title="${c.t('sheet')}">${c.ic('printer')}</button></span>`;
  const tripCard = (c, x) => `<div class="card" style="padding:12px;margin-bottom:10px"><b>${c.esc(x.dest)}</b> <span class="chip ${chipSt(x.st)}">${c.t(x.st)}</span>${x.issues ? ` <span class="chip warn">${x.issues} ${c.t('findings')}</span>` : ''}
<div class="muted">${c.ic('clip')} ${c.esc(x.who)} · ${x.time}<br>${c.ic('truck')} ${veh(x.v).plate} · ${c.ic('users')} ${c.esc(drv(x.d).name)}</div><p style="margin:8px 0 0">${actions(c, x)}</p></div>`;

  const modalHtml = (c) => {
    if (!modal) return '';
    const { t, ic, esc } = c;
    if (modal.k === 'p2h') { const x = trip(modal.id);
      return `<div class="modal"><form class="card" data-form="p2h"><h3>${ic('clip')} ${t('p2h')}</h3><p class="muted">${esc(x.dest)} · ${veh(x.v).plate} · ${esc(drv(x.d).name)}<br>${t('p2hHint')}</p>
${CHECKS.map((k) => `<label class="check"><input type="checkbox" name="${k}" checked> ${t(k)}</label>`).join('')}<div class="row" style="margin-top:12px"><button class="btn primary" type="submit">${ic('play')} ${t('startTrip')}</button><button class="btn" type="button" data-act="closeModal">${t('cancel')}</button></div></form></div>`; }
    if (modal.k === 'finish') { const x = trip(modal.id);
      return `<div class="modal"><form class="card" data-form="finish"><h3>${ic('check')} ${t('finishTitle')}</h3><p class="muted">${esc(x.dest)} · ${veh(x.v).plate}</p><label class="stack"><span>${t('kmDone')}</span><input class="input" type="number" name="km" min="0" value="40" required></label>
<div class="row" style="margin-top:12px"><button class="btn primary" type="submit">${t('saveFinish')}</button><button class="btn" type="button" data-act="closeModal">${t('cancel')}</button></div></form></div>`; }
    if (modal.k === 'fuel') { const v = veh(modal.id);
      return `<div class="modal"><form class="card" data-form="fuel"><h3>${ic('fuel')} ${t('fuelTitle')} · ${v.plate}</h3><div class="stack"><label>${t('liters')}<input class="input" type="number" step="0.1" min="1" name="l" value="40" required></label>
<label>${t('ppl')}<input class="input" type="number" min="1" name="price" value="10000" required></label><label>${t('odo')} (${t('kmUnit')})<input class="input" type="number" name="km" value="${v.km}" required></label></div>
<div class="row" style="margin-top:12px"><button class="btn primary" type="submit">${t('saveFuel')}</button><button class="btn" type="button" data-act="closeModal">${t('cancel')}</button></div></form></div>`; }
    if (modal.k === 'sheet') { const x = trip(modal.id); const no = 'SJ-' + x.id.slice(1).padStart(4, '0');
      return `<div class="modal"><div class="card"><div class="print-area"><h3 style="text-align:center;margin:0 0 4px">${t('sheetTitle')}</h3><p style="text-align:center;margin:0 0 12px" class="muted">${t('no')}: ${no} · ${t('date')}: ${c.date(Date.now())}</p>
<table><tr><td>${t('dest')}</td><td><b>${esc(x.dest)}</b></td></tr><tr><td>${t('who')}</td><td>${esc(x.who)}</td></tr><tr><td>${t('time')}</td><td>${x.time}</td></tr><tr><td>${t('vehicle')}</td><td>${veh(x.v).plate} · ${esc(veh(x.v).model)}</td></tr><tr><td>${t('driver')}</td><td>${esc(drv(x.d).name)}</td></tr><tr><td>${t('odo')}</td><td>${c.num(veh(x.v).km)} ${t('kmUnit')}</td></tr><tr><td>${t('notes')}</td><td>${x.issues ? x.issues + ' ' + t('findings') : '–'}</td></tr></table>
<div style="display:flex;justify-content:space-between;margin-top:36px;text-align:center"><span>${t('signDriver')}<br><br><br>________</span><span>${t('signReq')}<br><br><br>________</span><span>${t('signAdmin')}<br><br><br>________</span></div></div>
<div class="row no-print" style="margin-top:14px"><a class="btn primary" target="_blank" rel="noopener" href="${waLink(c, x)}">${ic('send')} ${t('sendWa')}</a><button class="btn" data-act="print">${ic('printer')} ${t('print')}</button><button class="btn" data-act="closeModal">${t('close')}</button></div></div></div>`; }
    return '';
  };

  const csv = (c) => {
    const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const rows = ['time,destination,requester,vehicle,driver,status,km,findings'].concat(D.trips.map((x) => [x.time, q(x.dest), q(x.who), veh(x.v).plate, q(drv(x.d).name), x.st, x.km, x.issues].join(',')));
    const blob = new Blob(['﻿' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'trips-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  };

  const view = (c, tab) => {
    const { t, ic, esc, money } = c;
    if (tab === 'dash') {
      const vf = D.vehicles.filter((v) => !busy('v', v.id)).length, df = D.drivers.filter((d) => !busy('d', d.id)).length, sv = D.vehicles.filter((v) => svcState(v) !== 'ok').length;
      const fc = D.fuel.filter((f) => f.at > Date.now() - 30 * DAY).reduce((a, f) => a + f.l * f.price, 0); const km = D.trips.reduce((a, x) => a + (x.km || 0), 0);
      const col = (st) => `<div><h3>${t(st)} <span class="chip">${D.trips.filter((x) => x.st === st).length}</span></h3>${D.trips.filter((x) => x.st === st).map((x) => tripCard(c, x)).join('') || `<p class="muted">${t('empty')}</p>`}</div>`;
      const cp = D.vehicles.map((v) => [v, costPerKm(v.id)]).filter((p) => p[1] != null); const mx = Math.max(1, ...cp.map((p) => p[1]));
      const chart = cp.map(([v, x]) => `<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>${v.plate} <small class="muted">${esc(v.model)}</small></span><b>${c.num(Math.round(x))}</b></div><div class="bar"><i style="width:${(x / mx) * 100}%"></i></div></div>`).join('');
      return `<div class="grid g4"><div class="card stat"><small>${t('tripsToday')}</small><b>${D.trips.length}</b></div><div class="card stat"><small>${t('vfree')}</small><b>${vf}/${D.vehicles.length}</b></div><div class="card stat"><small>${t('dfree')}</small><b>${df}/${D.drivers.length}</b></div><div class="card stat"><small>${t('svcAlert')}</small><b>${sv}</b></div>
<div class="card stat"><small>${t('fuelCost')}</small><b>${money(fc)}</b></div><div class="card stat"><small>${t('kmTotal')}</small><b>${c.num(km)}</b></div></div>
<div class="grid g3" style="margin-top:14px">${col('plan')}${col('run')}${col('done')}</div>
<div class="card" style="margin-top:14px"><h3>${ic('fuel')} ${t('fuelCostChart')}</h3>${chart || `<p class="muted">${t('noData')}</p>`}</div>`;
    }
    if (tab === 'trips') {
      const fv = D.vehicles.filter((v) => !busy('v', v.id)), fd = D.drivers.filter((d) => !busy('d', d.id));
      const form = `<form class="card row" data-form="trip"><b>${ic('plus')} ${t('add')}</b><input class="input" name="dest" placeholder="${t('dest')}" required><input class="input" name="who" placeholder="${t('who')}" required><input class="input" name="time" type="time" value="13:00" required>
<select name="v" required>${fv.map((v) => `<option value="${v.id}">${v.plate} · ${esc(v.model)}</option>`).join('') || `<option value="">${t('none')}</option>`}</select>
<select name="d" required>${fd.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('') || `<option value="">${t('none')}</option>`}</select>
<button class="btn primary" type="submit" ${fv.length && fd.length ? '' : 'disabled'}>${t('add')}</button><small class="muted" style="flex-basis:100%">${t('addHint')}</small></form>`;
      const rows = D.trips.map((x) => `<tr><td>${x.time}</td><td><b>${esc(x.dest)}</b><br><small class="muted">${esc(x.who)}</small></td><td>${veh(x.v).plate}</td><td>${esc(drv(x.d).name)}</td><td><span class="chip ${chipSt(x.st)}">${t(x.st)}</span>${x.issues ? ` <span class="chip warn">${x.issues}</span>` : ''}</td><td class="right">${actions(c, x)}</td></tr>`).join('');
      return `${form}<div class="card tablewrap" style="margin-top:14px"><table><tr><th>${t('time')}</th><th>${t('dest')}</th><th>${t('vehicle')}</th><th>${t('driver')}</th><th>${t('status')}</th><th></th></tr>${rows}</table></div>
<p class="row" style="margin-top:14px"><button class="btn" data-act="export">${ic('download')} ${t('exportCsv')}</button></p>`;
    }
    if (tab === 'vehicles') {
      return `<div class="grid g3">${D.vehicles.map((v) => { const s = svcState(v), cpk = costPerKm(v.id), eff = kmPerL(v.id);
        return `<div class="card"><h3>${ic('truck')} ${v.plate}</h3><div class="muted">${esc(v.model)} · ${t('odo')} ${c.num(v.km)} ${t('kmUnit')}</div>
<p><span class="chip ${busy('v', v.id) ? 'brand' : 'ok'}">${t(busy('v', v.id) ? 'inuse' : 'avail')}</span> <span class="chip ${s === 'ok' ? '' : s === 'soon' ? 'warn' : 'bad'}">${t(s)}</span></p>
<div class="muted">${ic('wrench')} ${t('nextSvc')}: ${c.num(v.next)} ${t('kmUnit')} (${t('left')} ${c.num(Math.max(0, svcLeft(v)))})</div>
<div class="muted" style="margin-top:6px">${ic('fuel')} ${cpk ? money(Math.round(cpk)) + '/' + t('kmUnit') : t('noData')}${eff ? ' · ' + eff.toFixed(1) + ' ' + t('kmpl') : ''}</div>
<p style="margin:10px 0 0"><button class="btn sm" data-act="fuel" data-id="${v.id}">${ic('plus')} ${t('fuelTitle')}</button> ${s !== 'ok' ? `<button class="btn sm" data-act="serviced" data-id="${v.id}">${ic('wrench')} OK</button>` : ''}</p></div>`; }).join('')}</div>`;
    }
    return `<div class="grid g3">${D.drivers.map((d) => `<div class="card"><h3>${ic('users')} ${esc(d.name)}</h3><div class="muted">${ic('phone')} ${d.phone}</div><p><span class="chip ${busy('d', d.id) ? 'brand' : 'ok'}">${t(busy('d', d.id) ? 'onTrip' : 'free')}</span></p></div>`).join('')}</div>
<p style="margin-top:14px"><button class="btn" data-act="reset">${t('reset')}</button></p>`;
  };

  ARZ.boot({
    id: 'fleet', name: 'Fleet Ops', version: '2.0.0', T, view, modal: modalHtml, sw: 'sw.js',
    tabs: [{ id: 'dash', ic: 'chart' }, { id: 'trips', ic: 'map' }, { id: 'vehicles', ic: 'truck' }, { id: 'drivers', ic: 'users' }],
    login: {
      org: 'Andria Rezki', icon: 'truck',
      hi: { id: 'Armada yang terkendali, biaya yang kelihatan', en: 'A fleet under control, costs in plain sight' },
      lead: { id: 'Dari jadwal sampai biaya BBM per km: cek kendaraan (P2H) wajib sebelum jalan, servis diingatkan per kilometer, surat jalan siap cetak, dan tugas dikirim ke driver lewat WhatsApp.', en: 'From scheduling to fuel cost per km: a pre-trip check before every trip, service reminders by kilometres, printable trip sheets, and tasks sent to drivers on WhatsApp.' },
      feats: [
        { ic: 'clip', id: { t: 'P2H sebelum jalan', d: 'Temuan tercatat per perjalanan' }, en: { t: 'Pre-trip check', d: 'Findings logged for every trip' } },
        { ic: 'fuel', id: { t: 'BBM & biaya per km', d: 'Tahu kendaraan mana yang boros' }, en: { t: 'Fuel & cost per km', d: 'See which vehicle is thirsty' } },
        { ic: 'wrench', id: { t: 'Servis per kilometer', d: 'Pengingat otomatis dari odometer' }, en: { t: 'Service by kilometres', d: 'Automatic reminders from the odometer' } },
        { ic: 'send', id: { t: 'Surat jalan & WhatsApp', d: 'Cetak atau kirim ke driver' }, en: { t: 'Trip sheet & WhatsApp', d: 'Print it or send it to the driver' } },
      ],
    },
    onAct(c, a, el) {
      const id = el.dataset.id;
      if (a === 'p2h') modal = { k: 'p2h', id }; else if (a === 'fin') modal = { k: 'finish', id }; else if (a === 'sheet') modal = { k: 'sheet', id }; else if (a === 'fuel') modal = { k: 'fuel', id };
      else if (a === 'closeModal') modal = null;
      else if (a === 'print') { window.print(); return; }
      else if (a === 'serviced') { const v = veh(id); v.next = v.km + 10000; save(); }
      else if (a === 'export') { csv(c); return; }
      else if (a === 'reset') { D = seed(); save(); modal = null; }
      c.rerender();
    },
    onForm(c, name, f) {
      const d = new FormData(f);
      if (name === 'trip') { D.trips.unshift({ id: 't' + D.n++, dest: String(d.get('dest')), who: String(d.get('who')), time: String(d.get('time')), v: String(d.get('v')), d: String(d.get('d')), st: 'plan', issues: 0, km: 0 }); save(); c.toast(c.t('added')); }
      else if (name === 'p2h') { const x = trip(modal.id); x.issues = CHECKS.filter((k) => !d.get(k)).length; x.st = 'run'; save(); modal = null; }
      else if (name === 'finish') { const x = trip(modal.id); const km = Math.max(0, Number(d.get('km')) || 0); x.km = km; x.st = 'done'; veh(x.v).km += km; save(); modal = null; }
      else if (name === 'fuel') { const v = veh(modal.id); const km = Number(d.get('km')) || v.km; D.fuel.push({ v: v.id, at: Date.now(), l: Number(d.get('l')), price: Number(d.get('price')), km }); if (km > v.km) v.km = km; save(); modal = null; c.toast(c.t('fuelSaved')); }
      c.rerender();
    },
  });
})();
