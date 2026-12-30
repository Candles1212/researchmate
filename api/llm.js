const HOSTS = {
  openai: 'https://api.openai.com/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  groq: 'https://api.groq.com/openai/v1',
  deepseek: 'https://api.deepseek.com/v1'
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { provider, key, model, prompt, list } = req.body || {};
  if (!key) return res.status(400).json({ error: 'API key missing' });
  try {
    let url, headers = { 'content-type': 'application/json' }, body;
    if (provider === 'gemini') {
      const base = 'https://generativelanguage.googleapis.com/v1beta/models';
      headers['x-goog-api-key'] = key;
      url = list ? base + '?pageSize=200' : `${base}/${encodeURIComponent(model)}:generateContent`;
      body = { contents: [{ parts: [{ text: prompt }] }] };
    } else if (provider === 'claude') {
      headers['x-api-key'] = key;
      headers['anthropic-version'] = '2023-06-01';
      url = 'https://api.anthropic.com/v1/' + (list ? 'models?limit=100' : 'messages');
      body = { model, max_tokens: 4000, messages: [{ role: 'user', content: prompt }] };
    } else if (HOSTS[provider]) {
      headers.authorization = 'Bearer ' + key;
      url = HOSTS[provider] + (list ? '/models' : '/chat/completions');
      body = { model, messages: [{ role: 'user', content: prompt }] };
    } else return res.status(400).json({ error: 'Unknown provider' });

    const r = await fetch(url, list ? { headers } : { method: 'POST', headers, body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: d.error?.message || 'Provider error ' + r.status });
    if (list) {
      const models = provider === 'gemini'
        ? (d.models || []).filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace('models/', ''))
        : (d.data || []).map(m => m.id);
      return res.status(200).json({ models });
    }
    const text = provider === 'gemini' ? d.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('')
      : provider === 'claude' ? d.content?.map(c => c.text || '').join('')
      : d.choices?.[0]?.message?.content;
    if (!text) return res.status(502).json({ error: 'Model ne khali jawab diya' });
    res.status(200).json({ text });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
