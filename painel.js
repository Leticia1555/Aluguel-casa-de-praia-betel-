// Página do dono: edição dos dias alugados (salva automaticamente via /api/agenda)
const $ = (id) => document.getElementById(id);
const br = (d) => d.split('-').reverse().join('/');
const dataOk = (t) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t);
const parOk = (x) => Array.isArray(x) && x.length === 2 && dataOk(x[0]) && dataOk(x[1]);
// Se o agenda.js faltar ou vier estragado, o painel abre com a lista vazia
const AGENDA = typeof ALUGADOS !== 'undefined' && Array.isArray(ALUGADOS) ? ALUGADOS.filter(parOk) : [];

async function carregar() {
  try {
    const salvo = await (await fetch('/api/agenda')).json();
    if (Array.isArray(salvo)) { AGENDA.length = 0; AGENDA.push(...salvo.filter(parOk)); }
  } catch {}
  listar();
}

function listar() {
  $('lista').innerHTML = '';
  AGENDA.forEach(([inicio, fim], i) => {
    const item = document.createElement('li');
    const texto = document.createElement('span');
    texto.textContent = `${br(inicio)} a ${br(fim)}`;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = 'Remover';
    botao.onclick = () => salvar(() => AGENDA.splice(i, 1));
    item.append(texto, botao);
    $('lista').append(item);
  });
}

async function salvar(alterar) {
  alterar();
  AGENDA.sort();
  let status = 0;
  try {
    status = (await fetch('/api/agenda', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alugados: AGENDA }),
    })).status;
  } catch {}
  if (status === 200) { $('dono-msg').textContent = 'Salvo! Já aparece na agenda do site.'; listar(); return; }
  $('dono-msg').textContent = 'Não foi possível salvar.';
  carregar(); // desfaz a alteração na tela
}

$('marcar').onclick = () => {
  const chegada = $('di').value;
  const saida = $('df').value;
  if (!chegada || !saida || saida <= chegada) { $('dono-msg').textContent = 'Escolha a chegada e uma saída depois dela.'; return; }
  const ultimo = new Date(saida + 'T00:00:00Z'); // o dia da saída fica livre
  ultimo.setUTCDate(ultimo.getUTCDate() - 1);
  salvar(() => AGENDA.push([chegada, ultimo.toISOString().slice(0, 10)]));
};

carregar();
