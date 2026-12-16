// Página do dono: login por senha e edição dos dias alugados
const $ = (id) => document.getElementById(id);
const br = (d) => d.split('-').reverse().join('/');
let senha = '';

// Envia a lista para o servidor (que confere a senha)
async function enviar(corpo) {
  const r = await fetch('/api/agenda', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ senha, ...corpo }),
  });
  return r.ok;
}

function listar() {
  $('lista').innerHTML = '';
  ALUGADOS.forEach(([inicio, fim], i) => {
    const item = document.createElement('li');
    const texto = document.createElement('span');
    texto.textContent = `${br(inicio)} a ${br(fim)}`;
    const botao = document.createElement('button');
    botao.textContent = 'Remover';
    botao.onclick = () => salvar(() => ALUGADOS.splice(i, 1));
    item.append(texto, botao);
    $('lista').append(item);
  });
}

async function salvar(alterar) {
  alterar();
  ALUGADOS.sort();
  $('dono-msg').textContent = (await enviar({ alugados: ALUGADOS })) ? 'Salvo!' : 'Não foi possível salvar.';
  listar();
}

// Login: confere a senha e carrega as datas já salvas
$('login').onsubmit = async (e) => {
  e.preventDefault();
  senha = $('senha').value;
  if (!(await enviar({}))) { $('erro').textContent = 'Senha incorreta.'; return; }
  const salvo = await (await fetch('/api/agenda')).json();
  if (Array.isArray(salvo)) { ALUGADOS.length = 0; ALUGADOS.push(...salvo); }
  $('login').hidden = true;
  $('dono').hidden = false;
  listar();
};

$('marcar').onclick = () => {
  const chegada = $('di').value;
  const saida = $('df').value;
  if (!chegada || !saida || saida <= chegada) { $('dono-msg').textContent = 'Escolha a chegada e uma saída depois dela.'; return; }
  const ultimo = new Date(saida + 'T00:00:00Z'); // o dia da saída fica livre
  ultimo.setUTCDate(ultimo.getUTCDate() - 1);
  salvar(() => ALUGADOS.push([chegada, ultimo.toISOString().slice(0, 10)]));
};
