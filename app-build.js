const fs = require('fs');
const app = fs.readFileSync('app.html', 'utf8');
fs.copyFileSync('app.html', 'public/app.html');
const part = re => { const m = app.match(re); if (!m) throw new Error('missing ' + re); return m[0]; };
const sections = part(/<section id="admin"[\s\S]*<\/section>/);
let js = part(/<script>[\s\S]*<\/script>/).slice(8, -9);
const swap = (a, b) => { if (!js.includes(a)) throw new Error('missing ' + a); js = js.replace(a, () => b); };
swap("document.getElementById(id)", "document.querySelector('#rm #' + id)");
swap("route(); window.onhashchange = route;", "");
swap("save('paper', paper);", "save('paper', paper); save('papers', [{ topic, paper }, ...read('papers', [])].slice(0, 30));");
swap("d.models.map(m => new Option(m, m))", "d.models.filter(m => !/tts|image|embed|audio|live|whisper|dall|robotics/i.test(m)).sort((a, b) => /flash/i.test(b) - /flash/i.test(a)).map(m => new Option(m, m))");

const css = `<style>
#rm{padding:16px;color:#17211f;overflow-wrap:anywhere;max-width:760px}
#rm h2{font-size:22px;font-weight:700;margin:8px 0}
#rm input,#rm select,#rm textarea,#rm button{display:block;width:100%;box-sizing:border-box;padding:11px;margin:6px 0;border:1px solid #bdc9c6;border-radius:8px;font-size:16px;background:#fff}
#rm button{background:#005c55;color:#fff;font-weight:600}
#rm [hidden]{display:none}
#rm #paper,#rm .out{white-space:pre-wrap;line-height:1.55}
#rm details,#rm .item{background:#fff;border:1px solid #dde5e3;border-radius:10px;padding:10px;margin:8px 0}
</style>`;

// Stitch frame: keep only working nav buttons, hide the rest and the sample names
const chrome = `
const NAV = { setup: /^(topic & team|setup|team|topic|live workspace|workspace|live|new research|new research paper|new paper)$/, paper: /^(compiled paper|paper|compiled)$/, library: /^(library|research library|research app|exit admin)$/, admin: /^(admin|admin portal|model availability|models|settings|agents|agent settings)$/ };
const suffix = innerWidth < 768 ? '-mobile' : '';
document.querySelectorAll('a,button').forEach(el => {
  if (el.closest('#rm')) return;
  const c = el.cloneNode(true);
  c.querySelectorAll('[class*=material]').forEach(i => i.remove());
  const t = c.textContent.replace(/\\s+/g, ' ').trim().toLowerCase().replace(/^\\d\\.\\s*/, '');
  const to = Object.keys(NAV).find(k => NAV[k].test(t));
  if (!to) return el.style.setProperty('display', 'none', 'important');
  el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); location.href = to + suffix + '.html'; });
});
document.querySelectorAll('body *:not(script):not(style)').forEach(el => {
  if (el.closest('#rm')) return;
  const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ');
  if (/active session|cluster status|elena|materials lab|system admin|live telemetry|last synced/i.test(own)) {
    const box = /elena|materials lab|system admin/i.test(own) ? el.parentElement.parentElement : el.parentElement;
    (box.matches('body,header,nav,aside,main') || box.querySelector('#rm,main,nav') ? el : box).style.setProperty('display', 'none', 'important');
  }
});`;

const only = ids => `for (const el of $('research').children) el.hidden = !${JSON.stringify(ids)}.includes(el.id);`;
const views = {
  setup: "$('admin').hidden = true; $('research').querySelector('h2').textContent = 'Nayi research';",
  admin: "$('research').hidden = true; $('admin').hidden = false;",
  paper: "$('admin').hidden = true;" + only(['paper']) + `
$('research').insertAdjacentHTML('afterbegin', '<h2>Compiled paper</h2>');
if ($('paper').hidden) $('research').insertAdjacentHTML('beforeend', '<p>Abhi koi paper nahi. Topic &amp; Team se research shuru karein.</p>');
else { const b = document.createElement('button'); b.textContent = 'Paper copy karein'; b.onclick = async () => { try { await navigator.clipboard.writeText($('paper').textContent); b.textContent = 'Copy ho gaya'; } catch { b.textContent = 'Copy nahi hua'; } }; $('research').append(b); }`,
  library: "$('admin').hidden = true;" + only([]) + `
$('research').hidden = false;
$('research').insertAdjacentHTML('beforeend', '<h2>Research library</h2>');
const all = read('papers', []);
if (!all.length) $('research').insertAdjacentHTML('beforeend', '<p>Abhi koi research save nahi hui.</p>');
all.forEach(x => { const d = document.createElement('details'), s = document.createElement('summary'), p = document.createElement('div'); s.textContent = x.topic; p.className = 'out'; p.textContent = x.paper; d.append(s, p); $('research').append(d); });`
};

const redirect = { index: 'setup', workspace: 'setup', settings: 'admin' };
for (const s of ['', '-mobile']) {
  for (const [from, to] of Object.entries(redirect))
    fs.writeFileSync('public/' + from + s + '.html', `<script>location.replace('${to}${s}.html')</script>`);
  for (const [page, view] of Object.entries(views)) {
    const file = 'public/' + page + s + '.html';
    let html = fs.readFileSync(file, 'utf8');
    if (!/<main[^>]*>/.test(html)) throw new Error('no main in ' + file);
    html = html.replace(/(<main[^>]*>)[\s\S]*<\/main>/, (_, open) => open + '<div id="rm">' + sections + '</div></main>');
    const tail = css + '<script>(()=>{' + js + '\n' + view + chrome + '\n})();</script>';
    const i = html.lastIndexOf('</body>');
    fs.writeFileSync(file, i < 0 ? html + tail : html.slice(0, i) + tail + html.slice(i));
  }
}
