
// Atalho para buscar um elemento pelo id
const $ = (id) => document.getElementById(id);

// Converte a data de AAAA-MM-DD para DD/MM/AAAA
const br = (data) => data.split('-').reverse().join('/');

// ===== Lista de dias alugados (vem do agenda.js e do servidor) =====
// Se o agenda.js faltar ou vier estragado, a agenda abre normalmente, só sem dias bloqueados.
const dataOk = (t) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t);
const parOk = (p) => Array.isArray(p) && p.length === 2 && dataOk(p[0]) && dataOk(p[1]);
const AGENDA = typeof ALUGADOS !== 'undefined' && Array.isArray(ALUGADOS) ? ALUGADOS.filter(parOk) : [];

// ===== Datas: não permite escolher dias que já passaram =====
const agora = new Date();
const hoje = new Date(agora - agora.getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10);
$('c').min = $('s').min = hoje;
$('c').onchange = () => ($('s').min = $('c').value);

// ===== Agenda: desenha o mês e marca os dias alugados =====
const alugado = (dia) => AGENDA.some(([inicio, fim]) => dia >= inicio && dia <= fim);
let mes = new Date(agora.getFullYear(), agora.getMonth(), 1);

function desenhar() {
  try { desenharMes(); } catch (e) { $('dias').textContent = 'Não foi possível carregar a agenda. Confirme a data pelo WhatsApp.'; }
}

function desenharMes() {
  const ano = mes.getFullYear();
  const m = mes.getMonth();
  $('titulo').textContent = mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  let html = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<b>${d}</b>`).join('');
  html += '<span></span>'.repeat(mes.getDay()); // espaços antes do dia 1

  const total = new Date(ano, m + 1, 0).getDate();
  for (let d = 1; d <= total; d++) {
    const data = `${ano}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (alugado(data)) html += `<span class="alugado" title="Indisponível" aria-label="${d}, indisponível">${d}</span>`;
    else html += `<span class="${data < hoje ? 'passado' : ''}">${d}</span>`;
  }
  $('dias').innerHTML = html;
}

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

// ===== Agenda online: busca os dias alugados salvos no servidor =====
// Se ainda não há nada salvo, mantém a lista padrão do agenda.js
fetch('/api/agenda')
  .then((r) => r.json())
  .then((lista) => {
    if (!Array.isArray(lista)) return;
    AGENDA.length = 0;
    AGENDA.push(...lista.filter(parOk));
    desenhar();
  })
  .catch(() => {}); // sem internet/servidor: fica com a lista padrão
