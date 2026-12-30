// Keep the Stitch-exported HTML as the complete and authoritative UI.
// This step only preserves the standalone research prototype; it does not
// replace, wrap, restyle, or hide any element from the Stitch screens.
const fs = require('fs');
if (!fs.existsSync('public')) fs.mkdirSync('public', { recursive: true });
fs.copyFileSync('app.html', 'public/app.html');
