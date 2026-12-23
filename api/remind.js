const { setupPush, sb, send } = require('./_lib');

const dkey = d => d.toISOString().slice(0, 10);

function message(u, tzOffset, slot) {
  const p = (u && u.p) || {};
  const local = new Date(Date.now() - (tzOffset || 0) * 60000);
  const today = dkey(local), yesterday = dkey(new Date(local.getTime() - 864e5));
  const xpToday = (p.days || {})[today] || 0, goal = p.goal || 30;
  const name = ((u && u.name) || '').split(' ')[0];
  if (xpToday >= goal) return null;
  const now = Date.now();
  const due = Object.values(p.c || {}).filter(c => c.n && c.n <= now).length;
  const streak = p.last === today || p.last === yesterday ? p.streak || 0 : 0;
  if (slot === 'am') {
    const extra = due > 0 ? ` Tienes ${due} tarjeta${due > 1 ? 's' : ''} para repasar.` : '';
    if (streak >= 2) return { title: `☀️ Buenos días, ${name}`, body: `Llevas ${streak} días de racha. Una lección temprano y queda asegurada.${extra}` };
    return { title: `☀️ Buenos días, ${name}`, body: `Empieza el día con 5 minutos de estudio. Meta de hoy: ${goal} XP.${extra}` };
  }
  if (xpToday > 0) return { title: 'Ya casi, ' + name + ' 🎯', body: `Llevas ${xpToday}/${goal} XP hoy. Un último empujón y cumples tu meta.` };
  if (streak >= 2) return { title: `🔥 ¡Tu racha de ${streak} días está en peligro!`, body: 'Bastan 5 minutos para mantenerla. Una lección corta y listo.' };
  if (due > 0) return { title: '🧠 Tu memoria te necesita', body: `Tienes ${due} tarjeta${due > 1 ? 's' : ''} lista${due > 1 ? 's' : ''} para repasar antes de que se olviden.` };
  const pool = [
    { title: '📚 Hora de estudiar, ' + name, body: 'Tu próxima lección te espera. Solo 5 minutos.' },
    { title: '⚖️ Derecho Romano no se aprende solo', body: 'Una lección hoy y vas un paso adelante en tu carrera.' },
    { title: '🎓 Un poco cada día', body: 'La constancia gana a la intensidad. Entra y suma XP.' }
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

module.exports = async (req, res) => {
  if (process.env.CRON_SECRET && req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  const slot = (req.query && req.query.slot) === 'am' ? 'am' : 'pm';
  try {
    const wp = setupPush();
    const subs = await sb('dv_push?select=endpoint,user_id,sub,tz_offset');
    const ids = [...new Set(subs.map(s => s.user_id))];
    const users = ids.length ? await sb('dv_users?select=id,name,data&id=in.(' + ids.map(i => '"' + i + '"').join(',') + ')') : [];
    const byId = Object.fromEntries(users.map(u => [u.id, { name: u.name, ...(u.data || {}) }]));
    const out = [];
    for (const row of subs) {
      const msg = message(byId[row.user_id], row.tz_offset, slot);
      if (!msg) { out.push('skip'); continue; }
      out.push(await send(wp, row, { ...msg, tag: 'dv-' + slot, url: '/' }));
    }
    res.status(200).json({ total: subs.length, results: out });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
