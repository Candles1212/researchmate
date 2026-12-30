const fs = require('fs');
const app = fs.readFileSync('app.html', 'utf8');
fs.copyFileSync('app.html', 'public/app.html');
const part = re => { const m = app.match(re); if (!m) throw new Error('missing ' + re); return m[0]; };
const sections = part(/<section id="admin"[\s\S]*<\/section>/);
let js = part(/<script>[\s\S]*<\/script>/).slice(8, -9);
const swap = (a, b) => { if (!js.includes(a)) throw new Error('missing ' + a); js = js.replace(a, () => b); };
swap("document.getElementById(id)", "document.querySelector('#rm #' + id)");
swap("route(); window.onhashchange = route;", "");
swap("d.models.map(m => new Option(m, m))", "d.models.filter(m => !/tts|image|embed|audio|live|whisper|dall|robotics/i.test(m)).sort((a, b) => /flash/i.test(b) - /flash/i.test(a)).map(m => new Option(m, m))");
swap("if (d.error) throw new Error(d.error);", "if (d.error) throw new Error(/quota|rate limit/i.test(d.error) ? 'Is model ki free limit nahi ya khatam hai. Flash model chunein. (' + d.error + ')' : d.error);");

const css = `<style>
#rm{background:#fff;border:1px solid #bdc9c6;border-radius:12px;padding:16px;margin:16px 0;color:#17211f;overflow-wrap:anywhere}
#rm h2{font-size:20px;font-weight:700;margin-bottom:8px}
#rm input,#rm select,#rm textarea,#rm button{display:block;width:100%;box-sizing:border-box;padding:10px;margin:6px 0;border:1px solid #bdc9c6;border-radius:8px;font-size:16px;background:#fff}
#rm button{background:#005c55;color:#fff;font-weight:600}
#rm [hidden]{display:none}
#rm #paper,#rm .out{white-space:pre-wrap;line-height:1.55}
#rm details{margin:8px 0}
</style>`;

const launch = `
window.addEventListener('click', e => {
  const b = e.target.closest('button,a');
  if (!b || b.closest('#rm') || !/launch/i.test(b.textContent)) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const t = document.querySelector('main input[type=text]');
  if ($('go').disabled) return;
  $('topic').value = t ? t.value : '';
  $('go').click();
  $('status').scrollIntoView({ behavior: 'smooth', block: 'center' });
}, true);`;

const modes = {
  admin: "$('research').hidden = true; $('admin').hidden = false;",
  setup: "$('topic').hidden = true; $('go').hidden = true;" + launch,
  paper: "for (const el of $('research').children) if (el.id !== 'paper') el.hidden = true; if ($('paper').hidden) document.querySelector('#rm').hidden = true;"
};

for (const [page, mode] of Object.entries(modes))
  for (const s of ['', '-mobile']) {
    const file = 'public/' + page + s + '.html';
    let html = fs.readFileSync(file, 'utf8');
    const block = '<div id="rm">' + sections + '</div>';
    html = page === 'setup'
      ? html.replace('</main>', () => block + '</main>')
      : html.replace(/<main[^>]*>/, m => m + block);
    if (!html.includes('id="rm"')) throw new Error('no main in ' + file);
    const tail = css + '<script>(()=>{' + js + '\n' + mode + '\n})();</script>';
    const i = html.lastIndexOf('</body>');
    fs.writeFileSync(file, i < 0 ? html + tail : html.slice(0, i) + tail + html.slice(i));
  }
