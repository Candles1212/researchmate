const fs = require('fs');
const fix = `<script>(()=>{
const rm = document.querySelector('#rm');
if (!rm) return;
// stop the old page-navigation handler from reacting to working buttons
rm.addEventListener('click', e => e.stopPropagation());
const s = innerWidth < 768 ? '-mobile' : '';
document.querySelectorAll('body *').forEach(el => { if (!el.children.length && el.textContent.trim() === 'EV') el.style.display = 'none'; });
if (location.pathname.includes('paper')) {
  let saved = '';
  try { saved = localStorage.getItem('paper'); } catch {}
  if (!saved) {
    rm.querySelector('#paper').hidden = true;
    rm.querySelectorAll('#research > button:not(#go)').forEach(b => b.remove());
    rm.querySelector('#research').insertAdjacentHTML('beforeend', '<p>Abhi koi paper nahi. Pehle research chalayein.</p>');
  }
}
const nav = document.createElement('p');
for (const [label, page] of [['Nayi research', 'setup'], ['Paper', 'paper'], ['Library', 'library'], ['Admin: AI models', 'admin']]) {
  const a = document.createElement('a');
  a.textContent = label; a.href = page + s + '.html';
  a.style.cssText = 'display:inline-block;margin:0 16px 10px 0;color:#005c55;font-weight:700';
  nav.append(a);
}
rm.prepend(nav);
})();</script>`;
for (const f of fs.readdirSync('public')) {
  if (!/^(setup|admin|paper|library)(-mobile)?\.html$/.test(f)) continue;
  const html = fs.readFileSync('public/' + f, 'utf8');
  const i = html.lastIndexOf('</body>');
  fs.writeFileSync('public/' + f, i < 0 ? html + fix : html.slice(0, i) + fix + html.slice(i));
}
