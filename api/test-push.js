const { setupPush, sb, send } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    const endpoint = req.body && req.body.endpoint;
    if (!endpoint) return res.status(400).json({ error: 'endpoint requerido' });
    const rows = await sb('dv_push?select=endpoint,sub&endpoint=eq.' + encodeURIComponent(endpoint));
    if (!rows.length) return res.status(404).json({ error: 'suscripción no registrada' });
    const r = await send(setupPush(), rows[0], { title: '✅ ¡Notificaciones activadas!', body: 'Así te recordaré estudiar cada día, como Duolingo.', tag: 'dv-test' });
    res.status(r === 'sent' ? 200 : 502).json({ result: r });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
