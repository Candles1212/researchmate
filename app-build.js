const fs = require('fs');
fs.copyFileSync('app.html', 'public/app.html');
const to = { index: '', setup: '', workspace: '', paper: '', admin: '#admin' };
for (const [page, hash] of Object.entries(to))
  for (const s of ['', '-mobile'])
    fs.writeFileSync('public/' + page + s + '.html', `<script>location.replace('app.html${hash}')</script>`);
