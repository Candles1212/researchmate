const fs = require('fs');
const AdmZip = require('adm-zip');

const pages = {
  user_login: 'index', topic_ai_agent_setup: 'setup',
  live_multi_ai_research_workspace: 'workspace', combined_research_paper_view: 'paper',
  research_library: 'library', agent_persona_model_settings: 'settings', admin_dashboard: 'admin'
};
// button/link text -> page (first match wins)
const links = [
  ['admin portal','admin'],['exit admin','library'],['research app','library'],
  ['sign in to workspace','library'],['new research paper','setup'],['new paper','setup'],
  ['launch research team','workspace'],['compile final paper','paper'],
  ['topic & team','setup'],['setup','setup'],['live workspace','workspace'],['workspace','workspace'],
  ['compiled paper','paper'],['open paper','paper'],['paper','paper']
];

const nav = (page, mobile) => `<script>
(function(){
  var m = window.innerWidth < 768;
  if (m !== ${mobile}) { location.replace('${page}' + (m ? '-mobile' : '') + '.html'); return; }
  var links = ${JSON.stringify(links)};
  document.addEventListener('click', function(e){
    var el = e.target.closest('a,button'); if (!el) return;
    var c = el.cloneNode(true);
    c.querySelectorAll('[class*="material"]').forEach(function(i){ i.remove(); });
    var t = c.textContent.replace(/\\s+/g,' ').trim().toLowerCase().replace(/^\\d\\.\\s*/,'');
    var hit = links.find(function(l){ return t === l[0] || (l[0].length > 9 && t.indexOf(l[0]) === 0); });
    if (!hit && /^(compiled|synthesizing) .{10,}/.test(t)) hit = [t, t[0] === 's' ? 'workspace' : 'paper'];
    if (hit) { e.preventDefault(); location.href = hit[1] + (m ? '-mobile' : '') + '.html'; }
  });
})();
</script>`;

fs.mkdirSync('public', { recursive: true });
const zipName = fs.readdirSync('.').find(f => f.toLowerCase().endsWith('.zip'));
if (!zipName) {
  fs.writeFileSync('public/index.html', '<meta name="viewport" content="width=device-width"><h1>ResearchMate AI</h1><p>Design zip abhi upload nahi hui.</p>');
  process.exit(0);
}
let count = 0;
for (const entry of new AdmZip(zipName).getEntries()) {
  const parts = entry.entryName.split('/');
  if (parts.pop() !== 'code.html') continue;
  const folder = parts.pop(), mobile = folder.endsWith('_mobile');
  const page = pages[folder.replace(/_mobile$/, '')];
  if (!page) continue;
  const html = entry.getData().toString('utf8');
  const script = nav(page, mobile);
  const out = html.includes('</body>') ? html.replace('</body>', () => script + '</body>') : html + script;
  fs.writeFileSync('public/' + page + (mobile ? '-mobile' : '') + '.html', out);
  count++;
}
console.log('Pages built: ' + count);
if (count !== 14) process.exit(1);
