// Função da Vercel: guarda os dias alugados no arquivo agenda.json do seu GitHub.
// Não usa banco de dados. GET = qualquer um lê; POST = só aceito vindo do próprio site.
const { GITHUB_TOKEN, GITHUB_REPO, GITHUB_BRANCH = 'main' } = process.env;
const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/agenda.json`;
const cab = {
  Authorization: `Bearer ${GITHUB_TOKEN}`,
  Accept: 'application/vnd.github+json',
  'User-Agent': 'casa-de-praia-betel',
  'X-GitHub-Api-Version': '2022-11-28',
};
const DATA = /^\d{4}-\d{2}-\d{2}$/;

async function ler() {
  const r = await fetch(`${url}?ref=${GITHUB_BRANCH}`, { headers: cab });
  if (r.status === 404) return { lista: null, sha: undefined }; // ainda não salvou nada
  if (!r.ok) throw new Error('GitHub leitura ' + r.status);
  const j = await r.json();
  return { lista: JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')), sha: j.sha };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!GITHUB_TOKEN || !GITHUB_REPO) {
    return res.status(500).json({ erro: 'Faltam variáveis de ambiente na Vercel.' });
  }
  try {
    if (req.method === 'GET') {
      const { lista } = await ler();
      return res.status(200).json(lista);
    }
    if (req.method === 'POST') {
      const origem = req.headers.origin;
      if (!origem || new URL(origem).host !== req.headers.host) return res.status(403).json({ erro: 'Origem não permitida.' });
      const lista = req.body && req.body.alugados;
      const ok = Array.isArray(lista) && lista.length <= 500 &&
        lista.every((p) => Array.isArray(p) && p.length === 2 && DATA.test(p[0]) && DATA.test(p[1]) && p[0] <= p[1]);
      if (!ok) return res.status(400).json({ erro: 'Lista inválida.' });

      const { sha } = await ler();
      const r = await fetch(url, {
        method: 'PUT',
        headers: cab,
        body: JSON.stringify({
          message: 'Atualiza agenda',
          content: Buffer.from(JSON.stringify(lista, null, 2)).toString('base64'),
          branch: GITHUB_BRANCH,
          sha,
        }),
      });
      if (!r.ok) return res.status(502).json({ erro: 'GitHub escrita ' + r.status });
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ erro: 'Método não permitido.' });
  } catch (e) {
    return res.status(500).json({ erro: 'Falha no servidor.' });
  }
};
