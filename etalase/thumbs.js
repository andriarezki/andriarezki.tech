// Thumbnail etalase seragam 800x800, gaya andriarezki.github.io → etalase/thumbs/<slug>.png
const { chromium } = require('/root/projects/batik-pack/node_modules/playwright-core');
const T = [
  ['checklist-it-kantor-gratis', 'mint', '✅', 'Checklist<br>IT Kantor', '24 poin cek bulanan · PDF'],
  ['template-keuangan-keluarga', 'butter', '💰', 'Keuangan<br>Keluarga', 'Gajian aman sampai akhir bulan'],
  ['template-it-ga-kantor', 'sky', '🗂️', 'Template<br>IT &amp; GA', 'Aset, helpdesk, backup · 1 file'],
  ['sidesk-helpdesk-aset', 'lav', '🎫', 'SiDesk<br>Helpdesk', 'Tiket + aset IT + label QR'],
  ['planner-target-smart', 'peach', '🎯', 'Planner<br>Target SMART', '8 target, 1 dashboard'],
  ['catat-order-jualan-wa', 'mint', '🧾', 'Catat Order<br>Jualan WA', 'Tahu siapa yang belum transfer'],
  ['gr-family-budget-planner', 'butter', '💵', 'Family<br>Budget Planner', 'Payday to payday · English'],
  ['gr-batik-starter', 'mint', '🎁', 'Batik<br>Starter', '4 free patterns · English'],
  ['template-cv-ats', 'lav', '📄', 'Template<br>CV ATS', 'Terbaca sistem, dilirik HRD'],
  ['todo-list-gratis', 'sky', '📝', 'To-Do<br>List', 'Harian & mingguan · bisa dicetak'],
  ['pengeluaran-harian-gratis', 'butter', '🧮', 'Catatan<br>Pengeluaran', 'Jatah aman per hari otomatis'],
  ['gr-batik-patterns', 'peach', '🎨', 'Batik<br>Patterns', '40 seamless · SVG + PNG · English'],
];
const C = { mint: '#BFE9DB', lav: '#D9CCF5', peach: '#FFD6C2', butter: '#FFF1B8', sky: '#CDE7F7' };
(async () => {
  const b = await chromium.launch({ executablePath: '/root/.cache/ms-playwright/chromium-1140/chrome-linux/chrome' });
  const p = await (await b.newContext({ viewport: { width: 800, height: 800 } })).newPage();
  for (const [slug, c, icon, name, tag] of T) {
    await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Nunito:wght@800;900&family=Caveat:wght@700&display=swap" rel="stylesheet"><style>
      *{margin:0;box-sizing:border-box}body{width:800px;height:800px;background:${C[c]};font-family:Nunito,sans-serif;color:#2E3A59;
        background-image:radial-gradient(#2E3A5918 2.4px,transparent 2.4px);background-size:40px 40px;padding:70px;display:flex;flex-direction:column;justify-content:center;position:relative}
      .i{width:170px;height:170px;border:5px solid #2E3A59;border-radius:40px;background:#fff;display:grid;place-items:center;font-size:96px;box-shadow:9px 9px 0 #2E3A59;transform:rotate(-4deg);margin-bottom:56px}
      h1{font-size:92px;line-height:1.02;font-weight:900;letter-spacing:-.01em}
      p{font:700 50px Caveat,cursive;margin-top:22px;color:#2E3A59cc}
      .s{position:absolute;right:56px;bottom:46px;font:700 34px Caveat,cursive;opacity:.6}</style></head>
      <body><div class="i">${icon}</div><h1>${name}</h1><p>${tag}</p><div class="s">andriarezki</div></body></html>`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${__dirname}/thumbs/${slug}.png` });
  }
  await b.close(); console.log('done');
})();
