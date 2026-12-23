const webpush = require('web-push');

const SB_URL = 'https://ryuigxgpljlgfsvkxyzl.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ5dWlneGdwbGpsZ2Zzdmt4eXpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI2MzkxNjAsImV4cCI6MjEwODIxNTE2MH0.WpZGD3qSAxc1G3RrhwC88P1NQ5Dyy5q-0GhfOKdmSq0';
const VAPID_PUBLIC = 'BKSY9mGbG82t-F33Z3t8wpJbDQYmPOKv7YJc_0NgJJRmG7TEZveePFaa3esY-wChCUO-RWDsjyEHCjYASOuwK2Y';

function setupPush() {
  if (!process.env.VAPID_PRIVATE_KEY) throw new Error('Falta la variable VAPID_PRIVATE_KEY en Vercel');
  webpush.setVapidDetails('mailto:doblevia@example.com', VAPID_PUBLIC, process.env.VAPID_PRIVATE_KEY);
  return webpush;
}

async function sb(path, opts = {}) {
  const r = await fetch(SB_URL + '/rest/v1/' + path, {
    ...opts,
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json', ...(opts.headers || {}) }
  });
  if (!r.ok) throw new Error('Supabase ' + r.status + ': ' + (await r.text()));
  return r.status === 204 ? null : r.json();
}

async function send(wp, row, payload) {
  try {
    await wp.sendNotification(row.sub, JSON.stringify(payload));
    return 'sent';
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) {
      await sb('dv_push?endpoint=eq.' + encodeURIComponent(row.endpoint), { method: 'DELETE' });
      return 'expired';
    }
    return 'error ' + (e.statusCode || e.message);
  }
}

module.exports = { setupPush, sb, send };
