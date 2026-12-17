// Função da Vercel: /api/agenda
// GET  -> devolve os dias alugados (público)
// POST -> salva os dias alugados

const URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

// Fala com o banco (Upstash Redis) pela API REST
async function redis(comando) {
  const r = await fetch(URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(comando),
  });
  return (await r.json()).result;
}

// Confere se a lista é [['AAAA-MM-DD', 'AAAA-MM-DD'], ...]
const dataOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
const listaOk = (l) => Array.isArray(l) && l.length < 500 && l.every((p) => Array.isArray(p) && p.length === 2 && dataOk(p[0]) && dataOk(p[1]));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const salvo = await redis(['GET', 'alugados']);
    return res.status(200).json(salvo ? JSON.parse(salvo) : null);
  }

  if (req.method === 'POST') {
    const { alugados } = req.body || {};
    if (!listaOk(alugados)) return res.status(400).json({ erro: 'Datas inválidas' });
    await redis(['SET', 'alugados', JSON.stringify(alugados)]);
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
};
