// Página de administração. A proteção real precisa ser feita no servidor.
const $ = (id) => document.getElementById(id);
const br = (data) => data.split('-').reverse().join('/');

function validarLista(lista) {
  return Array.isArray(lista) && lista.every((item) =>
    Array.isArray(item) && item.length === 2 &&
    /^\d{4}-\d{2}-\d{2}$/.test(item[0]) &&
    /^\d{4}-\d{2}-\d{2}$/.test(item[1]) &&
    item[1] >= item[0]
  );
}

async function carregar() {
  const resposta = await fetch('/api/agenda');
  if (!resposta.ok) throw new Error(`Falha ao carregar (HTTP ${resposta.status})`);
  const dados = await resposta.json();
  const lista = Array.isArray(dados) ? dados : dados?.alugados;
  if (!validarLista(lista)) throw new Error('A API retornou uma lista de datas inválida.');
  ALUGADOS.splice(0, ALUGADOS.length, ...lista);
}

async function enviar() {
  const resposta = await fetch('/api/agenda', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ alugados: ALUGADOS }),
  });
  if (!resposta.ok) throw new Error(`Falha ao salvar (HTTP ${resposta.status})`);
}

function listar() {
  $('lista').replaceChildren();
  ALUGADOS.forEach(([inicio, fim], indice) => {
    const item = document.createElement('li');
    const texto = document.createElement('span');
    texto.textContent = `${br(inicio)} a ${br(fim)}`;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = 'Remover';
    botao.addEventListener('click', () => salvar(() => ALUGADOS.splice(indice, 1)));
    item.append(texto, botao);
    $('lista').append(item);
  });
}

async function salvar(alterar) {
  const anterior = ALUGADOS.map((periodo) => [...periodo]);
  alterar();
  ALUGADOS.sort((a, b) => a[0].localeCompare(b[0]));
  try {
    await enviar();
    $('dono-msg').textContent = 'Salvo com sucesso.';
  } catch (erro) {
    ALUGADOS.splice(0, ALUGADOS.length, ...anterior);
    $('dono-msg').textContent = `${erro.message}. As alterações foram desfeitas.`;
  }
  listar();
}

(async () => {
  try {
    await carregar();
    listar();
    $('dono-msg').textContent = '';
  } catch (erro) {
    $('dono-msg').textContent = `${erro.message}. Verifique se o servidor da agenda está configurado.`;
  }
})();

$('marcar').addEventListener('click', () => {
  const chegada = $('di').value;
  const saida = $('df').value;
  if (!chegada || !saida || saida <= chegada) {
    $('dono-msg').textContent = 'Escolha a chegada e uma saída depois dela.';
    return;
  }

  const ultimoDia = new Date(`${saida}T12:00:00`);
  ultimoDia.setDate(ultimoDia.getDate() - 1);
  const ultimo = `${ultimoDia.getFullYear()}-${String(ultimoDia.getMonth()+1).padStart(2,'0')}-${String(ultimoDia.getDate()).padStart(2,'0')}`;

  const conflito = ALUGADOS.some(([inicio, fim]) => chegada <= fim && ultimo >= inicio);
  if (conflito) {
    $('dono-msg').textContent = 'Esse período se sobrepõe a uma data já marcada.';
    return;
  }
  salvar(() => ALUGADOS.push([chegada, ultimo]));
});
