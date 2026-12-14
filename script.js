
// Atalho para buscar um elemento pelo id
const $ = (id) => document.getElementById(id);

// Converte a data de AAAA-MM-DD para DD/MM/AAAA
const br = (data) => data.split('-').reverse().join('/');

// ===== Datas: não permite escolher dias que já passaram =====
const agora = new Date();
const hoje = new Date(agora - agora.getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10);
$('c').min = $('s').min = hoje;
$('c').onchange = () => ($('s').min = $('c').value);

// ===== Agenda: desenha o mês e marca os dias alugados =====
const noPeriodo = (lista, dia) => lista.some(([inicio, fim]) => dia >= inicio && dia <= fim);
const fechado = (dia) => noPeriodo(FECHADOS, dia);
const alugado = (dia) => fechado(dia) || noPeriodo(ALUGADOS, dia);
let mes = new Date(agora.getFullYear(), agora.getMonth(), 1);

function desenhar() {
  const ano = mes.getFullYear();
  const m = mes.getMonth();
  $('titulo').textContent = mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  let html = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<b>${d}</b>`).join('');
  html += '<span></span>'.repeat(mes.getDay()); // espaços antes do dia 1

  const total = new Date(ano, m + 1, 0).getDate();
  for (let d = 1; d <= total; d++) {
    const data = `${ano}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (alugado(data)) html += `<span class="alugado${fechado(data) ? ' fechado' : ''}" title="Indisponível" aria-label="${d}, indisponível">${d}</span>`;
    else html += `<span class="${data < hoje ? 'passado' : ''}">${d}</span>`;
  }
  $('dias').innerHTML = html;
}

// Lista, embaixo da agenda, os períodos agendados que ainda não terminaram
function listarAgendados() {
  const faixa = (lista, classe) => lista
    .filter(([, fim]) => fim >= hoje)
    .map(([inicio, fim]) => `<p class="${classe}"><b>Agendado:</b> ${br(inicio)} a ${br(fim)}</p>`);
  const todas = [...faixa(FECHADOS, 'fechado'), ...faixa(ALUGADOS.slice().sort(), '')];
  $('agendados').innerHTML = todas.join('');
}
listarAgendados();

$('ant').onclick = () => { mes.setMonth(mes.getMonth() - 1); desenhar(); };
$('prox').onclick = () => { mes.setMonth(mes.getMonth() + 1); desenhar(); };
desenhar();

// ===== Reserva: monta a mensagem e abre o WhatsApp =====
$('f').onsubmit = (evento) => {
  evento.preventDefault();

  if ($('s').value <= $('c').value) {
    $('r').textContent = 'A saída precisa ser depois da chegada.';
    return;
  }

  // Bloqueia o pedido se alguma noite já estiver alugada
  for (let d = new Date($('c').value); d < new Date($('s').value); d.setUTCDate(d.getUTCDate() + 1)) {
    if (alugado(d.toISOString().slice(0, 10))) {
      $('r').textContent = 'Há dias indisponíveis nesse período. Veja a agenda e escolha outras datas.';
      return;
    }
  }

  const mensagem = [
    `Olá! Sou ${$('n').value}. Quero reservar a Casa de Praia Betel.`,
    `Chegada: ${br($('c').value)}`,
    `Saída: ${br($('s').value)}`,
    `Pessoas: ${$('p').value}`,
    $('m').value,
  ].join('\n');

  // Para trocar o número, altere aqui e nos links wa.me do HTML
  const url = 'https://wa.me/5519997959853?text=' + encodeURIComponent(mensagem);

  // Link reserva, caso o navegador bloqueie a nova janela
  $('r').innerHTML = '<a class="btn" target="_blank" rel="noopener">Abrir conversa no WhatsApp</a>';
  $('r').firstChild.href = url;
  window.open(url, '_blank', 'noopener');
};

// ===== Galeria: toque na foto para ampliar =====
document.querySelectorAll('figure img').forEach((foto) => {
  foto.onclick = () => {
    const janela = $('d');
    janela.firstChild.src = foto.src;
    janela.firstChild.alt = foto.alt;
    janela.showModal();
  };
});
