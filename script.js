// Funções da página pública
const $ = (id) => document.getElementById(id);
const br = (data) => data.split('-').reverse().join('/');
const hoje = new Date();
const hojeISO = `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}-${String(hoje.getDate()).padStart(2,'0')}`;

$('c').min = hojeISO;
$('s').min = hojeISO;
$('c').addEventListener('change', () => {
  $('s').min = $('c').value || hojeISO;
  if ($('s').value && $('s').value <= $('c').value) $('s').value = '';
});

const alugado = (dia) => ALUGADOS.some(([inicio, fim]) => dia >= inicio && dia <= fim);
let mes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);

function desenhar() {
  const ano = mes.getFullYear();
  const m = mes.getMonth();
  $('titulo').textContent = mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  let html = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<b>${d}</b>`).join('');
  html += '<span aria-hidden="true"></span>'.repeat(mes.getDay());

  const total = new Date(ano, m + 1, 0).getDate();
  for (let d = 1; d <= total; d++) {
    const data = `${ano}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (alugado(data)) html += `<span class="alugado" title="Indisponível" aria-label="${d}, indisponível">${d}</span>`;
    else html += `<span class="${data < hojeISO ? 'passado' : ''}">${d}</span>`;
  }
  $('dias').innerHTML = html;
}

$('ant').addEventListener('click', () => { mes.setMonth(mes.getMonth() - 1); desenhar(); });
$('prox').addEventListener('click', () => { mes.setMonth(mes.getMonth() + 1); desenhar(); });
desenhar();

$('f').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const chegada = $('c').value;
  const saida = $('s').value;

  if (!chegada || !saida || chegada < hojeISO || saida <= chegada) {
    $('r').textContent = 'Confira as datas: a chegada não pode ser no passado e a saída deve ser depois da chegada.';
    return;
  }

  // A saída é o dia da desocupação; não conta como noite alugada.
  for (let d = new Date(`${chegada}T12:00:00`); d < new Date(`${saida}T12:00:00`); d.setDate(d.getDate() + 1)) {
    const dia = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    if (alugado(dia)) {
      $('r').textContent = 'Há dias indisponíveis nesse período. Veja a agenda e escolha outras datas.';
      return;
    }
  }

  const mensagem = [
    `Olá! Sou ${$('n').value.trim()}. Quero reservar a Casa de Praia Betel.`,
    `Chegada: ${br(chegada)}`,
    `Saída: ${br(saida)}`,
    `Pessoas: ${$('p').value}`,
    $('m').value.trim(),
  ].filter(Boolean).join('\n');

  const url = 'https://wa.me/5519997959853?text=' + encodeURIComponent(mensagem);
  const link = document.createElement('a');
  link.className = 'btn';
  link.target = '_blank';
  link.rel = 'noopener';
  link.href = url;
  link.textContent = 'Abrir conversa no WhatsApp';
  $('r').replaceChildren(link);
  window.open(url, '_blank', 'noopener');
});

document.querySelectorAll('figure img').forEach((foto) => {
  foto.addEventListener('click', () => {
    const janela = $('d');
    janela.querySelector('img').src = foto.src;
    janela.querySelector('img').alt = foto.alt;
    janela.showModal();
  });
});

// A API deve responder GET com um array de períodos ou { alugados: [...] }.
fetch('/api/agenda')
  .then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  })
  .then((dados) => {
    const lista = Array.isArray(dados) ? dados : dados?.alugados;
    if (!Array.isArray(lista)) return;
    ALUGADOS.splice(0, ALUGADOS.length, ...lista);
    desenhar();
  })
  .catch(() => {
    // Mantém as datas locais de agenda.js se a API estiver indisponível.
  });
