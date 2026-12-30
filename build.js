const fs = require('fs');
const AdmZip = require('adm-zip');

// Original Stitch HTML is the source of truth. These are route names only;
// the exported screen markup and styling are copied without redesign.
const pages = {
  user_login: 'index',
  topic_ai_agent_setup: 'setup',
  live_multi_ai_research_workspace: 'workspace',
  combined_research_paper_view: 'paper',
  research_library: 'library',
  agent_persona_model_settings: 'settings',
  admin_dashboard: 'admin',
  sign_up_create_account: 'signup',
  forgot_reset_password: 'reset-password',
  research_history_details: 'history',
  user_profile_account_settings: 'profile',
  api_key_management: 'api-keys',
  export_download_center: 'exports',
  research_progress_results: 'progress'
};

const routes = {
  'user-login': 'index',
  'topic-agent-setup': 'setup',
  'live-research-workspace': 'workspace',
  'combined-research-paper': 'paper',
  'research-library': 'library',
  'agent-persona-model-settings': 'settings',
  'admin-dashboard': 'admin',
  'sign-up': 'signup',
  'sign-up-create-account': 'signup',
  'forgot-reset-password': 'reset-password',
  'research-history-details': 'history',
  'user-profile-account-settings': 'profile',
  'api-key-management': 'api-keys',
  'export-download-center': 'exports',
  'research-progress-results': 'progress'
};

const textRoutes = [
  [/admin portal|admin dashboard|exit admin/, 'admin'],
  [/sign in|login|back to login|return to sign in/, 'index'],
  [/create account|sign up|register|join researchmate/, 'signup'],
  [/forgot password|reset password|send reset link/, 'reset-password'],
  [/research history|view history|history details/, 'history'],
  [/profile|account settings|my account/, 'profile'],
  [/api keys|api key management|manage keys/, 'api-keys'],
  [/export|download center|download paper/, 'exports'],
  [/research progress|view results|progress & results/, 'progress'],
  [/agent persona|model settings|agent settings/, 'settings'],
  [/new research|new paper|topic & team|launch research team|setup/, 'setup'],
  [/live workspace|research workspace|workspace|agent stream/, 'workspace'],
  [/compiled paper|open paper|final paper|paper preview|paper/, 'paper'],
  [/research library|library|saved research/, 'library']
];

function navigationScript(page, mobile) {
  return `<script>
(function () {
  var isMobile = window.innerWidth < 768;
  var page = ${JSON.stringify(page)};
  if (isMobile !== ${mobile}) {
    location.replace(page + (isMobile ? '-mobile' : '') + '.html');
    return;
  }
  var routes = ${JSON.stringify(routes)};
  var textRoutes = ${JSON.stringify(textRoutes.map(([re, target]) => [re.source, target]))};
  function targetFor(el) {
    var href = (el.getAttribute('href') || '').toLowerCase();
    if (href && href.charAt(0) !== '#') {
      for (var key in routes) if (href.indexOf(key) !== -1) return routes[key];
    }
    if (href === '#forgot-password') return 'reset-password';
    if (href === '#signup' || href === '#request-access') return 'signup';
    var copy = el.cloneNode(true);
    copy.querySelectorAll('svg, img, [class*="material"], [class*="icon"]').forEach(function (n) { n.remove(); });
    var label = (copy.textContent || '').replace(/\\s+/g, ' ').trim().toLowerCase();
    for (var i = 0; i < textRoutes.length; i++) {
      if (new RegExp(textRoutes[i][0], 'i').test(label)) return textRoutes[i][1];
    }
    return null;
  }
  document.addEventListener('click', function (event) {
    var el = event.target.closest('a, button, [role="button"]');
    if (!el) return;
    var target = targetFor(el);
    if (!target) return;
    event.preventDefault();
    location.href = target + (isMobile ? '-mobile' : '') + '.html';
  });
})();
</script>`;
}

fs.mkdirSync('public', { recursive: true });
const zipName = fs.readdirSync('.').find(function (name) {
  return name.toLowerCase().endsWith('.zip') && name.toLowerCase().includes('stitch_researchmate');
});
if (!zipName) {
  throw new Error('Stitch design ZIP not found in repository root.');
}

var count = 0;
var missing = [];
var zip = new AdmZip(zipName);
zip.getEntries().forEach(function (entry) {
  if (entry.isDirectory) return;
  var parts = entry.entryName.split('/');
  if (parts.pop() !== 'code.html') return;
  var folder = parts.pop();
  var mobile = folder.endsWith('_mobile');
  var base = folder.replace(/_mobile$/, '');
  var page = pages[base];
  if (!page) return;
  var html = entry.getData().toString('utf8');
  var script = navigationScript(page, mobile) + '<script src="/runtime.js"></script>';
  var output = html.includes('</body>')
    ? html.replace('</body>', script + '</body>')
    : html + script;
  fs.writeFileSync('public/' + page + (mobile ? '-mobile' : '') + '.html', output);
  count++;
});

if (count !== 28) {
  throw new Error('Expected 28 Stitch screens (14 desktop + 14 mobile), built ' + count + '. Check the ZIP contents.');
}
console.log('ResearchMate Stitch screens built: ' + count);
