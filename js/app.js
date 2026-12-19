if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

const DB_KEY = 'igreja_eloas_mobile_v2_4';

const estadoPadrao = {
  igrejas: [],
  membros: [],
  cargos: ['Pastor', 'Evangelista', 'Presbítero', 'Diácono', 'Secretário', 'Membro'],
  caixa: [],
  carnes: [],
  patrimonio: []
};

function carregarDB() {
  try {
    const salvo = localStorage.getItem(DB_KEY);
    return salvo ? { ...estadoPadrao, ...JSON.parse(salvo) } : JSON.parse(JSON.stringify(estadoPadrao));
  } catch (e) {
    return JSON.parse(JSON.stringify(estadoPadrao));
  }
}

let db = carregarDB();

function salvarDB() {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  atualizarBadges();
}

function abrirTela(idTela) {
  document.querySelectorAll('.tela').forEach(t => t.classList.remove('ativa'));
  document.getElementById(idTela).classList.add('ativa');
  window.scrollTo(0, 0);
  if (idTela === 'tela-membros') preencherSelectCargos();
  if (idTela === 'tela-cartas') montarTextoCarta();
}

function voltarHome() {
  abrirTela('tela-home');
  atualizarBadges();
}

function formatarMoeda(v) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function atualizarBadges() {
  document.getElementById('badge-igrejas').textContent = `• ${db.igrejas.length} igreja(s) cadastrada(s)`;
  document.getElementById('badge-membros').textContent = `• ${db.membros.length} membro(s) ativo(s)`;
  document.getElementById('badge-cargos').textContent = `• ${db.cargos.length} função(ões) ativa(s)`;

  const saldo = db.caixa.reduce((acc, item) => item.tipo === 'ENTRADA' ? acc + item.valor : acc - item.valor, 0);
  document.getElementById('badge-caixa').textContent = `• Saldo: ${formatarMoeda(saldo)}`;
  const resumoTopo = document.getElementById('resumo-caixa-topo');
  if (resumoTopo) resumoTopo.textContent = `Saldo Atual: ${formatarMoeda(saldo)}`;

  let abertas = 0;
  db.carnes.forEach(c => { abertas += c.parcelas.filter(p => !p.pago).length; });
  document.getElementById('badge-carnes').textContent = `• ${abertas} parcela(s) em aberto`;
  document.getElementById('badge-patrimonio').textContent = `• ${db.patrimonio.length} item(ns) inventariado(s)`;
}

function salvarIgreja() {
  const nome = document.getElementById('igr-nome').value.trim();
  if (!nome) return alert('Informe o nome da igreja!');
  db.igrejas.push({
    id: Date.now(),
    nome,
    pastor: document.getElementById('igr-pastor').value.trim() || 'Não informado',
    pix: document.getElementById('igr-pix').value.trim() || 'Não cadastrada',
    endereco: document.getElementById('igr-end').value.trim() || ''
  });
  ['igr-nome', 'igr-pastor', 'igr-pix', 'igr-end'].forEach(id => document.getElementById(id).value = '');
  salvarDB();
  renderIgrejas();
}

function renderIgrejas() {
  const el = document.getElementById('lista-igrejas');
  el.innerHTML = db.igrejas.map((i, idx) => `
    <div class="item-lista">
      <div class="item-info">
        <h4>⛪ ${i.nome}</h4>
        <p>Pr.: ${i.pastor} | PIX: ${i.pix}</p>
        <p>${i.endereco}</p>
      </div>
      <div class="item-acoes">
        <button class="btn-danger" onclick="removerItem('igrejas', ${idx}, renderIgrejas)">Excluir</button>
      </div>
    </div>
  `).join('');
}

function preencherSelectCargos() {
  const sel = document.getElementById('mem-cargo');
  sel.innerHTML = db.cargos.map(c => `<option value="${c}">${c}</option>`).join('');
}

function salvarMembro() {
  const nome = document.getElementById('mem-nome').value.trim();
  if (!nome) return alert('Informe o nome do membro!');
  db.membros.push({
    id: Date.now(),
    nome,
    cargo: document.getElementById('mem-cargo').value,
    tel: document.getElementById('mem-tel').value.trim(),
    batismo: document.getElementById('mem-batismo').value.trim()
  });
  ['mem-nome', 'mem-tel', 'mem-batismo'].forEach(id => document.getElementById(id).value = '');
  salvarDB();
  renderMembros();
}

function renderMembros() {
  const el = document.getElementById('lista-membros');
  el.innerHTML = db.membros.map((m, idx) => `
    <div class="item-lista">
      <div class="item-info">
        <h4>👤 ${m.nome} (${m.cargo})</h4>
        <p>${m.tel || 'Sem telefone'} • ${m.batismo || 'Membro ativo'}</p>
      </div>
      <div class="item-acoes">
        ${m.tel ? `<button class="btn-mini" onclick="enviarFichaMembroWpp(${idx})">📲 Wpp</button>` : ''}
        <button class="btn-danger" onclick="removerItem('membros', ${idx}, renderMembros)">Excluir</button>
      </div>
    </div>
  `).join('');
}

function enviarFichaMembroWpp(idx) {
  const m = db.membros[idx];
  const igreja = db.igrejas[0]?.nome || 'Nossa Igreja';
  const msg = `*FICHA DE MEMBRO - ${igreja.toUpperCase()}*\n\n*Nome:* ${m.nome}\n*Cargo:* ${m.cargo}\n*Situação:* ${m.batismo || 'Ativo'}\n\n_Gerado pelo Sistema Igreja 2.4_`;
  const num = m.tel.replace(/\D/g, '');
  window.open(`https://wa.me{num}?text=${encodeURIComponent(msg)}`, '_blank');
}

function salvarCargo() {
  const nome = document.getElementById('car-nome').value.trim();
  if (!nome) return;
  if (!db.cargos.includes(nome)) db.cargos.push(nome);
  document.getElementById('car-nome').value = '';
  salvarDB();
  renderCargos();
}

function renderCargos() {
  const el = document.getElementById('lista-cargos');
  el.innerHTML = db.cargos.map((c, idx) => `
    <div class="item-lista">
      <div class="item-info"><h4>🎖️ ${c}</h4></div>
      <div class="item-acoes">
        <button class="btn-danger" onclick="removerItem('cargos', ${idx}, renderCargos)">Excluir</button>
      </div>
    </div>
  `).join('');
}

function salvarCaixa() {
  const tipo = document.getElementById('cai-tipo').value;
  const desc = document.getElementById('cai-desc').value.trim();
  const valor = parseFloat(document.getElementById('cai-valor').value);
  if (!desc || isNaN(valor) || valor <= 0) return alert('Preencha descrição e valor válido!');
  db.caixa.unshift({
    id: Date.now(),
    tipo,
    desc,
    valor,
    data: new Date().toLocaleDateString('pt-BR')
  });
  document.getElementById('cai-desc').value = '';
  document.getElementById('cai-valor').value = '';
  salvarDB();
  renderCaixa();
}

function renderCaixa() {
  const el = document.getElementById('lista-caixa');
  el.innerHTML = db.caixa.map((c, idx) => `
    <div class="item-lista">
      <div class="item-info">
        <h4 style="color:${c.tipo === 'ENTRADA' ? '#22c55e' : '#ef4444'}">
          ${c.tipo === 'ENTRADA' ? '➕' : '➖'} ${formatarMoeda(c.valor)} — ${c.desc}
        </h4>
        <p>Data: ${c.data}</p>
      </div>
      <div class="item-acoes">
        <button class="btn-danger" onclick="removerItem('caixa', ${idx}, renderCaixa)">Excluir</button>
      </div>
    </div>
  `).join('');
}

function enviarResumoCaixaWpp() {
  const entradas = db.caixa.filter(c => c.tipo === 'ENTRADA').reduce((a, b) => a + b.valor, 0);
  const saidas = db.caixa.filter(c => c.tipo === 'SAIDA').reduce((a, b) => a + b.valor, 0);
  const saldo = entradas - saidas;
  const igreja = db.igrejas[0]?.nome || 'Tesouraria da Igreja';
  const msg = `*FECHAMENTO DE CAIXA - ${igreja.toUpperCase()}*\n📅 Data: ${new Date().toLocaleDateString('pt-BR')}\n\n➕ *Entradas:* ${formatarMoeda(entradas)}\n➖ *Saídas:* ${formatarMoeda(saidas)}\n💰 *Saldo Atual:* ${formatarMoeda(saldo)}`;
  window.open(`https://wa.me{encodeURIComponent(msg)}`, '_blank');
}

function gerarCarne() {
  const nome = document.getElementById('crn-nome').value.trim();
  const campanha = document.getElementById('crn-campanha').value.trim() || 'Contribuição';
  const valor = parseFloat(document.getElementById('crn-valor').value);
  const qtd = parseInt(document.getElementById('crn-parcelas').value) || 1;
  if (!nome || isNaN(valor) || valor <= 0) return alert('Preencha nome e valor da parcela!');

  const parcelas = [];
  for (let i = 1; i <= qtd; i++) {
    parcelas.push({ num: i, valor, pago: false, dataPago: '' });
  }
  db.carnes.unshift({ id: Date.now(), nome, campanha, parcelas });
  document.getElementById('crn-nome').value = '';
  salvarDB();
  renderCarnes();
}

function toggleParcelaCarne(idxCarne, idxParc) {
  const p = db.carnes[idxCarne].parcelas[idxParc];
  p.pago = !p.pago;
  p.dataPago = p.pago ? new Date().toLocaleDateString('pt-BR') : '';
  salvarDB();
  renderCarnes();
}

function enviarCarneWpp(idxCarne) {
  const c = db.carnes[idxCarne];
  const pagas = c.parcelas.filter(p => p.pago).length;
  const pix = db.igrejas[0]?.pix || 'Solicite na secretaria';
  const igreja = db.igrejas[0]?.nome || 'Igreja';
  const linhas = c.parcelas.map(p => `${p.pago ? '✅' : '⏳'} Parcela ${p.num}/${c.parcelas.length} (${formatarMoeda(p.valor)}) ${p.pago ? '- Pago ' + p.dataPago : '- Em aberto'}`).join('\n');
  const msg = `*CARNÊ DIGITAL - ${igreja.toUpperCase()}*\n👤 *Contribuinte:* ${c.nome}\n📌 *Finalidade:* ${c.campanha}\n📊 *Progresso:* ${pagas}/${c.parcelas.length} pagas\n\n${linhas}\n\n🔑 *Chave PIX para pagamento:*\n${pix}`;
  window.open(`https://wa.me{encodeURIComponent(msg)}`, '_blank');
}

function renderCarnes() {
  const el = document.getElementById('lista-carnes');
  el.innerHTML = db.carnes.map((c, idxC) => {
    const botoesParcelas = c.parcelas.map((p, idxP) => `
      <button class="btn-mini" style="background:${p.pago ? '#14532d' : '#1e293b'}; color:${p.pago ? '#86efac' : '#fbbf24'}"
        onclick="toggleParcelaCarne(${idxC}, ${idxP})">
        ${p.pago ? '✅' : '⏳'} ${p.num}ª (${formatarMoeda(p.valor)})
      </button>
    `).join('');
    return `
      <div class="box-form">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h4>🧾 ${c.nome} — ${c.campanha}</h4>
          <button class="btn-danger" onclick="removerItem('carnes', ${idxC}, renderCarnes)">Excluir</button>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px;">${botoesParcelas}</div>
        <button class="btn-acao btn-wpp" onclick="enviarCarneWpp(${idxC})">📲 Enviar Carnê / PIX no WhatsApp</button>
      </div>
    `;
  }).join('');
}

function salvarPatrimonio() {
  const item = document.getElementById('pat-item').value.trim();
  const qtd = parseInt(document.getElementById('pat-qtd').value) || 1;
  const resp = document.getElementById('pat-resp').value.trim() || 'Secretaria';
  if (!item) return alert('Informe o item patrimonial!');
  db.patrimonio.push({ id: Date.now(), item, qtd, resp });
  document.getElementById('pat-item').value = '';
  document.getElementById('pat-resp').value = '';
  salvarDB();
  renderPatrimonio();
}

function renderPatrimonio() {
  const el = document.getElementById('lista-patrimonio');
  el.innerHTML = db.patrimonio.map((p, idx) => `
    <div class="item-lista">
      <div class="item-info">
        <h4>📦 ${p.qtd}x ${p.item}</h4>
        <p>Obs/Resp.: ${p.resp}</p>
      </div>
      <div class="item-acoes">
        <button class="btn-danger" onclick="removerItem('patrimonio', ${idx}, renderPatrimonio)">Excluir</button>
      </div>
    </div>
  `).join('');
}

function montarTextoCarta() {
  const modelo = document.getElementById('crt-modelo').value;
  const nome = document.getElementById('crt-nome').value.trim() || '[NOME COMPLETO]';
  const extra = document.getElementById('crt-extra').value.trim() || '[CARGO / FILIAÇÃO]';
  const igreja = db.igrejas[0]?.nome || 'IGREJA EVANGÉLICA';
  const pastor = db.igrejas[0]?.pastor || 'Pastor Presidente';
  const dataHoje = new Date().toLocaleDateString('pt-BR');

  let texto = '';
  if (modelo === 'RECOMENDACAO') {
    texto = `CARTA DE RECOMENDAÇÃO\n\nA ${igreja} recomenda à igreja onde esta for apresentada o(a) irmão(ã) ${nome}, exercendo a função de ${extra}, que se acha em plena comunhão com esta igreja.\n\nPor ser verdade, assinamos a presente em ${dataHoje}.\n\n_____________________________\n${pastor}\nPastor Presidente`;
  } else if (modelo === 'MUDANCA') {
    texto = `CARTA DE MUDANÇA / TRANSFERÊNCIA\n\nA ${igreja} apresenta e transfere o(a) irmão(ã) ${nome} (${extra}), membro em plena comunhão, para que seja recebido(a) nessa amada congregação.\n\nData: ${dataHoje}\n\n_____________________________\n${pastor}\nPastor Presidente`;
  } else {
    texto = `CERTIFICADO DE APRESENTAÇÃO DE CRIANÇA\n\nCertificamos que a criança ${nome}, filho(a) de ${extra}, foi apresentada ao Senhor na ${igreja} no dia ${dataHoje}, conforme as Sagradas Escrituras.\n\n_____________________________\n${pastor}\nPastor Oficiante`;
  }
  document.getElementById('crt-texto').value = texto;
}

function enviarCartaWpp() {
  const texto = document.getElementById('crt-texto').value.trim();
  if (!texto) return;
  window.open(`https://wa.me{encodeURIComponent(texto)}`, '_blank');
}

function exportarBackup() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `backup_igreja_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

function importarBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const dados = JSON.parse(e.target.result);
      db = { ...estadoPadrao, ...dados };
      salvarDB();
      atualizarTudo();
      alert('Backup restaurado com sucesso!');
    } catch (err) {
      alert('Arquivo de backup inválido!');
    }
  };
  reader.readAsText(file);
}

function removerItem(chave, idx, callback) {
  if (!confirm('Deseja realmente excluir este registro?')) return;
  db[chave].splice(idx, 1);
  salvarDB();
  callback();
}

function atualizarTudo() {
  renderIgrejas();
  renderMembros();
  renderCargos();
  renderCaixa();
  renderCarnes();
  renderPatrimonio();
  atualizarBadges();
}

window.addEventListener('DOMContentLoaded', atualizarTudo);

let eventoInstalacao = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  eventoInstalacao = e;
  const banner = document.getElementById('banner-instalar');
  if (banner) banner.style.display = 'block';
});

window.addEventListener('DOMContentLoaded', () => {
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  if (isStandalone) return;

  const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const banner = document.getElementById('banner-instalar');
  const texto = document.getElementById('texto-instalar');
  const btn = document.getElementById('btn-instalar-pwa');

  if (banner) {
    banner.style.display = 'block';
    if (isIos) {
      texto.innerHTML = 'No <b>iPhone</b>: toque no ícone <b>Compartilhar (⬆️)</b> na barra abaixo e escolha <b>"Adicionar à Tela de Início"</b>.';
      btn.style.display = 'none';
    }
  }
});

async function instalarAppCelular() {
  if (eventoInstalacao) {
    eventoInstalacao.prompt();
    const { outcome } = await eventoInstalacao.userChoice;
    if (outcome === 'accepted') {
      document.getElementById('banner-instalar').style.display = 'none';
    }
    eventoInstalacao = null;
  } else {
    alert('Toque nos 3 pontinhos (⋮) no canto superior do navegador e selecione "Adicionar à tela inicial" ou "Instalar aplicativo".');
  }
}
