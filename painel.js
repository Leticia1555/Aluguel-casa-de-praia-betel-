// Página do dono (sem banco de dados): gera o texto do agenda.js
const $ = (id) => document.getElementById(id);
const br = (d) => d.split('-').reverse().join('/');

// Monta o conteúdo completo do arquivo agenda.js
function gerar() {
  const linhas = ALUGADOS.map(([a, b]) => `  ['${a}', '${b}'],`).join('\n');
  $('codigo').value =
`// ===== DIAS ALUGADOS =====
// Uma linha por aluguel: ['primeiro dia', 'último dia'] no formato AAAA-MM-DD
// Exemplo: ['2027-03-12', '2027-03-14'],
const ALUGADOS = [
${linhas}
];
`;
}

// Mostra a lista de reservas com botão para remover
function listar() {
  $('lista').innerHTML = '';
  ALUGADOS.forEach(([inicio, fim], i) => {
    const item = document.createElement('li');
    const texto = document.createElement('span');
    texto.textContent = `${br(inicio)} a ${br(fim)}`;
    const botao = document.createElement('button');
    botao.textContent = 'Remover';
    botao.onclick = () => { ALUGADOS.splice(i, 1); listar(); };
    item.append(texto, botao);
    $('lista').append(item);
  });
  gerar();
}

$('marcar').onclick = () => {
  const chegada = $('di').value;
  const saida = $('df').value;
  if (!chegada || !saida || saida <= chegada) {
    $('dono-msg').textContent = 'Escolha a chegada e uma saída depois dela.';
    return;
  }
  const ultimo = new Date(saida + 'T00:00:00Z'); // o dia da saída fica livre
  ultimo.setUTCDate(ultimo.getUTCDate() - 1);
  ALUGADOS.push([chegada, ultimo.toISOString().slice(0, 10)]);
  ALUGADOS.sort();
  $('dono-msg').textContent = 'Adicionada. Agora copie o texto abaixo.';
  listar();
};

$('copiar').onclick = async () => {
  $('codigo').select();
  try { await navigator.clipboard.writeText($('codigo').value); }
  catch (e) { document.execCommand('copy'); }
  $('dono-msg').textContent = 'Texto copiado! Cole no agenda.js do GitHub e salve (Commit).';
};

listar();
