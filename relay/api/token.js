// Step 2: poll for the access token once he has approved.
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://metromasr.github.io');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const deviceCode = (req.body && req.body.device_code) || '';
  if (!deviceCode) return res.status(400).json({ error: 'missing device_code' });
  const r = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({
      client_id: process.env.GH_CLIENT_ID,
      device_code: deviceCode,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
    }),
  });
  const data = await r.json();
  return res.status(r.status).json(data);
}
