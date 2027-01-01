"use strict";
// Área PREFEITURA: para onde vai o dinheiro (dados do Portal da Transparência da PJF)
const PREF = {resumo: null, empenhos: {}};
const FONTE_PREF = "https://www.pjf.mg.gov.br/transparencia/dados_abertos/arquivos.php";
const NOMES_MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function reais(v, curto = true) {
  v = v || 0;
  const a = Math.abs(v), s = v < 0 ? "-" : "";
  if (curto && a >= 1e9) return `${s}R$ ${(a / 1e9).toLocaleString("pt-BR", {maximumFractionDigits: 2})} bi`;
  if (curto && a >= 1e6) return `${s}R$ ${(a / 1e6).toLocaleString("pt-BR", {maximumFractionDigits: 1})} mi`;
  if (curto && a >= 1e4) return `${s}R$ ${(a / 1e3).toLocaleString("pt-BR", {maximumFractionDigits: 0})} mil`;
  return `${s}R$ ${a.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
}
const secNome = n => /^#?n\/?a$/i.test(String(n || "").trim()) ? "Unidade não informada pela Prefeitura" : String(n || "").replace(/\bMuncipal\b/g, "Municipal");
const numEmp = n => /^\d{4}[A-Z]{0,2}$/i.test(String(n || "").trim()) ? "" : String(n || "").trim();
const cnpjFmt = c => c && c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : c;
const fonteLink = (t = "fonte oficial") => `<a href="${FONTE_PREF}" target="_blank" rel="noopener">${t}</a>`;

async function prefResumo() {
  if (!PREF.resumo) PREF.resumo = await fetch("dados/prefeitura/resumo.json").then(r => r.json());
  return PREF.resumo;
}
async function prefEmpenhos(ano) {
  if (!PREF.empenhos[ano]) {
    app.innerHTML = '<p class="carregando">Carregando todos os gastos do ano (pode levar alguns segundos no celular)…</p>';
    const d = await fetch(`dados/prefeitura/empenhos_${ano}.json`).then(r => r.json());
    d.empenhos.forEach(x => x._busca = norm(`${x[6]} ${x[2] >= 0 ? d.credores[x[2]][1] + " " + d.credores[x[2]][0] : ""} ${d.secretarias[x[1]]} ${d.elementos[x[3]]}`));
    PREF.empenhos[ano] = d;
  }
  return PREF.empenhos[ano];
}
function anosDisp(R) { return Object.keys(R.anos).sort().reverse(); }
function seletorAnos(R, ano, base) {
  return `<div class="anos">${anosDisp(R).map(a => `<button class="${a == ano ? "on" : ""}" onclick="location.hash='${base}${a}'">${a}</button>`).join("")}</div>`;
}
const explicacao = `<div class="info"><b>Como ler:</b> <b>empenhado</b> é o dinheiro reservado para uma despesa; <b>liquidado</b> é quando a Prefeitura confere que o serviço ou produto foi entregue; <b>pago</b> é o dinheiro que efetivamente saiu. Os valores incluem anulações e correções feitas pela própria Prefeitura.</div>`;

function itemEmpenho(d, x) {
  const credor = x[2] >= 0 ? `<a href="#/prefeitura/empresa/${d.ano}/${d.credores[x[2]][0]}">${esc(d.credores[x[2]][1])}</a>` : "Pessoa física (nome não exibido)";
  return `<div class="item">
    <div class="topo">${x[0] ? dataBR(x[0]) + " · " : ""}${numEmp(x[7]) ? `Empenho nº ${esc(numEmp(x[7]))} · ` : ""}${esc(secNome(d.secretarias[x[1]]))}</div>
    <div class="txt"><b>${credor}</b>${x[6] ? "<br>" + esc(x[6]) : ""}</div>
    <div class="pe">${esc(d.elementos[x[3]])} · empenhado ${reais(x[4], false)} · pago ${reais(x[5], false)}</div>
  </div>`;
}
function listaEmpenhos(d, itens, alvo) {
  let n = 0;
  const box = document.createElement("div"), btn = document.createElement("button");
  btn.className = "mais";
  const mais = () => {
    box.insertAdjacentHTML("beforeend", itens.slice(n, n + 40).map(x => itemEmpenho(d, x)).join(""));
    n += 40;
    btn.style.display = n < itens.length ? "block" : "none";
    btn.textContent = `Mostrar mais (${fmt(itens.length - n)} restantes)`;
  };
  btn.onclick = mais;
  alvo.append(box, btn);
  mais();
}


// ---------- Impostômetro (Siconfi / Tesouro Nacional) ----------
let RECEITAS = null, _relogioImp = null;
async function prefReceitas() {
  if (!RECEITAS) RECEITAS = await fetch("dados/prefeitura/receitas.json").then(r => r.ok ? r.json() : null).catch(() => null);
  return RECEITAS;
}
const NOME_MES_LONGO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const mesLongo = am => `${NOME_MES_LONGO[+am.slice(5, 7) - 1]} de ${am.slice(0, 4)}`;
function impostosAno(R, conta, ano) {
  const c = R.contas[conta]; if (!c) return 0;
  return Object.entries(c.meses).filter(([m]) => m.startsWith(String(ano))).reduce((s, [, v]) => s + v, 0);
}
function impostometro(R, agora = new Date()) {
  const conta = "Impostos, Taxas e Contribuições de Melhoria";
  const c = R.contas[conta]; if (!c) return null;
  const ano = agora.getFullYear();
  const oficial = impostosAno(R, conta, ano);
  const porSeg = (c.total_12m || 0) / 365 / 86400;
  const [ua, um] = R.ultimo_mes.split("-").map(Number);
  // estimativa a partir do dia seguinte ao último mês informado (ou de 1º de janeiro, se for de outro ano)
  const inicio = ua === ano ? new Date(ua, um, 1) : new Date(ano, 0, 1);
  const seg = Math.max(0, (agora - inicio) / 1000);
  return {oficial: ua === ano ? oficial : 0, estimado: seg * porSeg, total: (ua === ano ? oficial : 0) + seg * porSeg, porSeg, ano};
}
function blocoImpostometro(R, grande = true) {
  const x = impostometro(R); if (!x) return "";
  return `<div class="placa prefeitura contador impostometro">
    <span class="tx"><span class="ds">Impostômetro de Juiz de Fora: impostos e taxas municipais pagos em ${x.ano}</span>
    <span class="tt num" id="imp-valor">${reais(x.total, false)}</span>
    <span class="ds">IPTU, ISS, ITBI e taxas da Prefeitura. ${x.oficial ? `Até ${mesLongo(R.ultimo_mes)}: valor oficial informado ao Tesouro Nacional. Depois disso: estimativa` : `O ano acabou de começar: por enquanto, tudo é estimativa`} pela média dos últimos 12 meses, cerca de ${reais(x.porSeg * 86400)} por dia.</span></span></div>`;
}
function ligarRelogioImp(R) {
  clearInterval(_relogioImp);
  const el = document.getElementById("imp-valor"); if (!el) return;
  const passo = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 60000 : 1000;
  _relogioImp = setInterval(() => { if (!document.body.contains(el)) return clearInterval(_relogioImp); el.textContent = reais(impostometro(R).total, false); }, passo);
}

async function pgImpostometro() {
  const R = await prefReceitas();
  if (!R) { app.innerHTML = "<h1>Impostômetro</h1><p>Os dados de arrecadação ainda não foram coletados. Tente mais tarde.</p>"; return; }
  const ano = new Date().getFullYear();
  const C = R.contas, imp = C["Impostos, Taxas e Contribuições de Melhoria"], rc = C["RECEITAS CORRENTES (I)"];
  const partes = ["IPTU", "ISS", "ITBI", "Outros Impostos, Taxas e Contribuições de Melhoria"].filter(k => C[k]);
  const meses = Object.entries(imp.meses);
  const maxM = Math.max(...meses.map(([, v]) => v), 1);
  const pop = R.populacao;
  app.innerHTML = `
    <h1>Impostômetro de Juiz de Fora</h1>
    <p class="sub">Quanto os moradores e as empresas de Juiz de Fora pagam em impostos e taxas para a Prefeitura. Dados oficiais que a própria Prefeitura informa ao Tesouro Nacional a cada dois meses.</p>
    ${blocoImpostometro(R)}
    <h2>De onde vem: últimos 12 meses</h2>
    <p class="sub">Até ${mesLongo(R.ultimo_mes)}.</p>
    ${partes.map(k => `<div class="linha"><span class="nm">${esc(C[k].nome)}<div class="barra-p" style="width:${Math.round(100 * (C[k].total_12m || 0) / (imp.total_12m || 1))}%"></div></span><span class="vl">${reais(C[k].total_12m)}</span></div>`).join("")}
    <div class="linha"><span class="nm"><b>Total de impostos e taxas municipais</b></span><span class="vl">${reais(imp.total_12m)}</span></div>
    ${pop ? `<div class="nums verde"><span><b>${reais((imp.total_12m || 0) / pop)}</b>por morador, em 12 meses</span><span><b>${fmt(pop)}</b>moradores (estimativa usada pelo Tesouro)</span></div>` : ""}
    <h2>Mês a mês</h2>
    <div class="meses">${meses.map(([m, v]) => `<div title="${mesLongo(m)}: ${reais(v, false)}" style="height:${Math.round(100 * v / maxM)}%"></div>`).join("")}</div>
    <div class="meses-r">${meses.map(([m]) => `<span>${NOMES_MES[+m.slice(5, 7) - 1]}</span>`).join("")}</div>
    <p class="sub">IPTU costuma pesar no começo do ano, quando vence a cota única.</p>
    ${rc ? `<h2>E o resto do dinheiro?</h2>
    <p>Impostos e taxas municipais são só uma parte. Somando os repasses da União e do Estado (como FPM, ICMS, IPVA e verbas do SUS e da educação) e outras receitas, a Prefeitura recebeu <b>${reais(rc.total_12m)}</b> em receitas correntes nos últimos 12 meses. Os impostos e taxas municipais foram ${Math.round(100 * (imp.total_12m || 0) / (rc.total_12m || 1))}% disso.</p>
    ${["Cota-Parte do FPM", "Cota-Parte do ICMS", "Cota-Parte do IPVA"].filter(k => C[k]).map(k => `<div class="linha"><span class="nm">${esc(C[k].nome)}</span><span class="vl">${reais(C[k].total_12m)}</span></div>`).join("")}` : ""}
    <div class="info">Diferente do impostômetro de São Paulo, que soma todos os impostos do país (federais, estaduais e municipais), este mostra só o que é arrecadado pela Prefeitura de Juiz de Fora. O número que sobe em tempo real depois do último mês informado é uma estimativa; o valor oficial é atualizado quando a Prefeitura envia o próximo relatório ao Tesouro.</div>
    <p class="sub">Fonte: ${esc(R.fonte)}. <a href="${R.fonte_url}" target="_blank" rel="noopener">Ver os dados oficiais</a> · coletado em ${esc(R.coletado_em)}.</p>
    <a class="btn-grande prefeitura" href="#/prefeitura">${ic("predios")}<span class="tx">Para onde vai esse dinheiro<small>Gastos por secretaria</small></span>›</a>`;
  ligarRelogioImp(R);
}

async function pgPrefInicio(ano) {
  const R = await prefResumo();
  ano = ano || anosDisp(R)[0];
  const A = R.anos[ano], t = A.total;
  const max = Math.max(...A.secretarias.map(s => s.p), 1);
  const REC = await prefReceitas();
  app.innerHTML = `
    <a class="btn-grande prefeitura" href="#/prefeitura/iptu">${ic("dinheiro")}<span class="tx">Calculadora do IPTU<small>Quanto dá o seu IPTU, quanto economiza à vista e para onde vai o dinheiro</small></span>›</a>
    <a class="btn-grande prefeitura" href="#/prefeitura/lupa">${ic("lupa")}<span class="tx">Gastos na lupa<small>Carros e combustível, viagens, publicidade, shows e a corrida de dezembro</small></span>›</a>
    <a class="btn-alerta" href="#/prefeitura/alertas">${ic("alerta")}<span class="tx"><b>Sinais de alerta nos gastos</b><small>Compras fatiadas, empresas punidas, sócios que doaram para campanhas e mais.</small></span><span class="seta">›</span></a>
    ${REC ? blocoImpostometro(REC) + `<a class="btn-grande prefeitura" href="#/prefeitura/impostometro">${ic("dinheiro")}<span class="tx">Ver o impostômetro completo<small>IPTU, ISS, ITBI, por morador e mês a mês</small></span>›</a>` : ""}
    <h1>Para onde vai o dinheiro da Prefeitura</h1>
    <p class="sub">Quanto cada secretaria e órgão da Prefeitura de Juiz de Fora gastou, segundo os arquivos oficiais de despesas. ${fonteLink("Ver fonte oficial")}${R.fonte_atualizada_em ? ` (atualizada pela Prefeitura em ${esc(R.fonte_atualizada_em)})` : ""}.</p>
    ${seletorAnos(R, ano, "#/prefeitura/ano/")}
    <div class="totais">
      <div><span>Empenhado</span><b>${reais(t.e)}</b></div>
      <div><span>Liquidado</span><b>${reais(t.l)}</b></div>
      <div><span>Pago</span><b class="p-verde">${reais(t.p)}</b></div>
    </div>
    <a class="btn-grande prefeitura" href="#/prefeitura/fornecedores/${ano}">${ic("maleta")}<span class="tx">Quem recebe da Prefeitura<small>Empresas e entidades que mais receberam</small></span>›</a>
    <a class="btn-grande prefeitura" href="#/prefeitura/busca/${ano}">${ic("lupa")}<span class="tx">Pesquisar um gasto<small>Asfalto, merenda, combustível, nome da empresa</small></span>›</a>
    ${explicacao}
    <h2>Quanto cada órgão pagou em ${ano}</h2>
    <p class="sub">${A.secretarias.length} unidades, da que mais pagou para a que menos pagou. Toque para ver em quê e com quem.</p>
    ${A.secretarias.map((s, i) => `<a class="linha" href="#/prefeitura/s/${ano}/${i}"><span class="nm">${esc(secNome(s.nome))}<div class="barra-p" style="width:${Math.max(1, Math.round(100 * s.p / max))}%"></div></span><span class="vl">${reais(s.p)} ›</span></a>`).join("")}
    <h2>Pagamentos a pessoas físicas</h2>
    <p>${reais(A.pessoa_fisica.p)} pagos em ${fmt(A.pessoa_fisica.n)} lançamentos a pessoas físicas. A maior parte é folha de pagamento: salários de servidores, aposentadorias, pensões e contratos temporários. <b>Nomes e CPFs não são exibidos neste site.</b></p>
    ${(A.pessoa_fisica.elementos || []).map(e => `<div class="linha"><span class="nm">${esc(e.nome)}</span><span class="vl">${reais(e.p)}</span></div>`).join("")}`;
  if (REC) ligarRelogioImp(REC);
}

async function pgPrefSecretaria(ano, i) {
  const R = await prefResumo();
  const s = R.anos[ano].secretarias[i];
  if (!s) { app.innerHTML = "<p>Não encontrado.</p>"; return; }
  const maxM = Math.max(...s.meses.map(v => Math.max(v, 0)), 1);
  const maxE = Math.max(...s.elementos.map(e => e.p), 1);
  app.innerHTML = `
    <h1>${esc(secNome(s.nome))}</h1>
    <p class="sub">${s.categoria ? esc(s.categoria) + " · " : ""}${ano} · ${fmt(s.n)} lançamentos · ${fonteLink()}</p>
    <div class="totais">
      <div><span>Empenhado</span><b>${reais(s.e)}</b></div>
      <div><span>Liquidado</span><b>${reais(s.l)}</b></div>
      <div><span>Pago</span><b class="p-verde">${reais(s.p)}</b></div>
    </div>
    <h2>Pago por mês</h2>
    <div class="meses">${s.meses.map(v => `<div title="${reais(v, false)}" style="height:${Math.round(100 * Math.max(v, 0) / maxM)}%"></div>`).join("")}</div>
    <div class="meses-r">${NOMES_MES.map(m => `<span>${m}</span>`).join("")}</div>
    <h2>Em que o dinheiro foi gasto</h2>
    ${s.elementos.map(e => `<div class="linha"><span class="nm">${esc(e.nome) || "Não informado"}<div class="barra-p" style="width:${Math.max(1, Math.round(100 * e.p / maxE))}%"></div></span><span class="vl">${reais(e.p)}</span></div>`).join("")}
    <h2>Empresas e entidades que mais receberam</h2>
    ${s.fornecedores.length ? s.fornecedores.map(f => `<a class="linha" href="#/prefeitura/empresa/${ano}/${f.cnpj}"><span class="nm">${esc(f.nome)}<br><small class="sub">CNPJ ${cnpjFmt(f.cnpj)} · ${fmt(f.n)} lançamentos</small></span><span class="vl">${reais(f.p)} ›</span></a>`).join("") : '<p class="sub">Nenhuma empresa ou entidade nesta unidade.</p>'}
    <p class="sub" style="margin-top:14px"><a href="#/prefeitura/busca/${ano}/${encodeURIComponent(s.nome)}">Ver todos os lançamentos desta unidade ›</a></p>`;
}

async function pgPrefFornecedores(ano) {
  const R = await prefResumo();
  ano = ano || anosDisp(R)[0];
  const A = R.anos[ano];
  app.innerHTML = `
    <h1>Quem recebe da Prefeitura</h1>
    <p class="sub">As 200 empresas e entidades (com CNPJ) que mais receberam em ${ano}, de um total de ${fmt(A.n_fornecedores)}. Inclui hospitais, associações, fundações e órgãos públicos. ${fonteLink()}</p>
    ${seletorAnos(R, ano, "#/prefeitura/fornecedores/")}
    <input type="search" id="q" placeholder="Filtrar por nome ou CNPJ" autocomplete="off" style="margin-top:10px">
    <div id="res"></div>
    <p class="sub">Para quem está fora desta lista, use a <a href="#/prefeitura/busca/${ano}">busca de gastos</a>.</p>`;
  const inp = document.getElementById("q");
  const mostra = () => {
    const q = norm(inp.value.trim()), qd = inp.value.replace(/\D/g, "");
    const it = A.fornecedores.filter(f => !q || norm(f.nome).includes(q) || (qd.length >= 4 && f.cnpj.includes(qd)));
    document.getElementById("res").innerHTML = it.map((f, k) => `<a class="linha" href="#/prefeitura/empresa/${ano}/${f.cnpj}"><span class="nm">${esc(f.nome)}<br><small class="sub">CNPJ ${cnpjFmt(f.cnpj)} · ${esc(f.secretarias.slice(0, 2).map(secNome).join(", "))}</small></span><span class="vl">${reais(f.p)} ›</span></a>`).join("") || '<p class="sub">Ninguém encontrado nesta lista.</p>';
  };
  let tm; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(mostra, 200); };
  mostra();
}

async function pgPrefEmpresa(ano, cnpj) {
  const d = await prefEmpenhos(ano);
  const ic = d.credores.findIndex(c => c[0] === cnpj);
  if (ic < 0) { app.innerHTML = "<p>Não encontrado neste ano.</p>"; return; }
  const itens = d.empenhos.filter(x => x[2] === ic).sort((a, b) => (b[0] || "").localeCompare(a[0] || ""));
  const tot = itens.reduce((s, x) => [s[0] + x[4], s[1] + x[5]], [0, 0]);
  const porSec = {};
  itens.forEach(x => porSec[d.secretarias[x[1]]] = (porSec[d.secretarias[x[1]]] || 0) + x[5]);
  app.innerHTML = `
    <h1>${esc(d.credores[ic][1])}</h1>
    <p class="sub">CNPJ ${cnpjFmt(cnpj)} · ${ano} · ${fmt(itens.length)} lançamentos · ${fonteLink()}</p>
    <div class="totais" style="grid-template-columns:1fr 1fr">
      <div><span>Empenhado</span><b>${reais(tot[0])}</b></div>
      <div><span>Pago</span><b class="p-verde">${reais(tot[1])}</b></div>
    </div>
    <h2>Por órgão</h2>
    ${Object.entries(porSec).sort((a, b) => b[1] - a[1]).map(([n, v]) => `<div class="linha"><span class="nm">${esc(n)}</span><span class="vl">${reais(v)}</span></div>`).join("")}
    <h2>Lançamentos</h2>
    <div id="lista"></div>`;
  listaEmpenhos(d, itens, document.getElementById("lista"));
}

async function pgPrefBusca(ano, q0) {
  const R = await prefResumo();
  ano = ano || anosDisp(R)[0];
  const d = await prefEmpenhos(ano);
  app.innerHTML = `
    <h1>Buscar gasto da Prefeitura</h1>
    <p class="sub">Procure por empresa, CNPJ, secretaria ou palavra da descrição (ex.: merenda, asfalto, combustível, show). ${fonteLink()}</p>
    ${seletorAnos(R, ano, "#/prefeitura/busca/")}
    <input type="search" id="q" placeholder="Ex.: asfalto, merenda, nome da empresa" value="${esc(q0 || "")}" autocomplete="off" style="margin-top:10px">
    <div id="res"></div>`;
  const inp = document.getElementById("q");
  const busca = () => {
    const q = norm(inp.value.trim());
    history.replaceState(null, "", `#/prefeitura/busca/${ano}/${encodeURIComponent(inp.value.trim())}`);
    const res = document.getElementById("res");
    if (q.length < 3) { res.innerHTML = '<p class="sub">Digite pelo menos 3 letras.</p>'; return; }
    const termos = q.split(/\s+/);
    const it = d.empenhos.filter(x => termos.every(t => x._busca.includes(t))).sort((a, b) => (b[0] || "").localeCompare(a[0] || ""));
    const tot = it.reduce((s, x) => [s[0] + x[4], s[1] + x[5]], [0, 0]);
    res.innerHTML = `<h2>${fmt(it.length)} lançamentos</h2>${it.length ? `<p class="sub">Somando: empenhado ${reais(tot[0])} · pago ${reais(tot[1])}</p>` : ""}`;
    listaEmpenhos(d, it, res);
  };
  let tm; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(busca, 300); };
  busca();
}


// ---------- Emendas dos vereadores (Monitor de Emendas da Prefeitura) ----------
let EMENDAS = null;
const ETAPA_COR = {"Executada": "#0f6b4b", "Pagamento": "#3d8b5f", "Em execução": "#12407a", "Em análise": "#7a828e", "Inapta": "#b42318", "Não informado": "#c9ced6"};
const ETAPA_DESC = {
  "Executada": "obra, compra ou repasse concluído",
  "Pagamento": "em liquidação ou pagamento",
  "Em execução": "em licitação, contratação ou execução",
  "Em análise": "em análise técnica ou plano de trabalho",
  "Inapta": "considerada inviável pela análise técnica",
  "Não informado": "sem etapa informada",
};
function barraEtapas(et, total) {
  return `<div class="etapas">${Object.keys(ETAPA_COR).filter(k => et[k]).map(k => `<i style="width:${100 * et[k] / total}%;background:${ETAPA_COR[k]}" title="${k}: ${et[k]}"></i>`).join("")}</div>`;
}
function legendaEtapas(et) {
  return `<div class="leg-etapas">${Object.keys(ETAPA_COR).filter(k => et[k]).map(k => `<span><i style="background:${ETAPA_COR[k]}"></i>${k} (${fmt(et[k])}): ${ETAPA_DESC[k]}</span>`).join("")}</div>`;
}
function vereadorDoProponente(p) {
  const n = norm(p);
  return RESUMO.vereadores.find(v => norm(v.nome) === n) || RESUMO.vereadores.find(v => norm(v.nome).includes(n) || n.includes(norm(v.nome)));
}
async function pgEmendas(prop) {
  const R = EMENDAS_R;
  if (!R) { app.innerHTML = "<h1>Emendas dos vereadores</h1><p>Os dados de emendas ainda não foram coletados. Tente mais tarde.</p>"; return; }
  if (prop) return pgEmendasDe(prop);
  const lista = Object.entries(R.proponentes).map(([p, x]) => ({p, ...x, v: vereadorDoProponente(p)}))
    .sort((a, b) => norm(a.v ? a.v.apelido : a.p).localeCompare(norm(b.v ? b.v.apelido : b.p)));
  const T = R.total;
  app.innerHTML = `
    <h1>Emendas dos vereadores</h1>
    <p class="sub">Todo ano, cada vereador indica para onde vai uma parte do orçamento da Prefeitura: uma obra, um serviço ou uma entidade do bairro. São as emendas impositivas: a Prefeitura é obrigada a executar, salvo se a análise técnica considerar inviável. Aqui está o que foi indicado desde ${R.desde} e em que etapa cada emenda está.</p>
    <div class="nums verde"><span><b>${reaisCurto(T.previsto)}</b>indicados em ${fmt(T.n)} emendas</span><span><b>${reaisCurto(T.pago)}</b>já pagos (${Math.round(100 * T.pago / (T.previsto || 1))}%)</span></div>
    <h2>Em que etapa estão</h2>
    ${barraEtapas(R.etapas, T.n)}${legendaEtapas(R.etapas)}
    <h2>Por vereador</h2>
    <p class="sub">Em ordem alfabética. Toque para ver cada emenda.</p>
    ${lista.map(x => `<a class="linha" href="#/prefeitura/emendas/${encodeURIComponent(x.p)}"><span class="nm"><b>${esc(x.v ? x.v.apelido : x.p)}</b>${x.v && x.v.partido ? `, ${esc(x.v.partido)}` : (x.v ? "" : " <small class='sub'>(não está na lista atual de vereadores)</small>")}
      ${barraEtapas(x.etapas, x.n)}<small class="sub">${fmt(x.n)} emendas · ${reaisCurto(x.pago)} pagos de ${reaisCurto(x.previsto)}</small></span><span class="vl">${reaisCurto(x.previsto)} ›</span></a>`).join("")}
    <p class="sub" style="margin-top:12px">Fonte: <a href="${R.fonte_url}" target="_blank" rel="noopener">${esc(R.fonte)}</a>${R.atualizado_fonte ? `, atualizado pela Prefeitura em ${esc(R.atualizado_fonte)}` : ""}. Os valores e etapas são os do painel oficial.</p>`;
}
async function pgEmendasDe(prop) {
  const R = EMENDAS_R, x = R.proponentes[prop];
  if (!x) { app.innerHTML = "<p>Não encontrado.</p>"; return; }
  if (!EMENDAS) { app.innerHTML = '<p class="carregando">Carregando as emendas…</p>'; EMENDAS = await fetch("dados/prefeitura/emendas.json").then(r => r.json()); }
  const v = vereadorDoProponente(prop);
  const itens = EMENDAS.filter(e => e.p === prop).sort((a, b) => b.ano - a.ano || b.prev - a.prev);
  app.innerHTML = `
    <h1>Emendas de ${esc(v ? v.apelido : prop)}</h1>
    <p class="sub">${esc(prop)}${v && v.partido ? ", " + esc(v.partido) : ""}. Desde ${R.desde}.</p>
    <div class="nums verde"><span><b>${reaisCurto(x.previsto)}</b>indicados em ${fmt(x.n)} emendas</span><span><b>${reaisCurto(x.pago)}</b>já pagos (${Math.round(100 * x.pago / (x.previsto || 1))}%)</span></div>
    ${barraEtapas(x.etapas, x.n)}${legendaEtapas(x.etapas)}
    ${v ? `<a class="btn-grande camara" href="#/v/${v.id}">${ic("camara")}<span class="tx">Ver o que ${esc(v.apelido)} propôs na Câmara</span>›</a>` : ""}
    <input type="search" id="q" placeholder="Filtrar por bairro, entidade, objeto ou etapa" autocomplete="off">
    <div id="lista"></div>`;
  const alvo = document.getElementById("lista"), inp = document.getElementById("q");
  const card = e => `<div class="item">
      <div class="topo"><span class="tag" style="background:${ETAPA_COR[e.et] || "#7a828e"}">${esc(e.et)}</span>${e.ano} · Emenda ${esc(e.id)} · ${esc(e.sit)}</div>
      <div class="txt">${esc(e.obj) || "Objeto não informado"}</div>
      <div class="pe">${e.benef ? "Para: " + esc(e.benef) + " · " : ""}${e.local ? esc(e.local) + " · " : ""}indicado ${reais(e.prev, false)} · pago ${reais(e.pago, false)}</div>
      ${/^execut/i.test(e.sit) && !e.pago ? '<div class="pe sub">A planilha oficial marca como executada, mas não registra empenho nem pagamento. A informação está incompleta na fonte.</div>' : ""}
    </div>`;
  const mostra = () => { const q = norm(inp.value.trim()); const it = q ? itens.filter(e => norm(`${e.obj} ${e.benef} ${e.local} ${e.ug} ${e.sit} ${e.et} ${e.funcao}`).includes(q)) : itens; alvo.innerHTML = it.map(card).join("") || '<p class="sub">Nada encontrado.</p>'; };
  let tm; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(mostra, 250); };
  mostra();
}

// ---------- Emendas que pagaram eventos (Diário Oficial x Monitor de Emendas) ----------
let EVENTOS_EM = null;
const ATO_URL = id => `https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=${id}`;
const COR_EV = {musica: "#7b3fb5", gastronomia: "#c0612b", esporte: "#1f7a4d", agro: "#6b7d1f", religioso: "#2f5d9b", carnaval: "#c2307a", diversidade: "#8a4fa0", artes: "#2a7f8f", turismo: "#4a5a70", outros: "#7a828e"};
function nomeProp(p) {
  if (p === "COLETIVA") return {nome: "Emenda coletiva (todos os vereadores)", sub: ""};
  const v = vereadorDoProponente(p);
  return v ? {nome: v.apelido, sub: v.partido || "", ver: v} : {nome: p, sub: "não está na lista atual de vereadores"};
}
async function pgEventosEmendas(prop) {
  if (!EVENTOS_EM) {
    app.innerHTML = '<p class="carregando">Carregando…</p>';
    try { EVENTOS_EM = await fetch("dados/prefeitura/emendas_eventos.json").then(r => r.json()); }
    catch (e) { app.innerHTML = "<h1>Emendas que pagaram eventos</h1><p>Os dados ainda não estão disponíveis. Tente mais tarde.</p>"; return; }
  }
  const D = EVENTOS_EM, C = D.categorias;
  if (prop) prop = decodeURIComponent(prop);
  const filtroCat = prop && prop.startsWith("tipo:") ? prop.slice(5) : "";
  const filtroProp = prop && !filtroCat ? prop : "";
  // por vereador
  const pv = {};
  D.itens.forEach(i => { const x = pv[i.p] = pv[i.p] || {n: 0, v: 0, ne: 0, ve: 0}; x.n++; x.v += i.v; if (!i.misto) { x.ne++; x.ve += i.v; } });
  const lista = Object.entries(pv).map(([p, x]) => ({p, ...x, ...nomeProp(p)})).sort((a, b) => b.v - a.v);
  const comEmenda = new Set(lista.map(x => x.ver && x.ver.id).filter(Boolean));
  const semEmenda = RESUMO.vereadores.filter(v => !v.fora_da_lista && !comEmenda.has(v.id));
  const maxV = Math.max(...lista.map(x => x.v));
  const cats = Object.entries(D.por_categoria).sort((a, b) => b[1].v - a[1].v);
  const card = i => {
    const n = nomeProp(i.p);
    return `<div class="item">
      <div class="topo"><span class="tag" style="background:${COR_EV[i.cat]}">${esc(C[i.cat])}</span>${dataBR(i.d)} · Emenda ${esc(i.ep)} (${i.ano})</div>
      <div class="txt"><b>${esc(i.ev)}</b></div>
      <div class="pe">Para: ${esc(i.benef)} · <b>${reais(i.v, false)}</b> · Emenda de <a href="#/prefeitura/eventos/${encodeURIComponent(i.p)}">${esc(n.nome)}</a>${n.sub ? ", " + esc(n.sub) : ""}</div>
      ${i.misto ? '<div class="pe sub">O ato junta, no mesmo repasse, evento e compra de material ou custeio. O Diário Oficial não diz quanto foi para cada coisa.</div>' : ""}
      <div class="pe">${i.atos.map((a, k) => `<a href="${ATO_URL(a)}" target="_blank" rel="noopener">${k ? "outro ato" : "Ver no Diário Oficial"} ›</a>`).join(" · ")}</div>
    </div>`;
  };
  let itens = D.itens;
  if (filtroCat) itens = itens.filter(i => i.cat === filtroCat);
  if (filtroProp) itens = itens.filter(i => i.p === filtroProp);
  const np = filtroProp ? nomeProp(filtroProp) : null;
  const tot = itens.reduce((s, i) => s + i.v, 0);
  app.innerHTML = `
    <h1>${np ? `Emendas de ${esc(np.nome)} para eventos` : filtroCat ? `Emendas para eventos: ${esc(C[filtroCat])}` : "Emendas que pagaram eventos"}</h1>
    ${!prop ? `<p class="sub">Parte das emendas dos vereadores vai para associações que fazem festas, shows, torneios, festivais e outros eventos. O dinheiro sai da Prefeitura por termo de colaboração e, por ser emenda individual, sem chamamento público (a lei permite: Lei Federal 13.019/2014, arts. 29 e 31). Aqui está cada uma dessas emendas publicada no Diário Oficial em 2025 e 2026, com o link para o ato.</p>` : `<p class="sub"><a href="#/prefeitura/eventos">‹ Ver todas</a>${np && np.sub ? " · " + esc(np.sub) : ""}</p>`}
    <div class="nums verde"><span><b>${reaisCurto(tot)}</b>em ${fmt(itens.length)} emendas para eventos</span>${!prop ? `<span><b>${fmt(D.por_ano["2025"].n)}</b>em 2025 (${reaisCurto(D.por_ano["2025"].v)})</span><span><b>${fmt(D.por_ano["2026"].n)}</b>em 2026, até ${esc(D.apurado_em.slice(0, 5))} (${reaisCurto(D.por_ano["2026"].v)})</span>` : ""}</div>
    ${np && np.ver ? `<a class="btn-grande prefeitura" href="#/prefeitura/emendas/${encodeURIComponent(filtroProp)}">${ic("dinheiro")}<span class="tx">Ver todas as emendas de ${esc(np.nome)}<small>Fonte: Monitor de Emendas da Prefeitura</small></span>›</a>` : ""}
    ${!prop ? `
    <h2>Que tipo de evento</h2>
    ${cats.map(([k, x]) => `<a class="linha" href="#/prefeitura/eventos/tipo:${k}"><span class="nm"><b><i class="ponto" style="background:${COR_EV[k]}"></i> ${esc(C[k])}</b> <small class="sub">· ${fmt(x.n)} emendas</small></span><span class="vl">${reaisCurto(x.v)} ›</span></a>`).join("")}
    <h2>Por vereador</h2>
    <p class="sub">Do maior para o menor valor. A barra escura é o que foi só para evento; a clara é de repasses que juntam evento e compra de material ou custeio.</p>
    ${lista.map(x => `<a class="linha" href="#/prefeitura/eventos/${encodeURIComponent(x.p)}"><span class="nm"><b>${esc(x.nome)}</b>${x.sub ? `, <small class="sub">${esc(x.sub)}</small>` : ""}
      <span class="barra-ev"><i style="width:${(100 * x.ve / maxV).toFixed(1)}%"></i><i class="cl" style="width:${(100 * (x.v - x.ve) / maxV).toFixed(1)}%"></i></span><small class="sub">${fmt(x.n)} ${x.n > 1 ? "emendas" : "emenda"}${x.n !== x.ne ? ` (${fmt(x.n - x.ne)} com material ou custeio junto)` : ""}</small></span><span class="vl">${reaisCurto(x.v)} ›</span></a>`).join("")}
    ${semEmenda.length ? `<p class="sub">Sem emenda para evento encontrada nos atos de 2025 e 2026: ${semEmenda.map(v => `<a href="#/v/${v.id}">${esc(v.apelido)}</a>`).join(", ")}.</p>` : ""}
    <h2>Todas as emendas</h2>` : ""}
    <input type="search" id="q" placeholder="Filtrar por evento, entidade ou vereador" autocomplete="off">
    <div id="lista"></div>
    <div class="aviso"><b>Como foi feito.</b> Lemos os ${fmt(D.atos_lidos)} atos do Diário Oficial publicados de janeiro de 2025 até ${esc(D.apurado_em)} que citam emenda parlamentar. Entram os repasses cujo ato (ou o objeto da emenda no Monitor de Emendas) fala em evento, festa, festival, show, torneio, campeonato, copa, corrida, carnaval, folia, mostra ou parecidos. O autor de cada emenda vem do Monitor de Emendas da Prefeitura, conferido pelo número da emenda, pelo ano e pelo CNPJ ou valor da entidade. O valor é o do repasse publicado no ato. A data é a da publicação no Diário, não a do evento. A mesma regra vale para todos os vereadores. Ficam fora os repasses que não citam evento, as emendas federais e estaduais e o que ainda não foi publicado. Dar dinheiro para evento por emenda é permitido; esta página mostra para onde foi, sem juízo de valor. Achou um erro? Abra o ato pelo link e <a href="mailto:radarjflandia@gmail.com?subject=Erro%20no%20Radar">avise aqui</a>.</div>
    <p class="sub fonte-linha">Fontes: <a href="${D.fonte_url}" target="_blank" rel="noopener">Diário Oficial do Município (Atos do Governo)</a> e <a href="#/prefeitura/emendas">Monitor de Emendas da Prefeitura</a>. Apuração de ${esc(D.apurado_em)}.</p>`;
  const alvo = document.getElementById("lista"), inp = document.getElementById("q");
  const mostra = () => {
    const q = norm(inp.value.trim());
    const it = q ? itens.filter(i => norm(`${i.ev} ${i.benef} ${i.p} ${nomeProp(i.p).nome} ${C[i.cat]} ${i.ep}`).includes(q)) : itens;
    alvo.innerHTML = it.map(card).join("") || '<p class="sub">Nada encontrado.</p>';
  };
  let tm; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(mostra, 250); };
  mostra();
}


// ---------- Índice de captação: associações que recebem emendas para várias áreas ----------
let CAPTACAO = null;
async function pgCaptacao() {
  if (!CAPTACAO) {
    app.innerHTML = '<p class="carregando">Carregando…</p>';
    try { CAPTACAO = await fetch("dados/prefeitura/captacao.json").then(r => r.json()); }
    catch (e) { app.innerHTML = "<h1>Quem capta emendas para várias áreas</h1><p>Os dados ainda não estão disponíveis.</p>"; return; }
  }
  const D = CAPTACAO, U = u => D.ugs[u] || u;
  const nome = p => { const v = vereadorDoProponente(p); return v ? `${esc(v.apelido)}${v.partido ? ", " + esc(v.partido) : ""}` : esc(p); };
  const atos = a => a.length ? a.map((id, k) => `<a href="${ATO_URL(id)}" target="_blank" rel="noopener">${k ? "ato" : "Ver no Diário Oficial"} ›</a>`).join(" · ") : '<span class="sub">ato ainda não localizado no Diário</span>';
  const tres = D.ent.filter(e => Object.keys(e.ug).length >= 3), duas = D.ent.filter(e => Object.keys(e.ug).length === 2);
  const linhaEnt = e => `<div class="item"><div class="topo">CNPJ ${esc(e.cnpj)} · ${fmt(e.n)} emendas de ${fmt(e.np)} ${e.np > 1 ? "vereadores" : "vereador"}</div>
      <div class="txt"><b>${esc(e.nome)}</b> · ${reais(e.v, false)}</div>
      <div class="pe">${Object.entries(e.ug).sort((a, b) => b[1] - a[1]).map(([u, v]) => `${esc(U(u))}: ${reaisCurto(v)}`).join(" · ")}</div></div>`;
  const totAnimal = D.animal.reduce((s, x) => s + x[1], 0), foraAnimal = D.animal.filter(x => x[2]).reduce((s, x) => s + x[1], 0);
  const totCesp = D.cesp.reduce((s, x) => s + x.v, 0), totAv = D.avance.reduce((s, x) => s + x.v, 0);
  const linhaEm = x => `<div class="item"><div class="topo">${x.ano} · Emenda ${esc(x.ep)}</div><div class="txt"><b>${reais(x.v, false)}</b> · emenda de ${nome(x.ver)}</div><div class="pe">${atos(x.atos)}</div></div>`;
  app.innerHTML = `
    <h1>Quem capta emendas para várias áreas</h1>
    <p class="sub">Cada vereador escolhe a associação que recebe a sua emenda, e o repasse sai sem chamamento público. A lei exige que a associação tenha experiência e capacidade técnica no que vai fazer. Este índice mostra as associações que recebem emendas para áreas muito diferentes entre si, ou para uma área sem relação com o que declaram fazer. Isso não é ilegal por si só: é onde vale olhar primeiro.</p>
    <div class="nums verde"><span><b>${fmt(D.assoc)}</b>associações receberam emendas em ${esc(D.periodo)}</span><span><b>${reaisCurto(D.valor)}</b>em ${fmt(D.emendas)} emendas</span><span><b>${fmt(D.dist["1"])}</b>recebem por uma só secretaria</span></div>
    <h2>A maioria recebe numa área só</h2>
    <p>De ${fmt(D.assoc)} associações, ${fmt(D.dist["1"])} recebem por uma única secretaria e ${fmt(D.dist["2"])} por duas. <b>Só ${fmt(tres.length)} recebem por três ou mais.</b> O padrão de associação que capta para várias áreas existe, mas está concentrado em poucas entidades. As 10 associações que mais recebem ficam com ${String(D.top10_pct).replace(".", ",")}% do dinheiro, quase todas hospitais e entidades de saúde, cada uma na sua área.</p>
    <h2>Três ou mais secretarias</h2>
    ${tres.map(linhaEnt).join("")}
    <h2>O dinheiro da proteção animal</h2>
    <p>Em ${esc(D.periodo)}, as emendas para a Secretaria do Bem-Estar Animal somaram ${reaisCurto(totAnimal)}. As duas associações que mais receberam <b>não são entidades de proteção animal</b>: uma é de esporte e a outra é de saúde. Juntas ficaram com ${reaisCurto(foraAnimal)}, ${Math.round(100 * foraAnimal / totAnimal)}% do total. Nos dois casos, o texto da emenda diz que a associação fará "parcerias e pagamentos" com clínicas veterinárias e pet shops, ou seja, repassa o dinheiro para quem atende os animais.</p>
    ${D.animal.map(([n, v, f]) => `<a class="linha" style="pointer-events:none"><span class="nm"><b>${esc(n)}</b>${f ? ' <small class="sub">· não é entidade de proteção animal</small>' : ""}</span><span class="vl">${reaisCurto(v)}</span></a>`).join("")}
    <h3>Centro de Saúde Popular: ${reaisCurto(totCesp)} para bem-estar animal desde 2022</h3>
    <p class="sub">CNPJ 10.539.869/0001-62. Atende pelo SUS em fisioterapia, fonoaudiologia, psicologia e nutrição (convênio com a Secretaria de Saúde). Recebe emendas de bem-estar animal todos os anos desde 2022.</p>
    ${D.cesp.map(linhaEm).join("")}
    <h3>Instituto Avance: ${reaisCurto(totAv)} para bem-estar animal em 2026</h3>
    <p class="sub">CNPJ 17.623.536/0001-66. Associação esportiva (núcleos de futebol para crianças e adolescentes). Em 2026 passou a receber emendas de bem-estar animal com o mesmo texto usado antes para o Centro de Saúde Popular. Do termo de R$ 700 mil, R$ 600 mil já foram pagos.</p>
    ${D.avance.map(linhaEm).join("")}
    <h2>Duas secretarias</h2>
    <p class="sub">Muitas são combinações naturais (cultura e esporte, assistência e direitos humanos). Estão aqui para comparação.</p>
    ${duas.map(linhaEnt).join("")}
    <div class="aviso"><b>Como foi feito.</b> Usamos o Monitor de Emendas da Prefeitura, só emendas individuais de vereadores de ${esc(D.periodo)} (mandato atual), sem as emendas que foram substituídas. Prefeitura, secretarias, AMAC, escolas e unidades de saúde ficam fora, porque são órgãos públicos. Cada secretaria que administra a emenda conta como uma área (SEAPA e SDA contam como a mesma, porque a secretaria mudou de nome). O valor é o indicado no Monitor, não o pago. Parte das linhas do Monitor vem sem CNPJ; nesses casos ligamos pelo nome da entidade, e pode haver pequenas diferenças. Os casos de proteção animal foram conferidos nos atos do Diário Oficial (links acima); um valor (EP11057) aparece como R$ 100 mil no Diário e R$ 80 mil no Monitor, e usamos o do Diário. A mesma regra vale para todas as associações e todos os vereadores. Achou um erro? <a href="mailto:radarjflandia@gmail.com?subject=Erro%20no%20Radar">Avise aqui</a>.</div>
    <p class="sub fonte-linha">Fontes: <a href="${D.fonte_url}" target="_blank" rel="noopener">Monitor de Emendas da Prefeitura</a> e <a href="https://www.pjf.mg.gov.br/e_atos/e_atos.php" target="_blank" rel="noopener">Diário Oficial do Município</a>. Apuração de ${esc(D.apurado_em)}. Veja também <a href="#/prefeitura/emendas">todas as emendas</a> e <a href="#/prefeitura/eventos">as emendas que pagaram eventos</a>.</p>`;
}


// ---------- Educação em números ----------
let EDUCACAO = null;
async function pgEducacao() {
  if (!EDUCACAO) {
    app.innerHTML = '<p class="carregando">Carregando…</p>';
    try { EDUCACAO = await fetch("dados/prefeitura/educacao.json").then(r => r.json()); }
    catch (e) { app.innerHTML = "<h1>Educação em números</h1><p>Os dados ainda não estão disponíveis.</p>"; return; }
  }
  const D = EDUCACAO, v = x => String(x).replace(".", ","), pc = x => x.toLocaleString("pt-BR", {maximumFractionDigits: 2}) + "%";
  const [i24, i25] = D.ica.serie;
  const maxR = D.ica.ranking_2024[0][1];
  app.innerHTML = `
    <h1>Educação em números</h1>
    <p class="sub">Como está a aprendizagem nas escolas de Juiz de Fora, pelos indicadores oficiais do Inep. Mostramos o que melhorou e o que continua atrás, com a fonte de cada número.</p>
    <div class="nums"><span><b>${pc(i25.jf)}</b>das crianças alfabetizadas no 2º ano em ${i25.ano} (Minas: ${pc(i25.mg)})</span><span><b>${D.ideb.publica[0][3]}º</b>lugar entre ${D.ideb.publica[0][4]} cidades de Minas no Ideb dos anos iniciais</span><span><b>2027</b>primeiro ano em que a cidade vai receber o VAAR do Fundeb</span></div>

    <h2>Alfabetização na idade certa</h2>
    <p>O Indicador Criança Alfabetizada mede quantas crianças terminam o 2º ano do ensino fundamental sabendo ler e escrever. Em ${i24.ano}, a rede municipal de Juiz de Fora teve <b>${pc(i24.jf)}</b>, pouco acima da meta pactuada para a cidade (${pc(i24.meta)}) e abaixo das médias de Minas (${pc(i24.mg)}) e do Brasil (${pc(i24.br)}). Em ${i25.ano} a cidade subiu para <b>${pc(i25.jf)}</b>, ainda abaixo da meta nacional de ${pc(i25.meta_nacional)} e da média de Minas (${pc(i25.mg)}). Belo Horizonte teve ${pc(i25.bh)}.</p>
    <h3>As 10 maiores cidades de Minas em ${i24.ano}</h3>
    <p class="sub">Crianças alfabetizadas no 2º ano, rede municipal. Juiz de Fora ficou em último. O ranking de ${i25.ano} entre essas cidades ainda não foi publicado de forma completa.</p>
    ${D.ica.ranking_2024.map(([n, x], i) => `<div class="barra-l ${n === "Juiz de Fora" ? "jf" : ""}"><span class="bl-t">${i + 1}º ${esc(n)}</span><span class="bl-b"><i style="width:${Math.round(100 * x / maxR)}%"></i></span><span class="bl-v">${pc(x)}</span></div>`).join("")}

    <h2>Ideb 2025</h2>
    <p>O Ideb junta aprovação e nota nas provas do Saeb. A rede municipal melhorou nas duas etapas do ensino fundamental, mas segue abaixo das metas projetadas pelo Inep.</p>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Rede municipal</th><th>2023</th><th>2025</th><th>Meta projetada</th></tr></thead><tbody>
    ${D.ideb.municipal.map(([e, a, b, m]) => `<tr><td>${esc(e)}</td><td>${v(a)}</td><td><b>${v(b)}</b></td><td>${v(m)}</td></tr>`).join("")}</tbody></table></div>
    <p class="sub">Somando as escolas públicas da cidade (municipais, estaduais e federais), Juiz de Fora fica em ${D.ideb.publica.map(([e, a, b, pos, tot]) => `<b>${pos}º de ${tot}</b> nos ${esc(e.toLowerCase())}`).join(", ").replace("nos ensino médio", "no ensino médio")} entre as cidades mineiras.</p>

    <h2>O que está melhor</h2>
    <p>A distorção idade-série (alunos com dois anos ou mais de atraso) é <b>menor que a média das grandes cidades</b> nos anos iniciais. Dado de 2024.</p>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Atraso escolar</th><th>Juiz de Fora</th><th>Capitais e cidades com mais de 500 mil hab.</th><th>Brasil</th></tr></thead><tbody>
    ${D.distorcao.map(([e, j, g, b]) => `<tr><td>${esc(e)}</td><td><b>${pc(j)}</b></td><td>${pc(g)}</td><td>${pc(b)}</td></tr>`).join("")}</tbody></table></div>

    <h2>O VAAR do Fundeb</h2>
    <p>O VAAR é um complemento da União ao Fundeb, pago desde 2023 às redes que cumprem cinco condicionalidades (gestão escolar, participação nas avaliações, redução das desigualdades, regime de colaboração com o Estado e currículo alinhado à BNCC) e mostram evolução nos indicadores. Em 2022 a Prefeitura informou que já tinha enviado ao MEC os dados para receber em 2023. A cidade só cumpriu as cinco condicionalidades em 2026, e vai receber a partir de 2027.</p>
    <div class="vaar-anos">${D.vaar.map(([a, ok]) => `<span class="${ok ? "ok" : "nao"}"><b>${a}</b>${ok ? "vai receber" : "não recebeu"}</span>`).join("")}</div>
    <p class="sub">Para comparar: em 2026, ${fmt(D.vaar_mg_2026.municipios)} cidades mineiras dividiram ${reaisCurto(D.vaar_mg_2026.valor)} do VAAR.</p>
    <div class="aviso"><b>O que ainda não foi informado:</b> quanto Juiz de Fora vai receber do VAAR em 2027 e onde esse dinheiro será aplicado. A nota da Prefeitura não traz valores. Quando o FNDE publicar a estimativa, atualizamos aqui.</div>

    <div class="aviso"><b>Como foi feito.</b> Usamos só indicadores oficiais do Inep e do FNDE, nos números divulgados por eles e reproduzidos pela imprensa e pela Câmara. O Indicador Criança Alfabetizada vem das avaliações estaduais (no caso de Minas, o Simave). Achou um erro? <a href="mailto:radarjflandia@gmail.com?subject=Erro%20no%20Radar">Avise aqui</a>.</div>
    <p class="sub fonte-linha">Fontes: ${D.fontes.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join(" · ")}. Apuração de ${esc(D.apurado_em)}.</p>`;
}

// ---------- Benefícios sociais ----------
let BENEFICIOS = null;
async function pgBeneficios() {
  if (!BENEFICIOS) {
    app.innerHTML = '<p class="carregando">Carregando…</p>';
    try { BENEFICIOS = await fetch("dados/prefeitura/beneficios.json").then(r => r.json()); }
    catch (e) { app.innerHTML = "<h1>Benefícios sociais</h1><p>Os dados ainda não estão disponíveis.</p>"; return; }
  }
  const D = BENEFICIOS, B = D.bolsa_familia, P = D.bpc;
  const reaisC = x => "R$ " + x.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const maxR = D.ranking_mg[0][1];
  app.innerHTML = `
    <h1>Benefícios sociais em Juiz de Fora</h1>
    <p class="sub">Quantas famílias e pessoas da cidade receberam o Bolsa Família e o BPC em ${esc(D.competencia)}, e quanto dinheiro isso trouxe para Juiz de Fora. Números contados nos arquivos oficiais de pagamento do Governo Federal.</p>
    <div class="nums"><span><b>${fmt(B.familias)}</b>famílias receberam o Bolsa Família</span><span><b>${fmt(P.beneficios)}</b>pessoas receberam o BPC</span><span><b>${reaisCurto(B.valor + P.valor)}</b>pagos na cidade no mês, somando os dois</span></div>

    <h2>Bolsa Família</h2>
    <p>Em ${esc(D.competencia)}, <b>${fmt(B.familias)} famílias</b> de Juiz de Fora receberam o Bolsa Família. O programa pagou <b>${reaisC(B.valor)}</b> no mês, uma média de <b>${reaisC(B.medio)}</b> por família. O valor varia com o tamanho da família e a idade dos filhos: o menor pagamento na cidade foi de ${reaisC(B.minimo)} e o maior, de ${reaisC(B.maximo)}.</p>
    <h3>As cidades de Minas com mais famílias no Bolsa Família</h3>
    <p class="sub">Juiz de Fora é a 7ª do estado. Belo Horizonte, Contagem, Ribeirão das Neves e Betim ficam na região metropolitana da capital.</p>
    ${D.ranking_mg.map(([n, x], i) => `<div class="barra-l ${n === "Juiz de Fora" ? "jf" : ""}"><span class="bl-t">${i + 1}º ${esc(n)}</span><span class="bl-b"><i style="width:${Math.round(100 * x / maxR)}%"></i></span><span class="bl-v">${fmt(x)}</span></div>`).join("")}

    <h2>BPC (Benefício de Prestação Continuada)</h2>
    <p>O BPC paga um salário mínimo por mês a idosos com 65 anos ou mais e a pessoas com deficiência de família de baixa renda. Não é aposentadoria e não exige contribuição ao INSS. Em ${esc(D.competencia)}, <b>${fmt(P.beneficios)} benefícios</b> foram pagos em Juiz de Fora, somando <b>${reaisC(P.valor)}</b>.</p>
    <p>Desses, <b>${fmt(P.menores_16)}</b> são de crianças e adolescentes com menos de 16 anos, que recebem por meio de um responsável. Outros <b>${fmt(P.judiciais)}</b> foram concedidos por decisão judicial.</p>
    <p class="sub">O BPC atende menos gente que o Bolsa Família, mas paga mais dinheiro na cidade, porque cada benefício vale um salário mínimo.</p>

    <div class="aviso"><b>O que ainda não está aqui:</b> o número de famílias no Cadastro Único e o Auxílio Gás. Esses dados vêm dos sistemas do Ministério do Desenvolvimento Social, que estavam fora do ar para manutenção quando fizemos a apuração. Quando voltarem, conferimos e atualizamos.</div>
    <div class="aviso"><b>Como foi feito.</b> Baixamos os arquivos completos de pagamento de ${esc(D.competencia)} do Portal da Transparência e contamos só as linhas de Juiz de Fora (código 4733). No Bolsa Família, cada linha é uma família, pelo NIS do responsável; não houve NIS repetido. No BPC, cada linha é um benefício, pelo número do benefício. Contamos duas vezes, pelo nome e pelo código do município, e os totais bateram. Nenhum nome ou dado pessoal é mostrado aqui. Achou um erro? <a href="mailto:radarjflandia@gmail.com?subject=Erro%20no%20Radar">Avise aqui</a>.</div>
    <p class="sub fonte-linha">Fontes: ${D.fontes.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join(" · ")}. Apuração de ${esc(D.apurado_em)}.</p>`;
}

// ---------- Diário Oficial pesquisável ----------
const DIARIO = {resumo: null, anos: {}};
const ATALHOS = [
  ["Dispensas de licitação", {tipo: "Contratação Direta"}],
  ["Nomeações", {tipo: "Ato de Nomeação"}],
  ["Exonerações", {tipo: "Ato de Exoneração"}],
  ["Contratos", {tipo: "Extrato de Contrato"}],
  ["Decretos", {tipo: "Decreto"}],
  ["Leis", {tipo: "Lei"}],
];
async function pgDiario(ano0, q0) {
  if (!DIARIO.resumo) DIARIO.resumo = await fetch("dados/prefeitura/atos_resumo.json").then(r => r.ok ? r.json() : null).catch(() => null);
  const R = DIARIO.resumo;
  if (!R) { app.innerHTML = "<h1>Diário Oficial</h1><p>Os atos ainda estão sendo coletados. Volte mais tarde.</p>"; return; }
  const ano = ano0 && R.anos.includes(ano0) ? ano0 : R.anos[R.anos.length - 1];
  if (!DIARIO.anos[ano]) { app.innerHTML = '<p class="carregando">Carregando os atos do ano…</p>'; DIARIO.anos[ano] = await fetch(`dados/prefeitura/atos_${ano}.json`).then(r => r.json()); DIARIO.anos[ano].atos.forEach(a => a._b = norm(a[4] + " " + DIARIO.anos[ano].orgaos[a[3]])); }
  const D = DIARIO.anos[ano];
  const grupos = Object.keys(R.grupos);
  const orgaos = R.orgaos.map(o => o[0]);
  app.innerHTML = `
    <h1>Diário Oficial da Prefeitura</h1>
    <p class="sub">Tudo o que a Prefeitura publicou no Diário Oficial desde janeiro de 2025: ${fmt(R.total)} atos, até ${dataBR(R.ate)}. Pesquise por empresa, bairro, obra, nome de cargo ou número de processo.</p>
    ${seletorAnosLista(R.anos, ano)}
    <input type="search" id="q" placeholder="Ex.: dispensa, asfalto, nome da empresa, Saúde" value="${esc(q0 || "")}" autocomplete="off">
    <div class="chips" id="atalhos">${ATALHOS.map(([t], i) => `<a href="#" data-i="${i}">${t}</a>`).join("")}</div>
    <div class="filtros-linha">
      <label>Tipo<select id="fg"><option value="">Todos os tipos</option>${grupos.map(g => `<option>${esc(g)}</option>`).join("")}</select></label>
      <label>Órgão<select id="fo"><option value="">Todos os órgãos</option>${orgaos.map(o => `<option>${esc(o)}</option>`).join("")}</select></label>
      <label>Mês<select id="fm"><option value="">Ano inteiro</option>${NOME_MES_LONGO.map((m, i) => `<option value="${String(i + 1).padStart(2, "0")}">${m}</option>`).join("")}</select></label>
    </div>
    <div id="res"></div>
    <p class="sub">Fonte: <a href="${R.fonte_url}" target="_blank" rel="noopener">${esc(R.fonte)}</a>. O órgão é identificado pelo texto do ato e pode faltar em alguns. Atos sobre situações pessoais de servidores e contribuintes (aposentadoria, pensão, processos disciplinares, decisões fiscais) aparecem sem o texto; o link leva ao ato oficial.</p>`;
  const $ = id => document.getElementById(id);
  let tipoFixo = "";
  const semTexto = new Set(R.tipos_sem_texto);
  const card = a => {
    const tipo = D.tipos[a[2]], org = D.orgaos[a[3]];
    return `<div class="item"><div class="topo"><span class="tag g-leis">${esc(tipo)}</span>${dataBR(a[1])}${org ? " · " + esc(org) : ""}</div>
      <div class="txt">${a[4] ? esc(a[4]) : '<span class="sub">Texto não exibido neste site (situação pessoal).</span>'}</div>
      <div class="pe"><a href="${R.link_ato}${a[0]}" target="_blank" rel="noopener">Ver o ato oficial</a></div></div>`;
  };
  const busca = () => {
    const q = norm($("q").value.trim()), g = $("fg").value, o = $("fo").value, m = $("fm").value;
    history.replaceState(null, "", `#/prefeitura/diario/${ano}/${encodeURIComponent($("q").value.trim())}`);
    const termos = q ? q.split(/\s+/) : [];
    const it = D.atos.filter(a => (!tipoFixo || D.tipos[a[2]] === tipoFixo) && (!g || R.tipo_grupo[D.tipos[a[2]]] === g) && (!o || D.orgaos[a[3]] === o)
      && (!m || a[1].slice(5, 7) === m) && termos.every(t => a._b.includes(t)));
    const res = $("res");
    res.innerHTML = `<h2>${fmt(it.length)} atos${tipoFixo ? ": " + esc(tipoFixo) : ""}</h2>${tipoFixo ? '<p><a href="#" id="limpa">Mostrar todos os tipos</a></p>' : ""}`;
    if ($("limpa")) $("limpa").onclick = e => { e.preventDefault(); tipoFixo = ""; busca(); };
    let n = 0; const box = document.createElement("div"), btn = document.createElement("button"); btn.className = "mais";
    const mais = () => { box.insertAdjacentHTML("beforeend", it.slice(n, n + 40).map(card).join("")); n += 40; btn.style.display = n < it.length ? "block" : "none"; btn.textContent = `Mostrar mais (${fmt(it.length - n)} restantes)`; };
    btn.onclick = mais; res.append(box, btn); mais();
  };
  $("atalhos").querySelectorAll("a").forEach(a => a.onclick = e => { e.preventDefault(); tipoFixo = ATALHOS[+a.dataset.i][1].tipo; $("fg").value = ""; busca(); });
  let tm; $("q").oninput = () => { clearTimeout(tm); tm = setTimeout(busca, 300); };
  ["fg", "fo", "fm"].forEach(id => $(id).onchange = busca);
  busca();
}
function seletorAnosLista(anos, ano) {
  return `<div class="anos">${[...anos].reverse().map(a => `<button class="${a == ano ? "on" : ""}" onclick="location.hash='#/prefeitura/diario/${a}'">${a}</button>`).join("")}</div>`;
}

async function rotaPrefeitura(p) {
  const [sub, a, b] = p;
  if (sub === "ano") return pgPrefInicio(a);
  if (sub === "impostometro") return pgImpostometro();
  if (sub === "placar") return pgPlacarFiscal(a);
  if (sub === "alertas") return pgAlertas(a);
  if (sub === "comissionados") return pgComissionados(a);
  if (sub === "lupa") return pgLupa(a, b);
  if (sub === "supersalarios") return pgSupersalarios();
  if (sub === "iptu") return a === "areas" ? pgIptuAreas(b) : pgIptu();
  if (sub === "emendas") return pgEmendas(a);
  if (sub === "eventos") return pgEventosEmendas(a);
  if (sub === "captacao") return pgCaptacao();
  if (sub === "educacao") return pgEducacao();
  if (sub === "escolas") return pgEscolas(a);
  if (sub === "beneficios") return pgBeneficios();
  if (sub === "diario") return pgDiario(a, b);
  if (sub === "s") return pgPrefSecretaria(a, +b);
  if (sub === "fornecedores") return pgPrefFornecedores(a);
  if (sub === "empresa") return pgPrefEmpresa(a, b);
  if (sub === "busca") return pgPrefBusca(a, b);
  if (sub === "chuvas") return pgChuvas();
  if (sub === "emprestimos") return pgEmprestimos();
  if (sub === "hospitais") return pgHospitais(a);
  if (sub === "creditos") return pgCreditos(a);
  if (sub === "aditivos") return pgAditivos(a);
  if (sub === "curiosas") return pgCuriosas();
  if (sub === "alugueis") return pgAlugueisPJF();
  if (sub === "combustivel") return pgCombustivelPJF(a);
  if (sub === "viagens") return pgViagensPJF(a);
  if (sub === "previdencia") return pgPrevidencia();
  if (sub === "obras") return pgObrasPrevistas();
  if (sub === "pac") return pgPac();
  if (sub === "polemicos") return pgPolemicos();
  if (sub === "servidores-posse") return pgServPosse();
  if (sub === "tablets") return pgTablets();
  if (sub === "saude") return pgSaude();
  if (sub === "empregos") return pgEmpregos(a);
  if (sub === "onibus") return pgOnibus();
  if (sub === "subsidio") return pgSubsidioPrevisto();
  if (sub === "passagem6") return pgPassagem6();
  if (sub === "sabin") return pgSabinFederal();
  if (sub === "merenda") return pgMerenda();
  if (sub === "loa2027") return pgLoa2027();
  if (sub === "caos-saude") return pgCaosSaude();
  if (sub === "gentil-forn") return pgGentilForn();
  return pgPrefInicio();
}

async function sobrePrefeitura() {
  let R = null;
  try { R = await prefResumo(); } catch (e) { return; }
  app.insertAdjacentHTML("beforeend", `
    <div class="placa prefeitura" style="margin-top:28px">${ic("dinheiro")}<span class="tx"><span class="tt">Prefeitura</span></span></div>
    <p>Os gastos da Prefeitura vêm dos <a href="${FONTE_PREF}" target="_blank" rel="noopener">arquivos oficiais de despesas</a> publicados no Portal da Transparência de Juiz de Fora, que a própria Prefeitura atualiza toda semana${R.fonte_atualizada_em ? ` (última atualização: ${esc(R.fonte_atualizada_em)})` : ""}. Cada linha é um empenho, com o órgão, o credor, os valores e a descrição.</p>
    <ul>
      <li>Os valores são somados exatamente como estão no arquivo, incluindo anulações e correções (que aparecem como valores negativos).</li>
      <li>Pagamentos a pessoas físicas aparecem somados, sem nome, CPF nem descrição.</li>
      <li>Nomes de órgãos e empresas aparecem como estão no arquivo oficial, só com letras maiúsculas e minúsculas e acentos ajustados para facilitar a leitura.</li>
      <li>O site não julga se um gasto é bom ou ruim: mostra o dado oficial para cada pessoa tirar suas conclusões.</li>
    </ul>`);
}


// ---------- Placar fiscal: Lei de Responsabilidade Fiscal, mínimos e comparação com outras cidades ----------
let INDICES = null;
const pct = x => (x ?? 0).toLocaleString("pt-BR", {maximumFractionDigits: 1}) + "%";
const MEDIDAS = [
  ["Saúde", "Saúde", "f"], ["Educação", "Educação", "f"], ["Assistência Social", "Assistência social", "f"],
  ["Urbanismo", "Urbanismo (ruas, praças, obras)", "f"], ["Transporte", "Transporte", "f"], ["Segurança Pública", "Segurança pública", "f"],
  ["Saneamento", "Saneamento", "f"], ["Cultura", "Cultura", "f"], ["Desporto e Lazer", "Esporte e lazer", "f"],
  ["Legislativa", "Câmara Municipal", "f"], ["Administração", "Administração (máquina pública)", "f"],
  ["iptu", "IPTU arrecadado", "r"], ["iss", "ISS arrecadado", "r"], ["impostos", "Impostos e taxas municipais", "r"], ["rcl", "Receita corrente líquida", "r"],
];
async function pgPlacarFiscal(medida0) {
  if (!INDICES) INDICES = await fetch("dados/prefeitura/indices.json").then(r => r.ok ? r.json() : null).catch(() => null);
  const I = INDICES;
  if (!I) { app.innerHTML = "<h1>Placar fiscal</h1><p>Os dados ainda estão sendo coletados. Volte mais tarde.</p>"; return; }
  const P = I.pessoal, M = I.minimos;
  const medida = MEDIDAS.find(m => m[0] === medida0) || MEDIDAS[0];
  let estado = "", cor = "verde";
  if (P) {
    if (P.pct >= P.limite) { estado = "Acima do limite da lei"; cor = "vermelho"; }
    else if (P.pct >= P.prudencial) { estado = "Acima do limite prudencial"; cor = "vermelho"; }
    else if (P.pct >= P.alerta) { estado = "Em alerta"; cor = "amarelo"; }
    else estado = "Dentro do limite";
  }
  const escala = 60;
  const minimo = (t, x, nota) => x && x.aplicado != null ? `
    <div class="min-linha"><div class="ml-t"><b>${t}</b><small>${nota}</small></div>
      <div class="ml-b"><i class="${x.aplicado >= x.minimo ? "ok" : "falta"}" style="width:${Math.min(100, x.aplicado)}%"></i><em style="left:${x.minimo}%" title="mínimo"></em></div>
      <div class="ml-v"><b>${pct(x.aplicado)}</b><small>mínimo ${pct(x.minimo)}</small></div></div>` : "";
  const cid = (I.cidades || []).map(c => {
    const v = medida[2] === "f" ? (c.funcoes || {})[medida[0]] : c[medida[0]];
    return {...c, pc: v != null && c.pop ? v / c.pop : null};
  }).filter(c => c.pc != null).sort((a, b) => b.pc - a.pc);
  const maxpc = Math.max(...cid.map(c => c.pc), 1);
  const posJF = cid.findIndex(c => c.cod === 3136702) + 1;
  app.innerHTML = `
    <h1>Placar fiscal da Prefeitura</h1>
    <p class="sub">As contas que a própria Prefeitura entrega ao Tesouro Nacional, comparadas com o que a lei exige e com outras cidades grandes de Minas.</p>
    ${P ? `<h2>Gasto com pessoal</h2>
      <p class="sub">A Lei de Responsabilidade Fiscal limita o gasto com servidores da Prefeitura a 54% da receita corrente líquida. Situação em ${P.quadrimestre}º quadrimestre de ${P.ano}:</p>
      <div class="lrf ${cor}"><div class="lrf-n"><b>${pct(P.pct)}</b><span>${estado}</span></div>
        <div class="lrf-b"><i style="width:${100 * P.pct / escala}%"></i>
          <em style="left:${100 * P.alerta / escala}%"></em><em style="left:${100 * P.prudencial / escala}%"></em><em class="lim" style="left:${100 * P.limite / escala}%"></em></div>
        <p class="lrf-leg">Traços: alerta ${pct(P.alerta)}, prudencial ${pct(P.prudencial)} e <b>limite da lei ${pct(P.limite)}</b>.</p>
        <p class="sub">${reais(P.despesa)} com pessoal nos últimos 12 meses, de uma receita corrente líquida de ${reais(P.rcl)}.</p></div>` : ""}
    ${I.balanco && I.balanco.relacao_12m ? (() => { const B = I.balanco, r = B.relacao_12m, ano_r = 100 * B.dc_liquidado / B.rc_realizado, pctAno = 100 * B.receita_realizada / B.receita_prevista_ano, pctTempo = 100 * B.bimestre / 6;
      const c = r > 95 ? "vermelho" : r > 85 ? "amarelo" : "verde";
      return `<h2>Gasta mais do que arrecada?</h2>
      <p class="sub">A Constituição (art. 167-A) compara as despesas correntes (salários, custeio, contas do dia a dia) com as receitas correntes. Quando passa de 95% em 12 meses, a prefeitura fica perto de gastar tudo o que entra e pode adotar medidas de ajuste, como suspender reajustes e concursos.</p>
      <div class="lrf ${c}"><div class="lrf-n"><b>${pct(r)}</b><span>${r > 95 ? "Acima de 95%" : r > 85 ? "Perto do limite de 95%" : "Folga confortável"}</span></div>
        <div class="lrf-b"><i style="width:${Math.min(100, r)}%"></i><em class="lim" style="left:95%"></em></div>
        <p class="lrf-leg">Traço vermelho: 95%. Últimos 12 meses até o ${B.bimestre}º bimestre de ${B.ano}: despesas correntes de ${reais(B.dc_12m)} para receitas correntes de ${reais(B.rc_12m)}.</p>
        <p class="sub">Só em ${B.ano}, até o ${B.bimestre}º bimestre, a relação está em <b>${pct(ano_r)}</b>: ${reais(B.dc_liquidado)} em despesas correntes para ${reais(B.rc_realizado)} em receitas correntes.</p></div>
      <div class="min-linha"><div class="ml-t"><b>Arrecadação do ano</b><small>Arrecadado até o ${B.bimestre}º bimestre, de ${reais(B.receita_prevista_ano)} previstos no orçamento de ${B.ano}</small></div>
        <div class="ml-b"><i class="${pctAno >= pctTempo - 3 ? "ok" : "falta"}" style="width:${Math.min(100, pctAno)}%"></i><em style="left:${pctTempo}%" title="parte do ano que já passou"></em></div>
        <div class="ml-v"><b>${pct(pctAno)}</b><small>${pct(pctTempo)} do ano já passou</small></div></div>`; })() : ""}
    ${(I.historico || []).length ? (() => { const H = I.historico, mx = Math.max(...H.map(h => Math.max(h.prevista_inicial, h.arrecadada)));
      const ult = H[H.length - 1], ant = H.find(h => h.ano === ult.ano - 1);
      const bi = v => "R$ " + (v / 1e9).toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2}) + " bi";
      const mi = v => "R$ " + Math.round(Math.abs(v) / 1e6).toLocaleString("pt-BR") + " mi";
      return `<h2>O orçamento prometia, a cidade arrecadou</h2>
      <p class="sub">Todo ano a Prefeitura estima quanto vai arrecadar e, com base nisso, autoriza os gastos no orçamento (Lei Orçamentária Anual), que a Câmara aprova. Se a receita prevista é alta demais, a Prefeitura se compromete com despesas que o dinheiro que entra não cobre.</p>
      ${ant ? `<p class="destaque-cidade">O orçamento de ${ult.ano} previu <b>${bi(ult.prevista_inicial)}</b> de receita, ${pct(100 * (ult.prevista_inicial / ant.arrecadada - 1))} a mais do que entrou em ${ant.ano}. Entraram <b>${bi(ult.arrecadada)}</b> (${pct(100 * ult.arrecadada / ult.prevista_inicial)} do previsto).</p>` : ""}
      ${H.map(h => `<div class="orc-ano"><b class="oa-ano">${h.ano}</b>
        <div class="oa-barras"><span class="oa-l">Previsto</span><span class="bl-b"><i class="prev" style="width:${100 * h.prevista_inicial / mx}%"></i></span><span class="bl-v">${bi(h.prevista_inicial)}</span>
          <span class="oa-l">Arrecadado</span><span class="bl-b"><i style="width:${100 * h.arrecadada / mx}%"></i></span><span class="bl-v">${bi(h.arrecadada)}</span></div>
        <small class="sub">${pct(100 * h.arrecadada / h.prevista_inicial)} do previsto · ${h.resultado >= 0 ? `sobrou ${mi(h.resultado)}` : `<b class="oa-def">déficit de ${mi(h.resultado)}</b>`} entre o que entrou e o que foi empenhado${h.pessoal_pct != null ? ` · pessoal ${pct(h.pessoal_pct)} da receita corrente líquida${h.pessoal_pct >= 48.6 ? " (acima do limite de alerta)" : ""}` : ""}</small></div>`).join("")}
      <ul class="metodo">
        <li><b>Previsto:</b> receita total estimada no orçamento aprovado para o ano (previsão inicial). Durante o ano a previsão pode ser atualizada.</li>
        <li><b>Resultado:</b> receita arrecadada menos despesa empenhada (o que a Prefeitura se comprometeu a pagar). Déficit não quer dizer calote: ele pode ser coberto com dinheiro que sobrou de anos anteriores. ${H.filter(h => h.resultado < 0 && h.superavit_anterior_usado).map(h => `Em ${h.ano}, ${mi(h.superavit_anterior_usado)} de sobras anteriores foram usados.`).join(" ")}</li>
        <li><b>Pessoal:</b> gasto com servidores no fim do ano, em relação à receita corrente líquida. Limite de alerta 48,6%, prudencial 51,3% e máximo 54%.</li>
        <li>Inclui receitas e despesas intraorçamentárias (repasses entre órgãos do próprio município), como no relatório oficial.</li>
      </ul>`; })() : ""}
    ${M ? `<h2>Mínimos da Constituição</h2>
      <p class="sub">Percentual aplicado até o ${M.bimestre}º bimestre de ${M.ano}. A marca escura é o mínimo exigido; o ano só fecha em dezembro.</p>
      ${minimo("Educação", M.educacao, "Parte da receita de impostos aplicada no ensino")}
      ${minimo("Saúde", M.saude, "Parte da receita de impostos aplicada na saúde")}
      ${minimo("Fundeb", M.fundeb, "Parte do Fundeb usada para pagar os profissionais da educação")}` : ""}
    ${cid.length ? `<h2>Juiz de Fora e outras cidades mineiras</h2>
      <p class="sub">Valor por habitante em ${I.ano_comparacao}, nas ${cid.length} maiores cidades de Minas que entregaram os dados. Escolha o que comparar:</p>
      <div class="filtros-linha"><select id="medida" aria-label="O que comparar">${MEDIDAS.map(m => `<option value="${m[0]}" ${m === medida ? "selected" : ""}>${m[2] === "f" ? "Gasto: " : "Receita: "}${m[1]}</option>`).join("")}</select></div>
      ${posJF ? `<p class="destaque-cidade">Juiz de Fora fica em <b>${posJF}º lugar</b> de ${cid.length} em ${medida[1].toLowerCase()} por habitante.</p>` : ""}
      ${cid.map((c, i) => `<div class="barra-l ${c.cod === 3136702 ? "jf" : ""}"><span class="bl-t">${i + 1}º ${esc(c.nome)}</span><span class="bl-b"><i style="width:${Math.round(100 * c.pc / maxpc)}%"></i></span><span class="bl-v">R$ ${Math.round(c.pc).toLocaleString("pt-BR")}</span></div>`).join("")}
      <p class="sub" style="margin-top:8px">Gasto = despesa liquidada no ano pela função de governo. Gastar mais não quer dizer gastar melhor; a comparação serve para fazer perguntas.</p>` : ""}
    <p class="sub fonte-linha">Fonte: <a href="${esc(I.fonte_url)}" target="_blank" rel="noopener">Siconfi, Tesouro Nacional</a> (Relatório de Gestão Fiscal e Relatório Resumido da Execução Orçamentária enviados por cada prefeitura). Coletado em ${esc(I.coletado_em)}.</p>`;
  const sel = document.getElementById("medida");
  if (sel) sel.onchange = () => { location.hash = "#/prefeitura/placar/" + encodeURIComponent(sel.value); };
}


// Sinais de alerta organizados por assunto, com uma frase curta e a regra completa de cada um
const SINAIS_GRUPOS = [
  ["compra", "🧾", "Como a compra foi feita", "Licitação, dispensa, emergência e contratos que mudaram", ["fracionamento", "direta", "emergencia", "apuracao", "acima", "desconto", "aditivo", "contrato", "pac", "convenio"]],
  ["empresa", "🏢", "Quem é a empresa", "Cadastro na Receita, tamanho, ramo e ligações com outros fornecedores", ["nova", "situacao", "capital", "atividade", "concentracao", "socio_comum", "endereco"]],
  ["politica", "🤝", "Ligações com política e governo", "Sócios que doaram em campanha ou têm cargo de confiança", ["doador", "comissionado"]],
  ["punicao", "⛔", "Histórico de punição", "Empresas nos cadastros de punidos da CGU", ["punida", "punida_outro"]],
];
const SINAL_CURTO = {
  fracionamento: "Várias compras pequenas que, somadas, pediriam licitação",
  direta: "Muito dinheiro em contratos sem licitação",
  emergencia: "Compras emergenciais mês após mês",
  apuracao: "Casos conferidos um a um pelo Radar",
  acima: "Licitação fechada acima do preço estimado",
  desconto: "Licitação grande quase sem desconto",
  aditivo: "Contrato que passou de 25% do valor inicial",
  contrato: "Contrato que mudou de prazo ou valor várias vezes",
  pac: "Dinheiro federal reservado e parado",
  convenio: "Dinheiro do Estado na conta e obra sem começar",
  nova: "Aberta menos de um ano antes de receber",
  situacao: "CNPJ que não está ativo na Receita",
  capital: "Capital muito pequeno para o que recebe",
  atividade: "Ramo da empresa não bate com o serviço pago",
  concentracao: "Uma empresa leva 40% ou mais da secretaria",
  socio_comum: "Empresas do mesmo ramo com o mesmo sócio",
  endereco: "Empresas do mesmo ramo no mesmo endereço",
  doador: "Sócio doou para campanha em 2024",
  comissionado: "Nome de sócio igual ao de cargo de confiança",
  punida: "Proibida de contratar com o poder público",
  punida_outro: "Punida por outro órgão (histórico)",
};
const SINAL_COMO = {
  fracionamento: "só para empresas (associações e órgãos públicos recebem repasses parcelados). 4 ou mais empenhos de compras, serviços, equipamentos ou obras no mesmo ano, para o mesmo fornecedor, na mesma secretaria e no mesmo tipo de despesa, cada um abaixo do limite de dispensa (em 2026, R$ 65.492,11 para compras e R$ 130.984,20 para obras), que somados passam de uma vez e meia o limite, sem citar licitação, ata ou contrato no histórico.",
  direta: "pelo menos 3 empenhos que citam dispensa, inexigibilidade ou emergência, somando R$ 500 mil ou mais.",
  emergencia: "empenhos citando emergência em 4 meses diferentes ou mais.",
  concentracao: "uma empresa ou entidade privada recebe 40% ou mais do que a secretaria pagou a empresas e entidades no ano (secretarias com mais de R$ 2 milhões; órgãos públicos como a JFPrev ficam de fora).",
  nova: "matriz aberta menos de um ano antes do primeiro empenho, com R$ 100 mil ou mais. Consórcios formados para uma obra e órgãos públicos ficam de fora.",
  situacao: "CNPJ que não está \"ativo\" na Receita Federal.",
  capital: "empresa com capital menor que 2% do que recebeu (acima de R$ 1 milhão).",
  doador: "só para empresas (em associações e órgãos públicos, o cadastro lista dirigentes, não sócios). Sócio da empresa com o mesmo nome e os mesmos 6 dígitos do meio do CPF de um doador da eleição de 2024 em Juiz de Fora. O site não mostra o nome do sócio.",
  punida: "CNPJ no CEIS ou no CNEP (cadastros de punidos da Controladoria-Geral da União) com sanção que vale para toda a administração pública (inidoneidade ou proibição de contratar com o poder público), vigente enquanto recebia da Prefeitura.",
  punida_outro: "sanções de impedimento ou suspensão aplicadas por outro órgão, vigentes no período. Em regra elas valem só para quem as aplicou, então não impedem o contrato com a Prefeitura; o sinal mostra histórico de problemas.",
  comissionado: "o nome completo (três palavras ou mais) de um comissionado ou de um concursado em função de confiança da Prefeitura é igual ao de um sócio ou dirigente de empresa ou entidade que recebe da Prefeitura, segundo a Receita Federal. A lista de servidores não traz CPF, então pode ser outra pessoa com o mesmo nome. Servidor pode ser sócio de empresa, mas não pode contratar com o próprio órgão nem participar da escolha dela.",
  atividade: "R$ 100 mil ou mais em empenhos de um tipo de serviço (mão de obra, obras, medicamentos, combustível, alimentos, transporte, informática ou cuidado de animais) para empresa ou entidade cuja atividade principal e secundárias na Receita não são desse ramo.",
  aditivo: "contrato publicado pela Prefeitura no Portal Nacional de Contratações Públicas cujo valor global passou 25% do valor inicial (e pelo menos R$ 100 mil a mais). A lei limita acréscimos a 25% (50% em reforma), mas prorrogar serviço contínuo é permitido: confira os termos aditivos.",
  acima: "pregão ou concorrência de R$ 500 mil ou mais homologado por valor maior que o estimado pela própria Prefeitura.",
  desconto: "pregão ou concorrência de R$ 1 milhão ou mais homologado com desconto menor que 1% sobre o orçado, o que costuma indicar pouca disputa. Aparece a empresa que mais ganhou itens da licitação.",
  socio_comum: "duas empresas diferentes (não filiais) com pelo menos um sócio igual no cadastro da Receita (mesmo nome e mesmos dígitos do CPF), do mesmo ramo segundo a Receita, as duas pagas pela mesma secretaria, com R$ 50 mil ou mais cada. Hospitais, clínicas e laboratórios credenciados ao SUS ficam de fora, porque não disputam preço entre si. Não é ilegal, mas se as duas disputaram a mesma licitação a concorrência pode ter sido de fachada.",
  apuracao: "casos conferidos um a um na lista de dispensas e inexigibilidades publicada pela Prefeitura, cruzada com os empenhos, o cadastro da Receita Federal e as doações de 2024 do TSE. Entram empresas abertas pouco antes de ganhar contrato sem licitação e sócios que doaram para campanhas ou foram candidatos. O site não mostra o nome de pessoas físicas.",
  pac: "obras pagas com dinheiro federal do PAC em que o valor reservado ficou meses sem pagamento ou foi cortado ou cancelado, conferidas uma a uma nos empenhos. Não quer dizer irregularidade: o PAC só paga depois de medição aprovada pela Caixa. Detalhes na página <a href=\"#/prefeitura/pac\">PAC em Juiz de Fora</a>.",
  convenio: "convênios de outros governos com a Prefeitura conferidos um a um pelo Radar no extrato do convênio, no Diário Oficial e nos anúncios oficiais, em que o dinheiro já foi repassado e a obra prometida ainda não tem licitação publicada. Não quer dizer irregularidade: o sinal mostra o prazo prometido e o que falta para quem quiser perguntar.",
  contrato: "contratos conferidos um a um pelo Radar nos extratos do Diário Oficial (termos aditivos) e nos empenhos, que mudaram de prazo ou de valor mais de uma vez. Prorrogar, acrescentar até 25% e reajustar preços é permitido; o sinal mostra o histórico para quem quiser perguntar.",
  endereco: "empresas diferentes, sem sócio em comum, do mesmo ramo, registradas na Receita no mesmo CEP, número e complemento, pagas pela mesma secretaria. Pode ser um prédio comercial ou um escritório de contabilidade; vale conferir se disputaram a mesma compra."
};

// ---------- Sinais de alerta ----------
let ALERTAS = null;
async function pgAlertas(tipo) {
  if (!ALERTAS) ALERTAS = await fetch("dados/prefeitura/alertas.json").then(r => r.ok ? r.json() : null).catch(() => null);
  const A = ALERTAS;
  if (!A) { app.innerHTML = "<h1>Sinais de alerta</h1><p>A análise ainda está sendo feita. Volte mais tarde.</p>"; return; }
  const lista = A.alertas.filter(a => !tipo || a.tipo === tipo);
  const anoEmp = Math.max(...A.anos);
  app.innerHTML = `
    <h1>Sinais de alerta nos gastos</h1>
    <p class="sub">O Radar cruza dados públicos (empenhos da Prefeitura, cadastro de empresas da Receita, doações de campanha do TSE, cadastros de punidos da CGU, lista de cargos de confiança e contratos publicados no Portal Nacional de Contratações Públicas) e aponta situações que merecem uma pergunta.</p>
    <div class="aviso-forte"><b>Sinal não é prova.</b> Cada item abaixo pode ter explicação legal: emergência real, fornecedor único, contrato antigo, hospital conveniado. Ninguém aqui está sendo acusado de nada. Use os sinais para perguntar à Prefeitura, à Câmara ou ao Tribunal de Contas, sempre conferindo nos documentos oficiais.</div>
    ${tipo && A.tipos[tipo] ? `
    <div class="sinal-atual">
      <div><small>Mostrando</small><b>${esc(A.tipos[tipo])}</b><span>${fmt(lista.length)} ${lista.length === 1 ? "caso" : "casos"}</span></div>
      <a href="#/prefeitura/alertas" class="sinal-voltar">← Ver todos os tipos</a>
    </div>
    ${SINAL_COMO[tipo] ? `<p class="sub"><b>Como o Radar acha este sinal:</b> ${SINAL_COMO[tipo]}</p>` : ""}` : `
    <p class="sinal-total"><b>${fmt(A.alertas.length)}</b> sinais encontrados. Escolha um tipo para ver os casos:</p>
    ${SINAIS_GRUPOS.map(([id, emo, tit, sub, ks]) => { const ativos = ks.filter(k => A.contagem[k]); if (!ativos.length) return "";
      const tot = ativos.reduce((t, k) => t + A.contagem[k], 0);
      return `<section class="sinal-grupo">
        <div class="sg-cab"><span class="sg-emo" aria-hidden="true">${emo}</span><div><b>${tit}</b><small>${sub}</small></div><span class="sg-tot">${fmt(tot)}</span></div>
        <div class="sg-grade">${ativos.sort((a, b) => A.contagem[b] - A.contagem[a]).map(k => `<a href="#/prefeitura/alertas/${k}" class="sg-item"><b>${fmt(A.contagem[k])}</b><span>${esc(A.tipos[k])}</span><small>${esc(SINAL_CURTO[k] || "")}</small></a>`).join("")}</div>
      </section>`; }).join("")}
    <h2>Todos os sinais</h2>`}
    ${lista.map(a => `
      <div class="alerta-card">
        <div class="ac-topo"><span class="ac-tipo">${esc(A.tipos[a.tipo] || a.tipo)}${a.desde && a.desde !== "antes" && (Date.now() - new Date(a.desde + "T12:00:00")) < 8 * 864e5 ? ' <b class="ac-novo">novo</b>' : ""}</span><span class="ac-valor">${reais(a.valor)}</span></div>
        <a class="ac-nome" href="#/prefeitura/empresa/${anoEmp}/${a.cnpj}">${esc(a.nome || "Empresa")}</a>
        <small class="sub">CNPJ ${cnpjFmt(a.cnpj)}${a.secretaria ? ` · ${esc(secNome(a.secretaria))}` : ""}</small>
        <p>${esc(a.detalhe)}</p>
        ${a.refs.length ? `<small class="sub">Empenhos: ${a.refs.map(esc).join(", ")}</small>` : ""}
        ${a.link ? `<small class="sub"><a href="${esc(a.link)}" target="_blank" rel="noopener">Ver no Portal Nacional de Contratações Públicas</a></small>` : ""}
      </div>`).join("") || '<p class="sub">Nenhum sinal deste tipo.</p>'}
    <details class="tp-det"><summary>Como cada sinal é calculado</summary>
      <ul class="metodo">${Object.entries(SINAL_COMO).map(([k, t]) => `<li><b>${esc(A.tipos[k] || k)}:</b> ${t}</li>`).join("")}</ul>
    </details>
    <p class="sub fonte-linha">Atualizado em ${esc(A.coletado_em)}. Fontes: ${A.fontes.map(esc).join("; ")}. Os gastos da Prefeitura estão na última versão que o Radar conseguiu baixar. Achou um sinal errado? <a href="mailto:radarjflandia@gmail.com?subject=Sinal%20de%20alerta%20errado">Avise pelo e-mail radarjflandia@gmail.com</a> que a gente corrige.</p>`;
}


// ---------- Cargos comissionados (lista pronta) ----------
let COMISS = null;
const FONTE_SERV = "https://www.pjf.mg.gov.br/transparencia/servidores/pesquisar.php?orgao_pesq=PJF";
const MINUSC = new Set(["de", "da", "do", "das", "dos", "e", "d"]);
const nomeBonito = n => n.toLowerCase().split(" ").map((w, i) => i && MINUSC.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
const CARGO_TX = {SECRETARIO: "Secretário(a)", "SECRETARIO ADJUNTO": "Secretário(a) adjunto(a)", "SECRETARIO EXECUTIVO": "Secretário(a) executivo(a)", SUBSECRETARIO: "Subsecretário(a)", GERENTE: "Gerente"};
const cargoTx = c => CARGO_TX[c] || c.replace(/^ASSESSOR/, "Assessor(a)");
const ORDEM_CARGO = c => c === "SECRETARIO" ? 0 : c.startsWith("SECRETARIO") ? 1 : c === "SUBSECRETARIO" ? 2 : c === "GERENTE" ? 3 : 10 - ({VI: 6, V: 5, IV: 4, III: 3, II: 2, I: 1}[c.split(" ")[1]] || 0);

async function pgComissionados(sigla) {
  const $ = id => document.getElementById(id);
  if (!COMISS) COMISS = await fetch("dados/prefeitura/comissionados.json").then(r => r.ok ? r.json() : null).catch(() => null);
  const C = COMISS;
  if (!C) { app.innerHTML = "<h1>Cargos comissionados</h1><p>A lista ainda não foi publicada. Volte mais tarde.</p>"; return; }
  const TODOS = C.pessoas.map(([nome, cargo, lot, adm, sal, bruto, tipo, origem, fg]) => ({nome, cargo, lot, adm, sal, bruto, tipo: tipo || "c", origem: origem || "", fg: fg || 0}));
  const nC = TODOS.filter(p => p.tipo === "c").length, nF = TODOS.filter(p => p.tipo === "f").length;
  const P = TODOS;
  const nomeSec = s => C.siglas[s] ? `${C.siglas[s]} (${s})` : s;
  const grupos = {};
  P.forEach(p => (grupos[p.lot] = grupos[p.lot] || []).push(p));
  Object.values(grupos).forEach(g => g.sort((a, b) => ORDEM_CARGO(a.cargo) - ORDEM_CARGO(b.cargo) || a.nome.localeCompare(b.nome)));
  const ordem = Object.keys(grupos).sort((a, b) => grupos[b].length - grupos[a].length || a.localeCompare(b));
  const soma = g => g.reduce((t, p) => t + p.bruto, 0);
  const total = soma(P), maior = grupos[ordem[0]].length;
  const contaCargo = re => P.filter(p => re.test(p.cargo)).length;

  app.innerHTML = `
    <h1>Cargos de confiança da Prefeitura</h1>
    <p class="sub">Quem a Prefeitura escolheu para secretarias, subsecretarias, gerências e assessorias, com dados de ${esc(C.competencia)}, separados por secretaria. São dois grupos:</p>
    <ul class="metodo">
      <li><b>Comissionados (${fmt(nC)}):</b> nomeados sem concurso. Saem da Prefeitura quando são exonerados.</li>
      ${nF ? `<li><b>Concursados em função de confiança (${fmt(nF)}):</b> servidores de carreira que assumiram uma chefia. Quando saem da função, voltam ao cargo de origem.</li>` : ""}
    </ul>
    <div class="faixa-nums">
      <div><b>${fmt(nC)}</b><span>comissionados</span></div>
      ${nF ? `<div><b>${fmt(nF)}</b><span>concursados em função de confiança</span></div>` : ""}
      <div><b>${reais(total)}</b><span>custo bruto no mês (os dois grupos)</span></div>
    </div>
    <p class="sub">${fmt(contaCargo(/^SECRETARIO/))} secretários, ${fmt(contaCargo(/^SUBSECRETARIO/))} subsecretários, ${fmt(contaCargo(/^GERENTE/))} gerentes e ${fmt(contaCargo(/^ASSESSOR/))} assessores, somando os dois grupos.</p>
    ${nF ? `<label class="sr" for="ct">Tipo</label><select id="ct"><option value="">Os dois grupos</option><option value="c">Só comissionados (sem concurso)</option><option value="f">Só concursados em função de confiança</option></select>` : ""}
    <label class="sr" for="cq">Buscar por nome ou cargo</label>
    <input type="search" id="cq" placeholder="Buscar por nome ou cargo">
    <label class="sr" for="cs">Secretaria</label>
    <select id="cs" style="margin-top:8px"><option value="">Todas as secretarias</option>${ordem.map(s => `<option value="${esc(s)}" ${s === sigla ? "selected" : ""}>${esc(nomeSec(s))} (${grupos[s].length})</option>`).join("")}</select>
    <div id="clista"></div>
    <h2>Sobre esta lista</h2>
    <ul class="metodo">
      <li><b>De onde vem:</b> Portal da Transparência da Prefeitura, planilha com todos os servidores da administração direta no mês. Entram quem tem vínculo "Comissionado" e quem tem a coluna "Função" preenchida (concursados em função de confiança). Prefeita e vice-prefeito, que são eleitos, não entram.</li>
      <li><b>O que fica de fora:</b> as autarquias e empresas (Cesama, Demlurb, AMAC, Funalfa, Emcasa, JFPrev), que têm folha separada, e servidores que recebem gratificação sem ocupar uma função de chefia listada.</li>
      <li><b>Salário do cargo</b> é o valor fixo. <b>Bruto no mês</b> inclui férias, gratificações e outras verbas daquele mês, por isso pode variar.</li>
      <li>A lista é atualizada à mão, porque o site da Prefeitura bloqueia o robô do Radar. Para conferir ou ver um mês mais novo, use a <a href="${FONTE_SERV}" target="_blank" rel="noopener">pesquisa oficial de servidores</a>.</li>
    </ul>
    <p class="sub fonte-linha">Competência ${esc(C.competencia)}, baixado em ${esc(C.baixado_em.split("-").reverse().join("/"))}. Fonte: ${esc(C.fonte)}.</p>`;

  const desenha = () => {
    const q = $("cq").value.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().trim();
    const sel = $("cs").value, tp = $("ct") ? $("ct").value : "";
    const secs = ordem.filter(s => !sel || s === sel);
    let html = "";
    secs.forEach(s => {
      const g = grupos[s].filter(p => (!tp || p.tipo === tp) && (!q || p.nome.includes(q) || p.cargo.includes(q) || p.origem.includes(q) || cargoTx(p.cargo).toUpperCase().includes(q)));
      if (!g.length) return;
      const aberto = sel || q || secs.length === 1;
      html += `<details class="equipe"${aberto ? " open" : ""}>
        <summary>${ic("predios")}<span class="tx"><b>${esc(nomeSec(s))}</b><small>${fmt(grupos[s].length)} ${grupos[s].length === 1 ? "pessoa" : "pessoas"}, ${reais(soma(grupos[s]))} no mês</small><span class="mini-barra"><i style="width:${Math.max(3, grupos[s].length / maior * 100)}%"></i></span></span></summary>
        <table class="tab-equipe"><thead><tr><th>Nome e cargo</th><th>Bruto no mês</th></tr></thead><tbody>
        ${g.map(p => `<tr><td>${esc(nomeBonito(p.nome))}<small class="sub" style="display:block">${esc(cargoTx(p.cargo))}${p.tipo === "f" ? ` <b class="tag-conc">concursado</b>, no quadro desde ${esc(p.adm.slice(3))} (cargo de origem: ${esc(p.origem)})` : `, comissionado desde ${esc(p.adm.slice(3))}`}</small></td><td title="Salário do cargo: ${reais(p.sal, false)}">${reais(p.bruto, false)}</td></tr>`).join("")}
        </tbody></table></details>`;
    });
    $("clista").innerHTML = html || '<p class="sub">Ninguém encontrado com essa busca.</p>';
  };
  let tm; $("cq").oninput = () => { clearTimeout(tm); tm = setTimeout(desenha, 200); };
  if ($("ct")) $("ct").onchange = desenha;
  $("cs").onchange = () => { history.replaceState(null, "", "#/prefeitura/comissionados" + ($("cs").value ? "/" + $("cs").value : "")); desenha(); };
  desenha();
}


// ---------- Na lupa: veículos, viagens, publicidade, eventos e corrida de dezembro ----------
let LUPA = null;
async function pgLupa(tema, ano) {
  if (!LUPA) LUPA = await fetch("dados/prefeitura/lupa.json").then(r => r.ok ? r.json() : null).catch(() => null);
  const L = LUPA;
  if (!L) { app.innerHTML = "<h1>Gastos na lupa</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  const temas = L.temas.filter(t => Object.keys(t.anos).length);
  const ids = temas.map(t => t.id).concat(Object.keys(L.dezembro || {}).length ? ["dezembro"] : []);
  tema = ids.includes(tema) ? tema : ids[0];
  const nomeT = id => id === "dezembro" ? "Corrida de dezembro" : (temas.find(t => t.id === id) || {}).titulo;
  const abas = `<div class="chips lupa-abas">${ids.map(id => `<a href="#/prefeitura/lupa/${id}" class="${id === tema ? "on" : ""}">${esc(nomeT(id))}</a>`).join("")}</div>`;
  const barrasMes = (meses, destaque) => { const mx = Math.max(...meses, 1); return `<div class="mini-barras lupa-meses" role="img" aria-label="Valor mês a mês">${meses.map((v, i) => `<span class="${i === destaque ? "dest" : ""}" title="${NOMES_MES[i]}: ${reais(v, false)}" style="height:${Math.max(2, Math.round(100 * v / mx))}%"></span>`).join("")}</div><div class="lupa-rot">${NOMES_MES.map(m => `<span>${m}</span>`).join("")}</div>`; };
  const barraL = (lista, fmtNome) => { const mx = Math.max(...lista.map(x => x[1]), 1); return lista.map(x => `<div class="barra-l"><span class="bl-t">${fmtNome(x)}</span><span class="bl-b"><i style="width:${Math.max(1, Math.round(100 * x[1] / mx))}%"></i></span><span class="bl-v">${reais(x[1])}</span></div>`).join(""); };
  let corpo = "";
  if (tema === "dezembro") {
    const anosD = Object.keys(L.dezembro).sort();
    ano = anosD.includes(ano) ? ano : anosD[anosD.length - 1];
    const D = L.dezembro[ano];
    const vezes = D.mediana ? D.dez / D.mediana : 0;
    corpo = `${anosD.length > 1 ? `<div class="anos">${anosD.map(a => `<button class="${a === ano ? "on" : ""}" onclick="location.hash='#/prefeitura/lupa/dezembro/${a}'">${a}</button>`).join("")}</div>` : ""}
      <p class="sub">No fim do ano muitos órgãos correm para empenhar (reservar) o dinheiro que sobrou do orçamento. Gasto apressado costuma ter menos planejamento e menos concorrência. Aqui ficam de fora salários, aposentadorias, 13º, encargos e dívida, que sempre sobem em dezembro.</p>
      <div class="nums"><span><b>${reais(D.dez)}</b>empenhados em dezembro de ${ano}</span><span><b>${reais(D.mediana)}</b>num mês típico (mediana de fevereiro a novembro)</span>${vezes >= 1.2 ? `<span><b>${vezes.toLocaleString("pt-BR", {maximumFractionDigits: 1})} vezes</b>o mês típico</span>` : ""}</div>
      <p><b>${vezes >= 1.2 ? `Em ${ano}, dezembro foi ${vezes.toLocaleString("pt-BR", {maximumFractionDigits: 1})} vezes o mês típico.` : vezes >= 0.8 ? `Em ${ano}, dezembro ficou perto de um mês típico: não houve corrida geral.` : `Em ${ano}, não houve corrida geral: dezembro ficou abaixo do mês típico.`}</b>${D.secretarias.length ? " Mas algumas unidades aceleraram, veja abaixo." : ""}</p>
      ${barrasMes(D.meses, 11)}
      <p class="sub">Janeiro costuma ser alto porque muitos contratos são empenhados para o ano inteiro logo no começo.</p>
      ${D.secretarias.length ? `<h2>Unidades que mais aceleraram em dezembro</h2><p class="sub">Empenharam em dezembro pelo menos R$ 1 milhão e mais de duas vezes e meia o próprio mês típico.</p>
        ${D.secretarias.map(([s, dez, base]) => `<div class="linha lupa-dez"><span class="nm">${esc(secNome(s))}<br><small class="sub">Mês típico: ${reais(base)}${base ? `. Dezembro foi ${(dez / base).toLocaleString("pt-BR", {maximumFractionDigits: 0})} vezes maior` : ""}</small></span><span class="vl">${reais(dez)}</span></div>`).join("")}` : `<p class="sub">Nenhuma unidade passou do critério neste ano.</p>`}
      <p class="sub">Para ver o que foi empenhado, use a <a href="#/prefeitura/busca/${ano}">busca de gastos</a> e procure pelo nome da secretaria.</p>`;
  } else {
    const T = temas.find(t => t.id === tema);
    const anosT = Object.keys(T.anos).sort();
    ano = anosT.includes(ano) ? ano : anosT[anosT.length - 1];
    const A = T.anos[ano];
    const atual = ano === String(new Date().getFullYear());
    const ant = T.anos[String(+ano - 1)];
    corpo = `${anosT.length > 1 ? `<div class="anos">${anosT.map(a => `<button class="${a === ano ? "on" : ""}" onclick="location.hash='#/prefeitura/lupa/${tema}/${a}'">${a}</button>`).join("")}</div>` : ""}
      <p class="sub">${esc(T.texto)}</p>
      <div class="nums"><span><b>${reais(A.p)}</b>pagos em ${ano}${atual ? " até agora" : ""}</span><span><b>${reais(A.e)}</b>empenhados (reservados)</span><span><b>${fmt(A.n)}</b>lançamentos</span></div>
      ${ant && atual ? `<p class="sub">Em ${+ano - 1}, o ano inteiro somou ${reais(ant.p)} pagos.</p>` : ""}
      ${barrasMes(A.meses, -1)}
      ${A.secretarias.length ? `<h2>Quem gasta</h2>${barraL(A.secretarias, x => esc(secNome(x[0])))}` : ""}
      ${A.fornecedores.length ? `<h2>Quem recebe</h2>${A.fornecedores.map(([c, n, v, k]) => `<a class="linha" href="#/prefeitura/empresa/${ano}/${c}"><span class="nm">${esc(n)}<br><small class="sub">CNPJ ${cnpjFmt(c)} · ${fmt(k)} lançamentos</small></span><span class="vl">${reais(v)} ›</span></a>`).join("")}` : ""}
      ${A.pf ? `<p class="sub">Inclui ${reais(A.pf)} pagos a pessoas físicas (por exemplo diárias de servidores), mostrados só no total, sem nomes.</p>` : ""}
      ${A.maiores.length ? `<h2>Maiores lançamentos</h2>${A.maiores.map(([d, s, c, n, v, h, num]) => `<div class="lanc"><div class="lanc-top"><a href="#/prefeitura/empresa/${ano}/${c}">${esc(n)}</a><b>${reais(v, false)}</b></div><small class="sub">${d ? d.split("-").reverse().join("/") : ""} · ${esc(secNome(s))}${numEmp(num) ? " · empenho " + esc(numEmp(num)) : ""}</small>${h ? `<p>${esc(h)}</p>` : ""}</div>`).join("")}` : ""}
      <p class="sub">Separados pelo Radar a partir do tipo de despesa, do texto do empenho e do ramo da empresa. Um lançamento pode ter ficado de fora ou entrado por engano; confira sempre o texto. <a href="#/prefeitura/busca/${ano}">Buscar outros gastos</a>.</p>`;
  }
  app.innerHTML = `<h1>Gastos na lupa</h1>
    <p class="sub">Os gastos da Prefeitura que mais chamam atenção, separados por assunto, com quem gasta, quem recebe e os maiores valores.</p>
    ${abas}<h2 class="lupa-tit">${esc(nomeT(tema))}</h2>${corpo}
    <p class="sub fonte-linha">Fonte: empenhos do ${fonteLink("Portal da Transparência da Prefeitura")}. Atualizado em ${esc(L.atualizado)}.</p>`;
}


// ---------- Supersalários: quem passou do teto constitucional ----------
let SUPER = null;
async function pgSupersalarios() {
  if (!SUPER) SUPER = await fetch("dados/prefeitura/supersalarios.json").then(r => r.ok ? r.json() : null).catch(() => null);
  const S = SUPER;
  if (!S) { app.innerHTML = "<h1>Supersalários</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  const r2 = v => reais(v, false);
  const nomeSec = s => (COMISS && COMISS.siglas && COMISS.siglas[s]) ? `${COMISS.siglas[s]} (${s})` : s;
  if (!COMISS) COMISS = await fetch("dados/prefeitura/comissionados.json").then(r => r.ok ? r.json() : null).catch(() => null);
  const posto = (c, f) => f ? `${cargoTx(f)} (cargo de origem: ${c})` : cargoTx(c);
  app.innerHTML = `
    <h1>Supersalários na Prefeitura</h1>
    <p class="sub">A Constituição proíbe que um servidor da Prefeitura ganhe mais do que a prefeita (art. 37, XI). O Radar conferiu a folha de ${esc(S.competencia)} inteira e mostra quem passou do limite e quem mais recebeu no mês.</p>
    <div class="faixa-nums">
      <div><b>${r2(S.teto)}</b><span>teto: salário da prefeita</span></div>
      <div><b>${r2(S.teto_procurador)}</b><span>teto dos procuradores municipais</span></div>
      <div><b>${fmt(S.servidores)}</b><span>servidores conferidos</span></div>
    </div>
    <p>Neste mês a própria Prefeitura aplicou o <b>abate-teto</b> (o corte do que passa do limite) em <b>${fmt(S.com_retencao)} servidores</b>. Mesmo assim, pela conta do Radar, <b>${fmt(S.acima.length)} ${S.acima.length === 1 ? "servidor ficou" : "servidores ficaram"} acima do teto</b>:</p>
    ${S.acima.map(a => { const [nome, cargo, func, vinc, lot, ce, perm, fg, hon, ret, suj, lim, exc, bruto] = a; return `
      <div class="alerta-card">
        <div class="ac-topo"><span class="ac-tipo">Acima do teto em ${r2(exc)}</span><span class="ac-valor">${r2(suj)}</span></div>
        <b class="ac-nome">${esc(nomeBonito(nome))}</b>
        <small class="sub">${esc(posto(cargo, func))} · ${esc(vinc.toLowerCase())} · ${esc(nomeSec(lot))}</small>
        <p>Pela conta mais conservadora, recebeu pelo menos ${r2(suj)} em parcelas que contam para o teto, contra um limite de ${r2(lim)}. Na planilha aparecem: cargo ${r2(ce)}${perm ? `, verbas permanentes ${r2(perm)}` : ""}${fg ? `, função gratificada ${r2(fg)}` : ""}${hon ? `, honorários ${r2(hon)}` : ""}${ret ? `, e ${r2(ret)} já cortados pelo abate-teto` : ""}. Bruto do mês: ${r2(bruto)}.</p>
      </div>`; }).join("") || '<p class="sub">Ninguém passou do teto pela conta do Radar neste mês.</p>'}
    <p class="sub">Pode haver explicação que a planilha não mostra, como decisão judicial, pagamento atrasado lançado no mês ou regra específica da carreira. É uma pergunta a fazer à Prefeitura, não uma acusação.</p>
    ${S.abate ? `<h2>O abate-teto deste mês</h2>
    <p>A Prefeitura cortou <b>${r2(S.abate.total)}</b> de <b>${fmt(S.abate.n)} servidores</b> que passariam do teto. Cada um recebeu até o limite e o que passou ficou retido. Os cortes foram de ${r2(Math.min(...S.abate.lista.map(x => x[4])))} a ${r2(Math.max(...S.abate.lista.map(x => x[4])))}.</p>
    <table class="tab-equipe"><thead><tr><th>Carreira</th><th>Pessoas</th><th>Total cortado</th><th>Maior corte</th></tr></thead><tbody>
    ${S.abate.grupos.map(([g, n, t, mx]) => `<tr><td>${esc(g)}</td><td>${fmt(n)}</td><td>${r2(t)}</td><td>${r2(mx)}</td></tr>`).join("")}
    </tbody></table>
    <p class="sub">Quase todos os cortes são em carreiras da Educação e da Fazenda. ${S.abate.procuradores ? `Dos ${fmt(S.abate.procuradores)} procuradores municipais, ${S.abate.procuradores_com_corte ? fmt(S.abate.procuradores_com_corte) + " tiveram corte" : "nenhum teve corte"} neste mês. O limite deles é maior (${r2(S.teto_procurador)})${S.acima.some(a => a[1].startsWith("PROCURADOR")) ? ", e mesmo assim há procurador acima dele, como mostrado no começo da página" : ""}.` : ""} "PR B" é como o portal abrevia o cargo; pela sigla e pela lotação na Educação, deve ser professor, mas o portal não explica a abreviação.</p>
    <details class="equipe"><summary>${ic("pessoas")}<span class="tx"><b>Ver os ${fmt(S.abate.n)} cortes, um por um</b><small>Por cargo e lotação. Sem nomes, porque aqui a lei foi cumprida.</small></span></summary>
    <table class="tab-equipe"><thead><tr><th>Cargo e lotação</th><th>Bruto</th><th>Corte</th><th>Líquido</th></tr></thead><tbody>
    ${S.abate.lista.map(([c, f, l, b, ret, liq]) => `<tr><td>${esc(f ? cargoTx(f) + " (cargo de origem: " + c + ")" : c)}<small class="sub" style="display:block">${esc(nomeSec(l))}</small></td><td>${r2(b)}</td><td>${r2(ret)}</td><td>${r2(liq)}</td></tr>`).join("")}
    </tbody></table></details>` : ""}
    <h2>Os 50 maiores salários brutos do mês</h2>
    <p class="sub">O bruto inclui férias, 13º, abono e pagamentos atrasados, que não contam para o teto. Por isso alguém pode aparecer aqui com bruto alto e estar dentro da lei.</p>
    <table class="tab-equipe"><thead><tr><th>Nome e cargo</th><th>Bruto no mês</th></tr></thead><tbody>
    ${S.maiores.map(([nome, cargo, func, vinc, lot, bruto, suj, liq]) => `<tr><td>${esc(nomeBonito(nome))}<small class="sub" style="display:block">${esc(posto(cargo, func))} · ${esc(lot)}. Líquido: ${r2(liq)}</small></td><td>${r2(bruto)}</td></tr>`).join("")}
    </tbody></table>
    <h2>Como a conta é feita</h2>
    <ul class="metodo">
      <li><b>Teto:</b> o salário da prefeita, ${r2(S.teto)}, que vem da mesma planilha. Para procuradores municipais, o STF fixou o limite em 90,25% do salário de ministro do Supremo (${r2(S.stf)}), ou seja, ${r2(S.teto_procurador)}.</li>
      <li><b>Contam para o teto:</b> salário do cargo, verbas permanentes, função gratificada e honorários (o STF reafirmou em 2026 que honorários dos procuradores entram no teto). O valor que a Prefeitura já cortou pelo abate-teto é descontado.</li>
      <li><b>Não contam:</b> 13º, férias, abono de permanência, verbas temporárias e indenizações.</li>
      <li><b>Conta conservadora:</b> na planilha da Prefeitura as parcelas nem sempre somam o bruto. Por isso o Radar usa o menor valor entre a soma das parcelas que contam para o teto e o bruto sem 13º, férias, abono e verbas temporárias. Assim só aparece quem passou do teto pelas duas contas.</li>
      <li>Cada linha da planilha é uma matrícula. Quem tem dois cargos que a lei permite acumular aparece duas vezes, e o teto vale para cada cargo separadamente.</li>
      <li>Ficam de fora as autarquias e empresas (Cesama, Demlurb, AMAC, Funalfa, Emcasa, JFPrev), que têm folha própria. Prefeita e vice não entram na lista.</li>
      <li><b>Como conferir:</b> no Portal da Transparência da Prefeitura, em Servidores, escolha o órgão PJF e a competência, pesquise sem preencher nada e baixe o CSV. A coluna "Retenção por Teto Constitucional" mostra o abate-teto de cada servidor. Qualquer pessoa chega aos mesmos números.</li>
      <li><b>Bruto, líquido e corte:</b> bruto é tudo o que foi pago no mês antes dos descontos; líquido é o que caiu na conta depois de previdência, imposto de renda e abate-teto.</li>
      <li>Os valores são de um mês só. Um mês com férias, 13º ou atrasados pode ficar bem acima dos outros.</li>
      <li><b>Só com certeza:</b> na lista de quem ficou acima do teto só entra quem passou do limite em dois meses seguidos. Quem passou em um mês só fica de fora, porque pode ser pagamento atrasado lançado naquele mês.</li>
      <li><b>Salário de servidor é informação pública por lei (Lei de Acesso à Informação e decisão do STF). O Radar mostra exatamente o que a Prefeitura publica.</b></li>
    </ul>
    <p class="sub fonte-linha">Competência ${esc(S.competencia)}, baixado em ${esc(S.baixado_em.split("-").reverse().join("/"))}. Fonte: ${esc(S.fonte)}. Confira na <a href="${FONTE_SERV}" target="_blank" rel="noopener">pesquisa oficial de servidores</a>.</p>`;
}


// ---------- Calculadora do IPTU 2026 ----------
// Tabelas do "Manual IPTU/TCRS/CIPS 2026" da Secretaria da Fazenda da PJF.
const IPTU_FONTE = "https://www.pjf.mg.gov.br/secretarias/sf/iptu/arquivos/manual-iptu-2026.pdf";
const IPTU_TAB = {
  res: [[71048.98, .005], [142097.92, .006], [284197.94, .007], [1420987.55, .008], [Infinity, .009]],
  nres: [[71048.98, .006], [142097.92, .007], [284197.94, .008], [1420987.55, .009], [Infinity, .010]],
  lote_murado: [[28419.99, .011], [71048.98, .014], [142097.93, .017], [Infinity, .020]],
  lote_aberto: [[28419.99, .015], [71048.98, .020], [142097.93, .025], [Infinity, .030]],
};
const TCRS_REF = {res: 170.49, nres: 341.00};
async function pgIptu() {
  const R = await prefResumo().catch(() => null);
  const REC = await prefReceitas();
  const anoG = R ? anosDisp(R).filter(a => +a < new Date().getFullYear())[0] || anosDisp(R)[0] : null;
  const pct = x => (x * 100).toLocaleString("pt-BR", {maximumFractionDigits: 1}) + "%";
  app.innerHTML = `
    <h1>Calculadora do IPTU 2026</h1>
    <p class="sub">Coloque o valor venal do seu imóvel e veja quanto dá o IPTU pelas regras de 2026, quanto economiza pagando à vista e para onde vai esse dinheiro.</p>
    <div class="calc">
      <label for="iv">Valor venal do imóvel (R$)</label>
      <input id="iv" inputmode="decimal" placeholder="Ex.: 180.000" autocomplete="off">
      <small class="sub">Está no seu carnê do IPTU ou na consulta do IPTU no site da Prefeitura. Não é o preço de venda do imóvel: costuma ser bem menor.</small>
      <label for="it">Tipo de imóvel</label>
      <select id="it">
        <option value="res">Casa ou apartamento (residencial)</option>
        <option value="nres">Loja, sala ou outro uso (não residencial)</option>
        <option value="lote_murado">Lote vago murado ou cercado</option>
        <option value="lote_aberto">Lote vago sem muro nem cerca</option>
      </select>
      <div id="ic-lixo"><label for="ic">Coleta de lixo por semana</label>
      <select id="ic"><option value="0">Não sei ou não quero incluir</option><option value="2">2 vezes</option><option value="3" selected>3 vezes</option><option value="6">6 vezes (todo dia)</option></select></div>
    </div>
    <div id="ires"></div>
    <a class="btn-grande prefeitura" href="#/prefeitura/iptu/areas">${ic("pin")}<span class="tx">Quanto vale o m² do IPTU em cada área da cidade<small>Ranking das 851 áreas, das mais caras às mais baratas, e o aumento barrado em 2026</small></span>›</a>
    <h2>Por que o seu carnê pode vir diferente</h2>
    <ul class="metodo">
      <li><b>Redução para casas pequenas:</b> imóveis residenciais pequenos em algumas regiões da cidade têm redução no IPTU (Lei 12.196/2010). Pelo manual da Prefeitura, ela pode chegar a 80% para casas de até 79 m² nas regiões do grupo D. A calculadora não aplica essa redução, porque ela depende da região e da área do imóvel.</li>
      <li><b>Isenções:</b> há isenções previstas em lei, por exemplo para quem recebe o BPC e tem um único imóvel residencial. Quem tem isenção não paga.</li>
      <li><b>Taxa do lixo (TCRS):</b> valor de referência de 2026 vezes o número de coletas por semana, limitado a 1,5 vez o IPTU. A calculadora usa esse limite.</li>
      <li><b>Iluminação pública (CIPS):</b> para imóvel construído, vem na conta de luz, não no carnê.</li>
      <li><b>Prazos de 2026:</b> o desconto de 10% à vista valia até 02/02/2026. O parcelamento é em até 10 vezes, com a 1ª parcela em 20/03/2026.</li>
    </ul>
    <p class="sub fonte-linha">Fonte: <a href="${IPTU_FONTE}" target="_blank" rel="noopener">Manual IPTU/TCRS/CIPS 2026, Secretaria da Fazenda da Prefeitura</a>. A conta é uma estimativa; o valor oficial é o do carnê.</p>`;
  const ler = t => { const x = String(t || "").replace(/[^\d,\.]/g, ""); if (!x) return 0; const n = x.includes(",") ? x.replace(/\./g, "").replace(",", ".") : (/\.\d{3}($|\.)/.test(x) ? x.replace(/\./g, "") : x); return parseFloat(n) || 0; };
  const calc = () => {
    const vv = ler(document.getElementById("iv").value), tp = document.getElementById("it").value;
    const lote = tp.startsWith("lote");
    document.getElementById("ic-lixo").hidden = lote;
    const out = document.getElementById("ires");
    if (!vv) { out.innerHTML = ""; return; }
    const faixa = IPTU_TAB[tp].find(([lim]) => vv <= lim), aliq = faixa[1];
    const iptu = vv * aliq;
    const col = lote ? 0 : +document.getElementById("ic").value;
    let tcrs = col ? TCRS_REF[tp === "res" ? "res" : "nres"] * col : 0;
    const limitado = tcrs > 1.5 * iptu;
    if (limitado) tcrs = 1.5 * iptu;
    const total = iptu + tcrs;
    let onde = "";
    if (R && anoG) {
      const A = R.anos[anoG], tot = A.total.p || 1;
      const top = [...A.secretarias].sort((a, b) => b.p - a.p).slice(0, 6);
      const resto = tot - top.reduce((x, y) => x + y.p, 0);
      onde = `<h2>Se o seu IPTU fosse dividido como a Prefeitura gastou em ${anoG}</h2>
        <p class="sub">A Prefeitura junta o IPTU com os outros impostos e repasses e gasta tudo junto. Esta divisão mostra a proporção real dos gastos pagos em ${anoG}.</p>
        ${top.map(x => `<div class="linha"><span class="nm">${esc(secNome(x.nome))}<div class="barra-p" style="width:${Math.round(100 * x.p / tot)}%"></div></span><span class="vl">${reais(iptu * x.p / tot, false)}</span></div>`).join("")}
        <div class="linha"><span class="nm">Todas as outras secretarias e órgãos</span><span class="vl">${reais(iptu * resto / tot, false)}</span></div>`;
    }
    const iptuCidade = REC && REC.contas && REC.contas.IPTU ? REC.contas.IPTU.total_12m : 0;
    out.innerHTML = `
      <div class="iptu-res">
        <div class="ir-linha"><span>IPTU (${pct(aliq)} do valor venal)</span><b>${reais(iptu, false)}</b></div>
        ${tcrs ? `<div class="ir-linha"><span>Taxa do lixo (${col} coletas por semana${limitado ? ", limitada a 1,5 vez o IPTU" : ""})</span><b>${reais(tcrs, false)}</b></div>` : ""}
        <div class="ir-linha total"><span>Total no ano</span><b>${reais(total, false)}</b></div>
        <div class="ir-linha"><span>À vista, com 10% de desconto</span><b>${reais(total * .9, false)}</b></div>
        <div class="ir-linha"><span>Em 10 parcelas de</span><b>${reais(total / 10, false)}</b></div>
        <p class="sub">Pagando à vista você economiza ${reais(total * .1, false)}. Em 2026 o desconto valia para quem pagou até 02/02.</p>
      </div>
      ${iptuCidade ? `<p>Somando todos os imóveis, a cidade pagou <b>${reais(iptuCidade)}</b> de IPTU nos últimos 12 meses. Veja no <a href="#/prefeitura/impostometro">Impostômetro</a>.</p>` : ""}
      ${onde}`;
  };
  ["iv", "it", "ic"].forEach(id => { const el = document.getElementById(id); el.oninput = calc; el.onchange = calc; });
  calc();
}


// ---------- Valor do m² do IPTU por área isótima ----------
// Decreto nº 17.618/2025 (revogado em janeiro de 2026): valores propostos para 17 áreas.
const DECRETO_17618 = {RE072: 461.88, RE156: 461.88, RE206: 334.45, RE208: 334.45, RE373: 899.23, RE411: 355.09, RE570: 461.88, RE584: 461.88, RE610: 461.88, RE637: 332.26, RE639: 223.28, RE649: 258.88, RE650: 195.65, RE658: 219.58, RE671: 476.28, RE749: 363.46, RE751: 363.46};
let IPTU_AREAS = null;
async function pgIptuAreas(busca) {
  if (!IPTU_AREAS) IPTU_AREAS = await fetch("dados/prefeitura/iptu_areas.json").then(r => r.ok ? r.json() : null).catch(() => null);
  const D = IPTU_AREAS;
  if (!D) { app.innerHTML = "<h1>Valor do m² do IPTU</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  const A = D.areas, por = Object.fromEntries(A.map(a => [a.cod, a]));
  const vals = A.map(a => a.iptu).sort((x, y) => x - y), med = vals[Math.floor(vals.length / 2)];
  const r2 = v => reais(v, false);
  const GRP = {A: "sem redução", B: "sem redução", C: "redução para casas pequenas", D: "maiores reduções para casas pequenas"};
  const linhaA = (a, i) => `<div class="linha"><span class="nm"><b>${i != null ? i + 1 + "º · " : ""}${esc(a.cod)}</b>${a.descricao ? `<small class="sub" style="display:block">${esc(a.descricao)}</small>` : ""}<small class="sub" style="display:block">Grupo ${esc(a.grupo || "?")}${a.itbi ? ` · ITBI: ${r2(a.itbi)} o m²` : ""}</small></span><span class="vl">${r2(a.iptu)}<small class="sub" style="display:block">o m²</small></span></div>`;
  const dec = Object.entries(DECRETO_17618).map(([c, v]) => ({c, v, a: por[c]})).filter(x => x.a).sort((x, y) => (y.v / y.a.iptu) - (x.v / x.a.iptu));
  app.innerHTML = `
    <h1>Quanto vale o m² do IPTU em Juiz de Fora</h1>
    <p class="sub">A alíquota do IPTU é a mesma na cidade toda: depende só do valor venal e do tipo do imóvel. O que muda de um lugar para outro é o <b>valor do metro quadrado do terreno</b>, fixado em lei para cada "área isótima" (um pedaço da cidade com imóveis parecidos). É isso que faz o IPTU de um bairro ser mais caro que o de outro.</p>
    <div class="faixa-nums">
      <div><b>${fmt(A.length)}</b><span>áreas isótimas</span></div>
      <div><b>${r2(vals[vals.length - 1])}</b><span>o m² mais caro</span></div>
      <div><b>${r2(med)}</b><span>o m² do meio da lista (mediana)</span></div>
      <div><b>${r2(vals[0])}</b><span>o m² mais barato</span></div>
    </div>
    <div class="calc"><label for="ab">Procure a sua área pelo código ou pelo valor do m²</label><input id="ab" placeholder="Ex.: RE239 ou 1.823,11" autocomplete="off" value="${esc(busca || "")}"><small class="sub">O valor do m² do terreno aparece no espelho do IPTU, o detalhamento do cálculo que a Prefeitura disponibiliza. Com ele (ou com o código da área, se constar) você acha a sua área.</small><div id="ar"></div></div>
    <h2>As 20 áreas com o m² mais caro</h2>
    ${A.slice(0, 20).map(linhaA).join("")}
    <h2>As 20 áreas com o m² mais barato</h2>
    ${A.slice(-20).reverse().map(a => linhaA(a)).join("")}
    <h2>O aumento barrado em 2026</h2>
    <p>No fim de 2025, o Decreto nº 17.618 aumentou o valor do m² de 17 áreas, em bairros como Cruzeiro de Santo Antônio, Parque Jardim da Serra, Salvaterra, Aeroporto, Novo Horizonte, Bom Pastor, Boa Vista, São Pedro, Serro Azul, Democrata, Santa Catarina e Recanto dos Lagos. A Justiça suspendeu o decreto em janeiro de 2026 e a Prefeitura o revogou. Compare o valor de 2025 com o que o decreto queria cobrar:</p>
    <table class="tab-equipe"><thead><tr><th>Área</th><th>m² em 2025</th><th>Decreto (2026)</th><th>Aumento sobre 2025 (inclui a inflação do ano)</th></tr></thead><tbody>
    ${dec.map(x => `<tr><td>${esc(x.c)}</td><td>${r2(x.a.iptu)}</td><td>${r2(x.v)}</td><td>${Math.round(100 * (x.v / x.a.iptu - 1))}%</td></tr>`).join("")}
    </tbody></table>
    <h2>Os grupos de redução</h2>
    <p>Cada área pertence a um grupo. Nos grupos C e D, casas pequenas têm redução no IPTU; no grupo D ela pode chegar a 80% para casas de até 79 m².</p>
    ${["A", "B", "C", "D"].map(g => `<div class="linha"><span class="nm">Grupo ${g}<small class="sub" style="display:block">${GRP[g]}</small></span><span class="vl">${fmt(D.grupos[g] || 0)} áreas</span></div>`).join("")}
    <h2>O que falta</h2>
    <ul class="metodo">
      <li><b>Nome dos bairros:</b> a lei traz só o código de cada área, sem dizer a que bairro pertence (só as áreas criadas no ano têm descrição). O Radar pediu à Prefeitura, pela Lei de Acesso à Informação, a relação de áreas e bairros e o IPTU arrecadado por bairro.</li>
      <li><b>Valores de 2026:</b> os valores mostrados são os de 2025 (Lei nº 15.039/2024). Para 2026 a lei manteve as áreas e corrigiu todos os valores pela inflação (IPCA), a mesma correção para todas, então a ordem do ranking não muda.</li>
      <li><b>ITBI:</b> o imposto pago na compra de um imóvel usa outra tabela de m², mostrada junto.</li>
    </ul>
    <p class="sub fonte-linha">Fonte: <a href="${esc(D.fonte)}" target="_blank" rel="noopener">${esc(D.lei)}</a>, Anexos I, IV a IX (<a href="${esc(D.anexo)}" target="_blank" rel="noopener">PDF oficial</a>); <a href="https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=137992" target="_blank" rel="noopener">Decreto nº 17.618/2025</a>.</p>`;
  const ab = document.getElementById("ab"), ar = document.getElementById("ar");
  const procura = () => {
    const q = ab.value.trim().toUpperCase().replace(/\s/g, "");
    if (!q) { ar.innerHTML = ""; return; }
    if (/^[\d.,]+$/.test(q)) {
      const v = parseFloat(q.includes(",") ? q.replace(/\./g, "").replace(",", ".") : q);
      const iguais = A.filter(a => Math.abs(a.iptu - v) < 0.01);
      ar.innerHTML = iguais.length ? `<p class="sub">${fmt(iguais.length)} ${iguais.length === 1 ? "área tem" : "áreas têm"} esse valor de m²:</p>` + iguais.slice(0, 12).map(a => linhaA(a, A.indexOf(a))).join("") : '<p class="sub">Nenhuma área com esse valor exato em 2025. Os valores de 2026 têm a correção da inflação; tente o código da área.</p>';
      return;
    }
    const i = A.findIndex(a => a.cod === q);
    if (i < 0) { const parc = A.filter(a => a.cod.startsWith(q)).slice(0, 8); ar.innerHTML = parc.length ? parc.map(a => linhaA(a, A.indexOf(a))).join("") : '<p class="sub">Código não encontrado. Confira no espelho do IPTU.</p>'; return; }
    const a = A[i];
    ar.innerHTML = `${linhaA(a, i)}<p>É a <b>${i + 1}ª</b> mais cara de ${fmt(A.length)} áreas. O m² dela vale ${a.iptu >= med ? `${(a.iptu / med).toLocaleString("pt-BR", {maximumFractionDigits: 1})} vezes o do meio da lista` : `${Math.round(100 * a.iptu / med)}% do valor do meio da lista`}.${DECRETO_17618[a.cod] ? ` Esta área estava no decreto revogado, que queria levar o m² para ${r2(DECRETO_17618[a.cod])}.` : ""}</p>`;
  };
  ab.oninput = procura;
  procura();
}

// ---------- Temas quentes: chuvas, empréstimos e hospitais ----------
const TEMAS_PREF = {};
async function temaPref(nome) {
  if (!(nome in TEMAS_PREF)) TEMAS_PREF[nome] = await fetch(`dados/prefeitura/${nome}.json`).then(r => r.ok ? r.json() : null).catch(() => null);
  return TEMAS_PREF[nome];
}
const pctTx = (a, b) => b ? `${Math.round(100 * a / b)}%` : "";
const atoLink = (D, a) => `<a href="${D.link_ato}${a.id}" target="_blank" rel="noopener">ver no Diário Oficial</a>`;
const barra2 = (pago, total) => `<span class="tp-barra" title="${pctTx(pago, total)} pago"><i style="width:${total ? Math.min(100, 100 * pago / total) : 0}%"></i></span>`;
const NOTA_EMPENHO = `<b>Empenhado</b> é o dinheiro que a Prefeitura reservou no orçamento para aquela despesa. <b>Pago</b> é o que já saiu do caixa. A diferença inclui obras e serviços que ainda vão ser feitos, então não quer dizer, sozinha, que há atraso.`;
const atasLink = (texto, mes) => `<a href="#/quente${mes ? "/" + mes : ""}">${texto}</a>`;

async function pgChuvas() {
  const D = await temaPref("chuvas");
  if (!D) { app.innerHTML = "<h1>O dinheiro das chuvas</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  const tot = D.categorias.reduce((s, c) => s + c.e, 0), pago = D.categorias.reduce((s, c) => s + c.p, 0);
  const mx = Math.max(...D.meses.map(m => m.e), 1);
  const formaTot = D.forma.reduce((s, f) => s + f.e, 0);
  app.innerHTML = `
    <h1>O dinheiro das chuvas</h1>
    <p class="sub">Quanto a Prefeitura reservou e gastou desde a situação de emergência de dezembro de 2025 e a calamidade de fevereiro de 2026: ajuda às famílias, limpeza, demolições em área de risco e obras de encostas e drenagem.</p>
    <div class="faixa-nums">
      <div><b>${reais(tot)}</b><span>empenhados (reservados) desde ${dataBR(D.desde)}</span></div>
      <div><b>${reais(pago)}</b><span>já pagos (${pctTx(pago, tot)})</span></div>
      <div><b>${reais(D.creditos_extraordinarios.total)}</b><span>em ${fmt(D.creditos_extraordinarios.n)} créditos extraordinários abertos por decreto desde dezembro de 2025</span></div>
    </div>
    <p class="sub">${NOTA_EMPENHO}</p>
    <h2>Em que o dinheiro foi usado</h2>
    ${D.categorias.map(c => `<div class="tp-linha"><div class="tp-tit"><b>${esc(c.nome)}</b><span>${reais(c.e)} empenhados · ${reais(c.p)} pagos · ${fmt(c.n)} empenhos</span></div>${barra2(c.p, c.e)}</div>`).join("")}
    ${(D.secretarias || []).length ? `<details class="tp-det"><summary>Por órgão da Prefeitura</summary>${D.secretarias.map(s => `<div class="linha"><span class="nm">${esc(secNome(s.nome))}</span><span class="vl">${reais(s.e)}<small class="sub"> · pago ${reais(s.p)}</small></span></div>`).join("")}</details>` : ""}
    ${D.pessoas_fisicas.n ? `<p class="sub">Inclui ${reais(D.pessoas_fisicas.e)} em auxílios pagos diretamente a pessoas (como o Auxílio Calamidade JF), mostrados só somados, sem nomes.</p>` : ""}
    <h2>Mês a mês</h2>
    <p class="sub">Pelo mês em que a despesa foi empenhada. A barra clara é o empenhado; a escura, o que desses empenhos já foi pago.</p>
    <div class="tp-meses">${D.meses.map(m => `<div class="tp-mes"><span class="tp-col" title="${reais(m.e)} empenhados, ${reais(m.p)} pagos"><i class="e" style="height:${100 * m.e / mx}%"></i><i class="p" style="height:${100 * m.p / mx}%"></i></span><small>${NOMES_MES[+m.m.slice(5) - 1]}<br>${m.m.slice(2, 4)}</small></div>`).join("")}</div>
    <h2>Como as empresas foram contratadas</h2>
    <p class="sub">Segundo o texto de cada empenho. Em calamidade, a lei permite contratar sem licitação para agir rápido, mas a contratação continua tendo de ser justificada e publicada.</p>
    ${D.forma.map(f => `<div class="tp-linha"><div class="tp-tit"><b>${esc(f.nome)}</b><span>${reais(f.e)} · ${fmt(f.n)} empenhos (${pctTx(f.e, formaTot)})</span></div>${barra2(f.e, formaTot)}</div>`).join("")}
    <h2>Empresas que mais receberam reservas</h2>
    <p class="sub">${fmt(D.n_fornecedores)} empresas no total. Toque para ver todos os gastos da empresa com a Prefeitura.</p>
    <table class="tab-equipe tp-tab"><thead><tr><th>Empresa</th><th>Empenhado</th><th>Pago</th></tr></thead><tbody>
      ${D.fornecedores.slice(0, 20).map(f => `<tr><td><a href="#/prefeitura/empresa/${D.dados_ate.slice(0, 4)}/${f.cnpj}">${esc(f.nome)}</a><small class="sub"> ${esc(f.cats.join(" e ").toLowerCase())}</small></td><td>${reais(f.e)}</td><td>${reais(f.p)}</td></tr>`).join("")}
    </tbody></table>
    <h2>As maiores despesas, uma a uma</h2>
    <div id="ch-itens"></div><button class="btn-ag sec at-mais" id="ch-mais" type="button">Mostrar mais</button>
    <h2>Linha do tempo no Diário Oficial</h2>
    ${D.marcos.filter(a => !/^ERRATA/i.test(a.x)).map(a => `<div class="ag-item fala"><div class="ag-tx"><small class="sub">${dataBR(a.d)} · ${esc(a.tipo)}</small><p>${esc(a.x)}</p><div class="ag-bt">${atoLink(D, a)}</div></div></div>`).join("")}
    <details class="tp-det"><summary>Os ${fmt(D.creditos_extraordinarios.n)} créditos extraordinários (${reais(D.creditos_extraordinarios.total)})</summary>
      <p class="sub">Crédito extraordinário é dinheiro que a prefeita coloca no orçamento por decreto, sem passar antes pela Câmara, permitido só para despesas urgentes e imprevisíveis, como uma calamidade.</p>
      ${D.creditos_extraordinarios.atos.map(a => `<div class="linha"><span class="nm">${dataBR(a.d)} · ${esc(a.x.split(" - ")[0].split(". ")[0])} ${atoLink(D, a)}</span><span class="vl">${a.v ? reais(a.v) : ""}</span></div>`).join("")}
    </details>
    <p>O que os vereadores disseram sobre as chuvas: ${atasLink("veja o Assunto do mês", "2026-03")}.</p>
    <p class="sub fonte-linha">Fontes: arquivos de despesas do ${fonteLink("Portal da Transparência da Prefeitura")} (dados até ${dataBR(D.dados_ate)}) e Diário Oficial do Município. Entram as despesas desde ${dataBR(D.desde)} do Fundo Municipal de Calamidade Pública e as que citam a calamidade, as chuvas, famílias desabrigadas ou áreas de risco no texto do empenho, além das obras de encostas e drenagem da Secretaria de Obras. A separação é feita por computador a partir desses textos e pode deixar de fora alguma despesa que não cite o motivo. Mostra o que foi reservado e pago, não se a obra ou o serviço foi bem feito: isso merece uma pergunta à Prefeitura.</p>`;
  let n = 0;
  const box = document.getElementById("ch-itens"), btn = document.getElementById("ch-mais");
  const mais = () => {
    box.insertAdjacentHTML("beforeend", D.itens.slice(n, n + 15).map(i => `<div class="alerta-card"><div class="ac-topo"><span class="ac-tipo">${esc(i.cat)} · ${dataBR(i.d)}</span><span class="ac-valor">${reais(i.e)}</span></div>
      <b class="ac-nome"><a href="#/prefeitura/empresa/${i.d.slice(0, 4)}/${i.cnpj}">${esc(i.cred)}</a></b><small class="sub">${esc(secNome(i.sec))} · pago até agora: ${reais(i.p)}${numEmp(i.num) ? " · empenho " + esc(numEmp(i.num)) : ""}</small>
      <p>${esc(i.h)}</p></div>`).join(""));
    n += 15; btn.style.display = n < D.itens.length ? "block" : "none";
  };
  btn.onclick = mais; mais();
}

async function pgEmprestimos() {
  const D = await temaPref("emprestimos");
  if (!D) { app.innerHTML = "<h1>Empréstimos da Prefeitura</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  const L = D.limite || {}, DV = D.divida || {};
  const bancos = r => /caixa|banco|bndes|bdmg|desenvolvimento/i.test(r.credor);
  const anoAtual = Object.keys(D.servico || {}).sort().pop();
  const tabServ = ano => {
    const linhas = (D.servico[ano] || []).filter(r => r.juros_p + r.amort_p > 0 || r.juros_e + r.amort_e > 0);
    const grupo = (tit, ls) => ls.length ? `<tr class="tp-grupo"><td colspan="3">${tit}</td></tr>` + ls.map(r => `<tr><td>${esc(r.credor === "Outros" ? "Credor não identificado no arquivo" : r.credor)}</td><td>${reais(r.juros_p)}</td><td>${reais(r.amort_p)}</td></tr>`).join("") : "";
    return `<table class="tab-equipe tp-tab"><thead><tr><th>A quem</th><th>Juros pagos</th><th>Amortização paga</th></tr></thead><tbody>
      ${grupo("Bancos (empréstimos)", linhas.filter(bancos))}${grupo("Parcelamentos e outras dívidas", linhas.filter(r => !bancos(r)))}</tbody></table>`;
  };
  const bancosAno = ano => (D.servico[ano] || []).filter(bancos).reduce((s, r) => s + r.juros_p + r.amort_p, 0);
  app.innerHTML = `
    <h1>Empréstimos da Prefeitura</h1>
    <p class="sub">Quanto a Prefeitura pegou emprestado, quanto a Câmara autorizou, quanto custa pagar e se está dentro do limite da lei.</p>
    <div class="faixa-nums">
      ${D.entradas.map(e => `<div><b>${reais(e.recebido)}</b><span>de empréstimos entraram em ${e.ano}${e.ate_mes < 12 ? ` (até ${NOMES_MES[e.ate_mes - 1]})` : ""}, de ${reais(e.previsto)} previstos no orçamento</span></div>`).join("")}
      ${anoAtual ? `<div><b>${reais(bancosAno(anoAtual))}</b><span>pagos aos bancos em ${anoAtual} (juros e amortização)</span></div>` : ""}
    </div>
    ${L.pct != null ? `<h2>Está dentro do limite?</h2>
    <div class="tp-linha"><div class="tp-tit"><b>${String(L.pct).replace(".", ",")}% da receita corrente líquida</b><span>em empréstimos contratados em ${L.ano} (até o ${L.quadrimestre}º quadrimestre). O limite do Senado é ${L.limite_pct}% por ano.</span></div>${barra2(L.pct, L.limite_pct)}</div>
    <p class="sub">Receita corrente líquida (RCL) é, de forma simples, quanto a Prefeitura arrecada para o dia a dia em 12 meses: ${reais(L.rcl)}.</p>` : ""}
    ${DV.dc != null ? `<p>A dívida consolidada da Prefeitura era de <b>${reais(DV.dc)}</b> no ${DV.quadrimestre}º quadrimestre de ${DV.ano}. Descontado o dinheiro em caixa, a dívida líquida ficou em <b>${reais(DV.dcl)}</b>${DV.dcl_pct != null ? ` (${String(DV.dcl_pct).replace(".", ",")}% da RCL; o limite legal para municípios é 120%)` : ""}.</p>` : ""}
    <h2>O que a Câmara autorizou</h2>
    <p class="sub">Todo empréstimo precisa de uma lei aprovada pela Câmara. Depois, um decreto define o valor e o banco, e o contrato é publicado. Os vereadores discutiram esses projetos nas reuniões: ${atasLink("veja o Assunto do mês", "2026-07")}.</p>
    ${D.leis.concat(D.contratos).sort((a, b) => a.d < b.d ? 1 : -1).map(a => `<div class="ag-item fala"><div class="ag-tx"><small class="sub">${dataBR(a.d)} · ${esc(a.tipo)}${a.v ? " · " + reais(a.v) : ""}</small><p>${esc(a.x)}</p><div class="ag-bt">${atoLink(D, a)}</div></div></div>`).join("")}
    <h2>Quanto custa pagar</h2>
    ${Object.keys(D.servico).sort().reverse().map(ano => `<h3>${ano}${ano === anoAtual ? " (até agora)" : ""}</h3>${tabServ(ano)}`).join("")}
    <p class="sub">Amortização é a parte que abate o valor emprestado; juros são o custo do empréstimo. Parcelamentos são dívidas antigas negociadas, como as com o fundo de previdência dos servidores (JF Previdência) e com a Receita Federal.</p>
    <p class="sub fonte-linha">Fontes: Tesouro Nacional (Siconfi), Relatório Resumido da Execução Orçamentária, Anexo 1, e Relatório de Gestão Fiscal, Anexos 2 e 4, enviados pela própria Prefeitura; Diário Oficial do Município; arquivos de despesas do ${fonteLink("Portal da Transparência")} (dados até ${dataBR(D.dados_ate)}). O Radar não consegue ligar cada real emprestado a cada obra, porque os arquivos públicos não trazem a fonte do dinheiro de cada despesa.</p>`;
}

async function pgHospitais(ano) {
  const D = await temaPref("hospitais");
  if (!D) { app.innerHTML = "<h1>Hospitais</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  const anos = Object.keys(D.anos).sort();
  ano = anos.includes(ano) ? ano : anos[anos.length - 1];
  const L = D.anos[ano], te = L.reduce((s, h) => s + h.e, 0), tp = L.reduce((s, h) => s + h.p, 0);
  const temL = L.some(h => h.l != null);
  app.innerHTML = `
    <h1>Quanto a Prefeitura paga aos hospitais</h1>
    <p class="sub">Os hospitais que atendem pelo SUS em Juiz de Fora recebem da Prefeitura pelo serviço prestado, com dinheiro do Ministério da Saúde, do Estado e do próprio Município.</p>
    <div class="anos">${anos.map(a => `<button class="${a === ano ? "on" : ""}" onclick="location.hash='#/prefeitura/hospitais/${a}'">${a}</button>`).join("")}</div>
    <div class="faixa-nums">
      <div><b>${reais(te)}</b><span>empenhados para ${fmt(L.length)} hospitais em ${ano}</span></div>
      <div><b>${reais(tp)}</b><span>já pagos (${pctTx(tp, te)})</span></div>
      <div><b>${reais(Math.max(0, te - tp))}</b><span>reservados e ainda não pagos</span></div>
    </div>
    <p class="sub">${NOTA_EMPENHO}${ano === anos[anos.length - 1] ? " O ano ainda não terminou, e parte do valor reservado é para meses que ainda vão chegar." : ""}${temL ? " Quando a Prefeitura informa, mostramos também o valor já liquidado (serviço prestado e conferido) que ainda não foi pago: esse é o sinal de conta em aberto." : ""}</p>
    ${L.map(h => `<div class="tp-linha"><div class="tp-tit"><b><a href="#/prefeitura/empresa/${ano}/${h.cnpj}">${esc(h.nome)}</a></b>
      <span>${reais(h.e)} empenhados · ${reais(h.p)} pagos (${pctTx(h.p, h.e)})${h.l != null && h.l - h.p > 1 ? ` · <b>${reais(h.l - h.p)} liquidados e não pagos</b>` : ""}</span></div>${barra2(h.p, h.e)}</div>`).join("")}
    <p class="sub">Às vezes o pago passa do empenhado no ano: são contas de anos anteriores pagas agora.</p>
    ${D.convenios.length ? `<h2>Contratos e convênios publicados</h2>
    <p class="sub">Os mais recentes no Diário Oficial envolvendo hospitais.</p>
    ${D.convenios.slice(0, 12).map(a => `<div class="ag-item fala"><div class="ag-tx"><small class="sub">${dataBR(a.d)} · ${esc(a.tipo)}</small><p>${esc(a.x)}</p><div class="ag-bt">${atoLink(D, a)}</div></div></div>`).join("")}` : ""}
    <p>Hospitais e o plano de saúde dos servidores estão entre os assuntos que mais voltam às reuniões da Câmara: ${atasLink("veja o Assunto do mês", "")}.</p>
    <p class="sub fonte-linha">Fontes: arquivos de despesas do ${fonteLink("Portal da Transparência da Prefeitura")} (dados até ${dataBR(D.dados_ate)}), despesas da área da Saúde com hospitais, santas casas, maternidades e institutos de tratamento; e Diário Oficial do Município. Um mesmo hospital pode aparecer duas vezes quando tem mais de um CNPJ.</p>`;
}

// Quadro do limite de 2026 e do atraso do salário de novembro (Lei 15.527/2026). Conferido em 26/12/2026; null esconde o quadro.
const QUADRO_FOLHA = {
  ano: "2026",
  despesa: 4766374160.17,  // despesa total do art. 1º da Lei 15.300/2025: é sobre ela que a lei calcula o limite
  limite_antigo: 20, limite: 30,
  loa: "https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=138060",
  lei: "https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=148551",
  pauta30: "https://www.camarajf.mg.gov.br/sal/ordemdodia.php?cod=5192",
  pauta01: "https://www.camarajf.mg.gov.br/sal/ordemdodia.php?cod=5195",
  fontes: [["https://www.pjf.mg.gov.br/noticias/view.php?modo=link2&idnoticia2=90093", "nota da Prefeitura, 01/12"], ["https://www.acessa.com/cidade/2026/12/345284-camara-nega-relacao-entre-projeto-orcamentario-e-atraso-nos-salarios-dos-servidores-de-juiz-de-fora.html", "resposta da Câmara (Acessa.com, 01/12)"], ["https://tribunademinas.com.br/noticias/politica/02-12-2026/apos-impasse-camara-aprova-projetos-e-pjf-realiza-pagamento-de-servidores.html", "pagamento feito em 02/12 (Tribuna de Minas)"]],
};

function quadroFolha(A, ano, D) {
  const Q = QUADRO_FOLHA;
  if (!Q || ano !== Q.ano || !A.por_tipo || !A.por_tipo.suplementar) return "";
  const sup = A.por_tipo.suplementar[1], pct = 100 * sup / Q.despesa;
  const n1 = v => v.toLocaleString("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const ult = (D.recentes || []).filter(x => x.tipo === "suplementar" && x.d.startsWith(ano)).sort((a, b) => b.d.localeCompare(a.d) || b.id - a.id)[0];
  const fora = (u, x) => `<a href="${u}" target="_blank" rel="noopener">${x}</a>`;
  return `
    <div class="aviso-forte" style="margin:16px 0">
      <h2 style="margin-top:0">Quanto a prefeita já mudou por decreto</h2>
      <p>A lei do orçamento deixa a prefeita reforçar despesas por decreto, até um limite. Em 2026 ele era de ${Q.limite_antigo}% da despesa total (${fora(Q.loa, "Lei 15.300/2025")}, art. 4º). Em 1º de dezembro, subiu para ${Q.limite}% (${fora(Q.lei, "Lei 15.527/2026")}).</p>
      <p><b>Pela conta do Radar, já foram usados cerca de ${n1(pct)}%</b>: ${reais(sup)} em créditos suplementares, de uma despesa total de ${reais(Q.despesa)}.${ult ? ` O último decreto é o ${esc(ult.num)}, de ${dataBR(ult.d)}.` : ""} É uma estimativa: a lei tira algumas mudanças dessa conta, e o Radar soma todas.</p>
      <p><b>O aumento do limite tem regras.</b> Os 10 pontos a mais só podem ir para salários e encargos, educação, saúde, assistência social, reconstrução da cidade, defesa civil, limpeza urbana, decisões da Justiça, emendas parlamentares e subsídio do ônibus. A lei também proíbe usar essa folga para tirar dinheiro da previdência dos servidores e gastar em outra coisa.</p>
      <p><b>O atraso dos salários de novembro.</b> A Prefeitura não pagou no dia 1º de dezembro e disse que dependia dessa votação. A Câmara negou ser responsável pelo atraso e disse que o projeto não tratava da folha. O tema estava na ${fora(Q.pauta30, "pauta de 30 de novembro")}, foi aprovado na noite de ${fora(Q.pauta01, "1º de dezembro")} e os salários foram pagos no dia 2.</p>
      <p><b>O alerta já tinha sido feito.</b> Em 22 de outubro e 17 de novembro, pedidos de informação da vereadora <a href="#/v/42">Roberta Lopes (PL)</a>, aprovados na Câmara, perguntaram à Prefeitura se havia dinheiro para a folha até dezembro e para o 13º, por causa dos decretos que, em pouco mais de um mês, retiraram R$ 88,4 milhões das dotações que pagam os salários da Saúde. Em 28 de outubro, o Decreto nº 18.051 proibiu novas despesas não obrigatórias para ajustar os gastos ao dinheiro em caixa.</p>
      <p class="sub" style="margin-bottom:0">Fontes: leis e decretos do Diário Oficial, pautas da Câmara e ${Q.fontes.map(([u, x]) => fora(u, esc(x))).join(", ")}.</p>
    </div>`;
}

// ---------- Empregos com carteira em JF (Novo CAGED) ----------
async function pgEmpregos(anoSet) {
  const D = await temaPref("empregos");
  if (!D || !D.anual) { app.innerHTML = "<h1>Empregos em Juiz de Fora</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  const MX = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const n = v => v.toLocaleString("pt-BR");
  const sn = v => (v > 0 ? "+" : v < 0 ? "−" : "") + n(Math.abs(v));
  const [ua, um] = D.ate.split("-").map(Number);
  const periodo = um === 12 ? "o ano todo" : `janeiro a ${MX[um - 1]}`;
  const atual = D.anual.find(a => a.ano === ua), ant = D.anual.find(a => a.ano === ua - 1);
  const mp = D.mesmo_periodo, mpA = mp.find(x => x.ano === ua), mpB = mp.find(x => x.ano === ua - 1);
  const piores = mp.filter(x => x.ano < ua && x.saldo <= mpA.saldo).map(x => x.ano);
  const mxA = Math.max(...D.anual.map(a => Math.abs(a.saldo)), 1);
  const [sa, sm] = (D.setores_ate || D.ate).split("-").map(Number);  // setores e salário vêm dos microdados, que chegam com atraso
  const ult3 = D.mensal.slice(-3), soma3 = ult3.reduce((t, m) => t + m.saldo, 0);
  const linhaAno = a => `<div class="tp-linha"><div class="tp-tit"><b>${a.ano}${a.meses < 12 ? ` <small>(${a.meses === 1 ? "janeiro" : "jan a " + NOMES_MES[a.meses - 1].toLowerCase().slice(0, 3)})</small>` : ""}</b><span>${sn(a.saldo)} vagas${a.sal_adm ? ` · salário de entrada ${reais(a.sal_adm)}${a.ano === sa && sm && sm < 12 ? ` <small>(jan a ${NOMES_MES[sm - 1]})</small>` : ""}` : ""}</span></div><span class="tp-barra${a.saldo < 0 ? " neg" : ""}"><i style="width:${100 * Math.abs(a.saldo) / mxA}%"></i></span></div>`;
  // gráfico mês a mês dos últimos 28 meses, com barras para cima (mais vagas) e para baixo (menos vagas)
  const M = D.mensal.slice(-28), mxM = Math.max(...M.map(m => Math.abs(m.saldo)), 1), W = 100 / M.length;
  const svg = `<svg viewBox="0 0 100 60" preserveAspectRatio="none" style="width:100%;height:180px;display:block" role="img" aria-label="Saldo de vagas mês a mês">
    <line x1="0" y1="30" x2="100" y2="30" stroke="#c9ced6" stroke-width=".3"/>
    ${M.map((m, i) => { const h = 28 * Math.abs(m.saldo) / mxM; return `<rect x="${i * W + W * .15}" width="${W * .7}" y="${m.saldo >= 0 ? 30 - h : 30}" height="${Math.max(h, .3)}" fill="${m.saldo >= 0 ? "#0f6b4b" : "#c0392b"}"><title>${MX[m.mes - 1]} de ${m.ano}: ${sn(m.saldo)} vagas</title></rect>`; }).join("")}
  </svg>
  <div style="display:flex;justify-content:space-between" class="sub"><small>${NOMES_MES[M[0].mes - 1]}/${String(M[0].ano).slice(2)}</small><small>${NOMES_MES[M[M.length - 1].mes - 1]}/${String(M[M.length - 1].ano).slice(2)}</small></div>`;
  const anosSet = Object.keys(D.setores).sort();
  const aS = anosSet.includes(anoSet) ? anoSet : anosSet[anosSet.length - 1];
  const S = D.setores[aS].filter(s => s.saldo !== 0), mxS = Math.max(...S.map(s => Math.abs(s.saldo)), 1);
  const linhaS = s => `<div class="tp-linha"><div class="tp-tit"><b>${esc(s.nome)}</b><span>${sn(s.saldo)}${s.sal_adm ? ` · entrada ${reais(s.sal_adm)}` : ""}</span></div><span class="tp-barra${s.saldo < 0 ? " neg" : ""}"><i style="width:${100 * Math.abs(s.saldo) / mxS}%"></i></span></div>`;
  app.innerHTML = `
    <h1>Empregos com carteira em Juiz de Fora</h1>
    <p class="sub">Todo mês, as empresas informam ao Ministério do Trabalho quem contrataram e quem desligaram (o Novo CAGED). A diferença entre contratações e desligamentos é o <b>saldo</b>: quantas vagas com carteira assinada a cidade ganhou ou perdeu. Não entram servidores estatutários, autônomos nem quem trabalha sem carteira.</p>
    <div class="faixa-nums">
      <div><b>${sn(mpA.saldo)}</b><span>vagas de ${periodo} de ${ua}</span></div>
      ${mpB ? `<div><b>${sn(mpB.saldo)}</b><span>no mesmo período de ${ua - 1}</span></div>` : ""}
      ${ant ? `<div><b>${sn(ant.saldo)}</b><span>vagas em ${ant.ano}, o ano inteiro</span></div>` : ""}
    </div>
    ${mpB && mpA.saldo < mpB.saldo ? `<div class="aviso-forte" style="margin:16px 0"><p style="margin:0"><b>${ua} está mais fraco que ${ua - 1}.</b> De ${periodo}, Juiz de Fora abriu ${n(mpA.saldo)} vagas com carteira a mais do que fechou, contra ${n(mpB.saldo)} no mesmo período de ${ua - 1}${mpB.saldo > 0 ? ` (${Math.round(100 * (1 - mpA.saldo / mpB.saldo))}% a menos)` : ""}. ${piores.length ? `Desde 2020, só ${piores.join(", ")} ${piores.length === 1 ? "foi" : "foram"} pior${piores.length === 1 ? "" : "es"} no mesmo período${piores.includes(2020) ? ", na pandemia" : ""}.` : ""} ${soma3 > 0 && ult3.every(m => m.saldo > 0) ? `O começo do ano foi o pior momento (${MX[0]} fechou com ${sn(D.mensal.find(m => m.ano === ua && m.mes === 1)?.saldo || 0)}); nos últimos três meses, de ${MX[ult3[0].mes - 1]} a ${MX[ult3[2].mes - 1]}, a cidade voltou a abrir vagas: ${sn(soma3)}.` : ""}</p></div>` : ""}
    <h2>Mês a mês</h2>
    <p class="sub">Barras verdes: a cidade ganhou vagas no mês. Vermelhas: perdeu. Dezembro costuma ser negativo, com o fim dos contratos temporários do comércio.</p>
    ${svg}
    <h2>Ano a ano</h2>
    ${D.anual.map(linhaAno).join("")}
    <p class="sub">Salário de entrada: média do salário de quem foi contratado no ano, sem correção pela inflação.</p>
    <h2>Quais setores ganharam e perderam vagas</h2>
    <div class="anos">${anosSet.map(a => `<button class="${a === aS ? "on" : ""}" onclick="location.hash='#/prefeitura/empregos/${a}'">${a}${+a === sa && sm < 12 ? ` (até ${NOMES_MES[sm - 1]})` : ""}</button>`).join("")}</div>
    ${+aS === sa && sm < 12 ? `<p class="sub">Os números por setor vêm dos microdados do CAGED, que ainda só chegam até ${MX[sm - 1]} de ${sa}. A tabela oficial do ministério por cidade não separa os setores.</p>` : ""}
    ${S.slice().sort((a, b) => b.saldo - a.saldo).map(linhaS).join("")}
    ${D.cidades && D.cidades.length ? `<h2>Juiz de Fora e outras cidades de Minas</h2>
    <p class="sub">Crescimento do número de empregos com carteira de ${periodo} de ${ua}, em relação ao que cada cidade tinha no começo do ano. O percentual permite comparar cidades de tamanhos diferentes.</p>
    ${(() => { const mxC = Math.max(...D.cidades.map(c => Math.abs(c.pct)), 1); return D.cidades.map(c => `<div class="tp-linha"><div class="tp-tit"><b>${c.cod === D.municipio.slice(0, 6) ? `<u>${esc(c.nome)}</u>` : esc(c.nome)}</b><span>${c.pct >= 0 ? "+" : "−"}${Math.abs(c.pct).toLocaleString("pt-BR", {maximumFractionDigits: 1})}% · ${sn(c.saldo)} vagas</span></div><span class="tp-barra${c.pct < 0 ? " neg" : ""}"><i style="width:${100 * Math.abs(c.pct) / mxC}%"></i></span></div>`).join(""); })()}` : ""}
    <div class="info" style="margin-top:16px">O emprego depende da economia do país e da região, não só da Prefeitura. Mas a Prefeitura pesa: contrata serviços terceirizados (limpeza, vigilância, apoio), paga obras e mantém a rede de saúde. Por isso vale olhar os setores de serviços administrativos, construção e saúde junto com os gastos da Prefeitura (veja <a href="#/prefeitura/creditos">Orçamento que muda</a>).</div>
    <p class="sub fonte-linha">Fonte: Novo CAGED, Ministério do Trabalho e Emprego. Mês a mês, ano a ano e comparação entre cidades: tabelas oficiais do ministério (série por município sem ajustes), com dados até ${MX[um - 1]} de ${ua}. Setores e salário de entrada: microdados organizados pela <a href="https://basedosdados.org" target="_blank" rel="noopener">Base dos Dados</a>, até ${MX[sm - 1]} de ${sa}. O ministério também divulga o acumulado "com ajustes", que inclui declarações entregues fora do prazo e por isso fica um pouco diferente. <a href="https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/acoes-e-programas/programas-projetos-acoes-obras-e-atividades/estatisticas-trabalho/novo-caged" target="_blank" rel="noopener">Página do Novo CAGED</a>.</p>`;
}

// ---------- Subsídio do transporte coletivo: pago x previsto na LOA 2027 (conferido em 08/12/2026) ----------
function pgSubsidioPrevisto() {
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const R2512 = "https://www.pjf.mg.gov.br/transparencia/despesas_publicas/mensal_consolidada/arquivos/pdf/2512.pdf";
  const R2611 = "https://www.pjf.mg.gov.br/transparencia/despesas_publicas/mensal_consolidada/arquivos/pdf/2611.pdf";
  const LOA = "https://www.camarajf.mg.gov.br/sal/proposicao.php?num=163866";
  const ANEXO = "https://www.camarajf.mg.gov.br/sal/textop.php?idt=308696";
  const MESES = [["Janeiro", 15000000], ["Fevereiro", 15000000], ["Março", 10000000], ["Abril", 9278500], ["Maio", 10721500], ["Junho", 5000000], ["Julho", 5000000], ["Agosto", 7300000], ["Setembro", 10000000], ["Outubro", 14000000]];
  const mxM = Math.max(...MESES.map(m => m[1]));
  const ANOS = [["2025", 134500000, "pago no ano"], ["2026", 101300000, "pago até novembro"], ["2027", 100000000.03, "previsto na proposta de orçamento"]];
  const mxA = Math.max(...ANOS.map(a => a[1]));
  app.innerHTML = `
    <h1>Subsídio ao transporte coletivo: quanto foi pago e quanto está previsto</h1>
    <p class="sub">A Prefeitura paga todo mês um subsídio para cobrir a parte do custo dos ônibus que a passagem não cobre. Esta página compara o que já foi pago em 2025 e 2026 com o que a proposta de orçamento de 2027 reserva para isso. Dados oficiais conferidos em 08/12/2026.</p>
    <div class="faixa-nums">
      <div><b>R$ 134,5 mi</b><span>pagos em 2025</span></div>
      <div><b>R$ 101,3 mi</b><span>pagos em 2026, até novembro</span></div>
      <div><b>R$ 100,0 mi</b><span>previstos para 2027 na proposta de orçamento (LOA)</span></div>
    </div>
    <div class="aviso-forte"><b>O valor previsto para 2027 é menor do que o já pago em 2026 antes do fim do ano.</b> Até novembro de 2026 a Prefeitura já tinha pago R$ 101,3 milhões; para o ano inteiro de 2027, a proposta enviada à Câmara reserva R$ 100,0 milhões.</div>

    <h2>Ano a ano</h2>
    ${ANOS.map(([a, v, s]) => `<div class="tp-linha"><div class="tp-tit"><b>${a}</b><span>${reais(v)} · ${s}</span></div><span class="tp-barra"><i style="width:${100 * v / mxA}%"></i></span></div>`).join("")}
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Ano</th><th>Valor</th><th>Situação</th><th>Fonte</th></tr></thead><tbody>
      <tr><td>2025</td><td>R$ 134.500.000,00</td><td>pago no ano</td><td>${lk(R2512, "Relatório de despesas até dezembro/2025")}</td></tr>
      <tr><td>2026</td><td>R$ 101.300.000,00</td><td>pago até novembro</td><td>${lk(R2611, "Relatório de despesas até novembro/2026")}</td></tr>
      <tr><td>2027</td><td>R$ 100.000.000,03</td><td>previsto na LOA</td><td>${lk(ANEXO, "Mensagem nº 4738/2026, Anexo VI")}</td></tr>
    </tbody></table></div>
    <ul>
      <li><b>2025:</b> R$ 128,0 milhões foram pagos pela ação de transporte coletivo, incluindo R$ 16,0 milhões pagos em janeiro como despesas de exercícios anteriores (DEA), isto é, subsídio de anos passados. Outros R$ 6,5 milhões foram pagos em novembro na ação "Segurança no Trânsito", lançados pela Secretaria de Mobilidade Urbana; desses, R$ 6.127.812,56 saíram da fonte "Recursos vinculados ao trânsito".</li>
      <li><b>2026:</b> quase tudo foi pago pela ação de transporte coletivo, mas os R$ 5,0 milhões de junho foram lançados na ação "Gestão Institucional".</li>
      <li><b>2027:</b> a proposta reserva os R$ 100,0 milhões em uma única ação, "Gestão de Transporte Coletivo".</li>
    </ul>

    <h2>Quem recebe</h2>
    <p>Os pagamentos são feitos à <b>Associação Profissional das Empresas de Transporte de Passageiros de Juiz de Fora</b> (CNPJ 19.002.476/0001-90), que repassa às empresas de ônibus.</p>

    <h2>Como o subsídio é classificado</h2>
    <p>O subsídio é lançado como <b>subvenção econômica em despesa de capital</b> (natureza 4.4.60.45), no grupo de <b>investimentos</b>. Foi assim nos pagamentos de 2025 e 2026 (os R$ 16,0 milhões de anos anteriores, em janeiro de 2025, aparecem como 4.4.60.92, despesas de exercícios anteriores) e é assim na proposta para 2027.</p>
    <p>Na LOA 2027, a despesa está na ação "Gestão de Transporte Coletivo" (código 26.453.0014.2156), do programa "Transporte para Todos", e os R$ 100,0 milhões vêm de recursos livres do Tesouro:</p>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Fonte</th><th>Valor previsto para 2027</th></tr></thead><tbody>
      <tr><td>1.500 (recursos não vinculados de impostos)</td><td>R$ 46.838.485,92</td></tr>
      <tr><td>1.501 (outros recursos não vinculados)</td><td>R$ 53.161.514,11</td></tr>
      <tr><td><b>Total</b></td><td><b>R$ 100.000.000,03</b></td></tr>
    </tbody></table></div>

    <h2>Pagamento com recursos de operação de crédito</h2>
    <p>Em 2026, um dos pagamentos foi feito com a fonte <b>"Recursos de Operações de Crédito"</b>, isto é, dinheiro de empréstimo:</p>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Empenho</th><th>Data do empenho</th><th>Pagamento</th><th>Valor</th><th>Fonte</th></tr></thead><tbody>
      <tr><td>2026NE00650</td><td>30/04/2026</td><td>07/05/2026</td><td>R$ 3.478.500,00</td><td>2754000000, Recursos de Operações de Crédito</td></tr>
    </tbody></table></div>
    <p class="sub">Esse empenho substituiu o 2026NE00510, de 08/04/2026, que também estava na mesma fonte e ficou zerado.</p>

    <h2>Pagamentos de 2026 por mês</h2>
    <p class="sub">Valor pago, agrupado pelo mês do empenho. O empenho de outubro reservou R$ 14,7 milhões, dos quais R$ 14,0 milhões estavam pagos até 19/11/2026.</p>
    ${MESES.map(([m, v]) => `<div class="tp-linha"><div class="tp-tit"><b>${m}</b><span>${reais(v, false)}</span></div><span class="tp-barra"><i style="width:${100 * v / mxM}%"></i></span></div>`).join("")}
    <p><b>Total até novembro: R$ 101.300.000,00</b></p>

    <h2>Perguntas em aberto</h2>
    <ul>
      <li>Como R$ 100 milhões serão suficientes em 2027, se em 2026 o valor pago já passou disso antes de dezembro?</li>
      <li>Em 2025 e 2026, parte do subsídio saiu de outras ações (Segurança no Trânsito e Gestão Institucional). Isso vai se repetir em 2027, fora dos R$ 100 milhões previstos?</li>
      <li>Por que um subsídio destinado à tarifa e às gratuidades é classificado como despesa de capital (investimento)?</li>
      <li>Qual contrato de operação de crédito permitiu o pagamento de R$ 3,48 milhões de subsídio em maio de 2026?</li>
    </ul>
    <div class="info">Para ver o subsídio desde 2022 e os pagamentos mais recentes, veja a página <a href="#/prefeitura/onibus">Subsídio dos ônibus</a>. Sobre o aumento da passagem para R$ 6,00, veja <a href="#/prefeitura/passagem6">Ônibus a R$ 6,00</a>.</div>

    <h2>Fontes oficiais</h2>
    <ul>
      <li>${lk(R2512, "Despesas empenhadas, liquidadas e pagas até dezembro/2025 (Portal da Transparência PJF)")}</li>
      <li>${lk(R2611, "Despesas empenhadas, liquidadas e pagas até novembro/2026 (Portal da Transparência PJF)")}</li>
      <li>${lk(LOA, "LOA 2027, Mensagem nº 4738/2026 (Câmara Municipal)")}</li>
      <li>${lk(ANEXO, "Anexo VI da LOA 2027, despesa por programa de trabalho")}</li>
    </ul>
    <p class="sub fonte-linha">Como foi feita a conta: somamos, nos relatórios oficiais de despesas da Prefeitura, todos os empenhos ao CNPJ 19.002.476/0001-90 com natureza de subvenção econômica (4.4.60.45 e, para anos anteriores, 4.4.60.92). Vale-transporte e bilhetes comprados para servidores não entram. O valor de 2027 é o da proposta de orçamento em tramitação na Câmara e ainda pode mudar até a aprovação.</p>`;
}

// ---------- Passagem a R$ 6,00 (10/12/2026) ----------
function pgPassagem6() {
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const NOTA = "https://www.pjf.mg.gov.br/noticias/view.php?modo=link2&idnoticia2=90157";
  const VIDEO = "https://www.youtube.com/watch?v=BuUTyrrTVtc";
  const IPCA = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados?formato=json&dataInicial=01/11/2019&dataFinal=30/11/2026";
  const PEDIF = "https://www.camarajf.mg.gov.br/sal/mostrapfs.php?n=152319";
  const ANEXO = "https://www.camarajf.mg.gov.br/sal/textop.php?idt=308696";
  const R2611 = "https://www.pjf.mg.gov.br/transparencia/despesas_publicas/mensal_consolidada/arquivos/pdf/2611.pdf";
  const VT = "https://youtu.be/BuUTyrrTVtc?t=";
  const ANOS = [["2022", 23.1], ["2023", 35.5], ["2024", 79.5], ["2025", 134.5], ["2026", 102.0], ["2027", 100.0]];
  const mx = 134.5;
  app.innerHTML = `
    <h1>Ônibus a R$ 6,00: o aumento, o subsídio e a “dívida” de R$ 136 milhões</h1>
    <p class="sub">A Prefeitura anunciou em 10/12/2026 que a passagem sobe de R$ 3,75 para R$ 6,00 na segunda-feira, 14/12. Esta página junta o que dizem os documentos oficiais e o que foi dito na Câmara na véspera. Conferido em 10/12/2026.</p>
    <div class="faixa-nums">
      <div><b>R$ 6,00</b><span>passagem a partir de 14/12 (era R$ 3,75, alta de 60%)</span></div>
      <div><b>≈ R$ 5,50</b><span>quanto daria a correção só pela inflação (IPCA) desde 2019</span></div>
      <div><b>R$ 374,6 mi</b><span>de subsídio empenhado às empresas de 2022 a 2026</span></div>
    </div>
    <div class="aviso-forte"><b>A conta da inflação não chega a R$ 6,00.</b> A Prefeitura diz que o aumento equivale ao IPCA desde 2019. Pela série oficial do IPCA, a inflação de dezembro de 2019 a outubro de 2026 foi de cerca de 46,5%, o que levaria a tarifa a uns R$ 5,49. Os R$ 6,00 ficam cerca de R$ 0,50 acima, sem explicação na nota oficial.</div>

    <h2>O aumento</h2>
    <p>Segundo a ${lk(NOTA, "nota oficial da Prefeitura")}, o reajuste será feito por decreto municipal (o número ainda não foi divulgado) para restabelecer o equilíbrio do contrato de concessão. O mesmo decreto manda voltar os horários e trajetos de antes de 1º de dezembro, quando houve o corte de linhas, e mantém o Domingão de Busão, o Passe Livre Estudantil e as demais gratuidades.</p>
    <p>A tarifa estava em R$ 3,75 desde novembro de 2019. Quem pega dois ônibus por dia útil (22 dias) passa de <b>R$ 165</b> para <b>R$ 264</b> por mês: <b>R$ 99 a mais</b>. Com R$ 6,00, Juiz de Fora cobra mais que São Paulo (R$ 5,30), Rio de Janeiro (R$ 5,00) e Vitória (R$ 5,10).</p>

    <h2>A conta da inflação</h2>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Ano</th><th>IPCA no ano</th></tr></thead><tbody>
      <tr><td>2020</td><td>4,52%</td></tr><tr><td>2021</td><td>10,06%</td></tr><tr><td>2022</td><td>5,78%</td></tr>
      <tr><td>2023</td><td>4,62%</td></tr><tr><td>2024</td><td>4,83%</td></tr><tr><td>2025</td><td>4,26%</td></tr>
      <tr><td>2026 (janeiro a outubro)</td><td>4,10%</td></tr>
      <tr><td><b>Acumulado de dezembro/2019 a outubro/2026</b></td><td><b>cerca de 46,5%</b></td></tr>
    </tbody></table></div>
    <p>R$ 3,75 × 1,465 = <b>cerca de R$ 5,49</b>. Contando também novembro de 2019 (47,3%), daria uns R$ 5,52. Para chegar a R$ 6,00 seria preciso uma inflação de 60%.</p>
    <p class="sub">O IPCA de novembro/2026 ainda não foi publicado; ele muda o resultado em menos de meio ponto. Fonte: ${lk(IPCA, "IPCA mensal do IBGE, série 433 do Banco Central")}.</p>

    <h2>O subsídio que a Prefeitura já paga</h2>
    <p>Além da passagem, a Prefeitura paga às empresas um subsídio mensal, por meio da Astransp (associação das empresas de ônibus, CNPJ 19.002.476/0001-90). Valores empenhados, em milhões de reais:</p>
    ${ANOS.map(([a, v]) => `<div class="tp-linha"><div class="tp-tit"><b>${a}</b><span>R$ ${v.toLocaleString("pt-BR", {minimumFractionDigits: 1})} mi${a === "2026" ? " · até novembro" : a === "2027" ? " · previsto na proposta de orçamento" : a === "2024" ? " · inclui R$ 24,9 mi atrasados de 2023" : a === "2025" ? " · inclui R$ 16,0 mi de anos anteriores" : ""}</span></div><span class="tp-barra"><i style="width:${100 * v / mx}%"></i></span></div>`).join("")}
    <p>Em quatro anos o subsídio quase sextuplicou. Detalhes e fontes em <a href="#/prefeitura/onibus">Subsídio dos ônibus</a> e <a href="#/prefeitura/subsidio">Subsídio: pago x previsto para 2027</a>.</p>

    <h2>A “dívida” de R$ 136 milhões</h2>
    <p>O número foi dito na ${lk(VIDEO, "audiência pública “Situação do transporte público coletivo em Juiz de Fora”")}, na Câmara, em 09/12/2026. Pelo vídeo:</p>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Momento</th><th>Quem</th><th>O que disse</th></tr></thead><tbody>
      <tr><td>${lk(VT + "3384", "56:24")}</td><td>Representante da empresa</td><td>A empresa informa à Prefeitura o valor da dívida todo mês. O valor atualizado “de outubro para cá” já foi protocolado na Prefeitura. Disse também que o sistema custa cerca de R$ 33 milhões por mês e que a tarifa técnica passa de R$ 7.</td></tr>
      <tr><td>${lk(VT + "3628", "1:00:28")}</td><td>Ver. Maurício Delgado</td><td>Repetiu o número: R$ 136 milhões até outubro, sem contar novembro e dezembro.</td></tr>
      <tr><td>${lk(VT + "1563", "26:03")}</td><td>Ver. Sargento Mello Casal</td><td>Cobrou da secretária de Mobilidade quanto a Prefeitura deve e disse que ela omitiu o valor.</td></tr>
      <tr><td>${lk(VT + "9540", "2:39:00")}</td><td>Ver. Thiago Bonecão</td><td>Disse que o secretário da Fazenda falou em R$ 40 milhões na semana anterior e anunciou reunião para conferir a planilha em 10/12.</td></tr>
    </tbody></table></div>
    <div class="aviso-forte"><b>O que os documentos mostram:</b> nenhum dos dois valores (R$ 136 milhões pela empresa, R$ 40 milhões pela Fazenda) aparece como subsídio empenhado e não pago. Em 2026, a diferença entre o empenhado (R$ 102,0 milhões) e o pago (R$ 101,3 milhões, ${lk(R2611, "relatório até novembro")}) é de cerca de R$ 0,7 milhão. O mais provável é que os R$ 136 milhões sejam o desequilíbrio do contrato calculado pela empresa, um valor cobrado e ainda não reconhecido oficialmente. O aumento foi anunciado no dia seguinte, justamente para “restabelecer o equilíbrio do contrato”.</div>

    <h2>Perguntas que a Prefeitura precisa responder</h2>
    <ul>
      <li>Qual é o número do decreto e onde está a planilha de custos que justifica R$ 6,00, e não os cerca de R$ 5,50 da inflação?</li>
      <li>Com a passagem a R$ 6,00, o subsídio de R$ 100 milhões previsto para 2027 (${lk(ANEXO, "LOA 2027, Anexo VI")}) continua, diminui ou acaba?</li>
      <li>Quanto a Prefeitura reconhece dever às empresas: R$ 40 milhões, R$ 136 milhões ou outro valor? Onde está o documento protocolado pela empresa?</li>
      <li>O aumento quita essa dívida ou ela continua sendo cobrada à parte?</li>
      <li>Por que o ${lk(PEDIF, "PEDIF 244/2025")}, que pede os subsídios mês a mês de 2023 a 2025, segue sem resposta?</li>
    </ul>
    <p class="sub fonte-linha">Como foi feita a conta: a inflação usa o IPCA mensal oficial, multiplicando os índices de cada mês. O subsídio soma os empenhos ao CNPJ 19.002.476/0001-90 com natureza de subvenção econômica nos arquivos de despesas do Portal da Transparência. As falas da audiência foram tiradas da transcrição do vídeo e conferidas pelos horários indicados. O gasto mensal e a comparação com outras cidades são da imprensa local (10/12/2026).</p>`;
}

// ---------- Instituto Albert Sabin: dinheiro federal (#/prefeitura/sabin), conferido em 10/12/2026 no Portal da Transparência da CGU ----------
function pgSabinFederal() {
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const PT = "https://portaldatransparencia.gov.br";
  const CAD = PT + "/pessoa-juridica/31746494000181";
  const CONV = PT + "/convenios/consulta?convenente=605258828";
  const EMD = PT + "/emendas/consulta-por-favorecido?favorecido=605258828";
  const C = n => PT + "/convenios/" + n;
  const CONVS = [
    ["973551", "Mulheres", "Comprar equipamentos para atender mulheres em situação de violência em MG, PI, PE, PA e CE", "10.126.026,00", "10.125.936,00", "Aguardando prestação de contas"],
    ["973683", "Mulheres", "Formação de mulheres para o enfrentamento à violência", "2.000.000,00", "2.000.000,00", "Em execução"],
    ["963761", "Mulheres", "Prepara Parto (pré-natal, parto e pós-parto)", "500.000,00", "500.000,00", "Prestação de contas em análise"],
    ["996354", "Cultura", "Projeto LUAR, oficinas artísticas e culturais", "1.000.000,00", "1.000.000,00", "Em execução"],
    ["987767", "Cultura", "Oficinas de memória em Juiz de Fora", "374.000,00", "374.000,00", "Em execução"],
    ["", "Cultura (Audiovisual)", "Mostra Audiovisual Tela Brasileira", "330.000,00", "330.000,00", "Em execução"],
    ["973509", "Cultura (Palmares)", "Tradições culturais de matriz africana", "176.000,00", "176.000,00", "Prestação de contas em análise"],
    ["995358", "Esporte", "Projeto Mais Vida (MG)", "245.000,00", "245.000,00", "Em execução"],
    ["979003", "Esporte", "Projeto Mais Vida (MG)", "253.775,49", "253.775,49", "Em execução"],
    ["", "Esporte", "Projeto Mais Vida (Juiz de Fora)", "290.378,75", "290.378,75", "Em execução"],
    ["976928", "Esporte", "Jogada de Mestre (Juiz de Fora)", "196.000,00", "196.000,00", "Aguardando prestação de contas"],
    ["982571", "Direitos Humanos", "Capacitação de lideranças", "300.000,00", "300.000,00", "Em execução"],
    ["", "Trabalho e Emprego", "Projeto Salte Alto, economia solidária", "500.000,00", "0,00", "Assinado em 20/11/2026"]];
  const AUT = [["Comissão de Defesa dos Direitos da Mulher (Câmara dos Deputados)", "comissão, 2 emendas de 2024", 12125936.00],
    ["Dep. Ana Pimentel (PT-MG)", "individual, 6 emendas de 2024 a 2026", 2417000.00],
    ["Dep. Dandara (PT-MG)", "individual, 1 emenda de 2025", 374000.00],
    ["Comissão de Cultura (Câmara dos Deputados)", "comissão, 2026", 330000.00],
    ["Bancada de Minas Gerais", "bancada, 2024", 290378.75],
    ["Comissão do Esporte (Câmara dos Deputados)", "comissão, 2025", 253775.49]];
  const TOP = [["Fundo Municipal de Saúde de Juiz de Fora", 39.1], ["Instituto Albert Sabin", 15.8], ["Município de Juiz de Fora (Prefeitura)", 12.0], ["Instituto de Clínica e Cirurgia Santa Catarina", 4.3], ["Fundo Municipal de Assistência Social", 2.5]];
  const rs = v => v.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  app.innerHTML = `
    <h1>Instituto Albert Sabin: R$ 15,8 milhões em emendas federais</h1>
    <p class="sub">Uma associação de Juiz de Fora, criada em 2018, recebeu de 2024 a 2026 quase um quinto de todo o dinheiro de emendas federais que chegou à cidade. Esta página mostra o que está no Portal da Transparência do Governo Federal (CGU). Conferido em 10/12/2026 (convênios atualizados até 04/12/2026; emendas até 30/11/2026).</p>
    <div class="faixa-nums">
      <div><b>R$ 15,8 mi</b><span>já pagos ao instituto pelo governo federal, todos vindos de emendas</span></div>
      <div><b>19%</b><span>de todas as emendas federais pagas em Juiz de Fora de 2024 a 2026</span></div>
      <div><b>R$ 10,1 mi</b><span>em um único convênio, pago de uma vez, ainda sem prestação de contas</span></div>
    </div>
    <div class="aviso-forte"><b>Mais que a própria Prefeitura.</b> De 2024 a 2026, emendas federais pagaram R$ 82,7 milhões a órgãos e entidades de Juiz de Fora. O Instituto Albert Sabin ficou com R$ 15,8 milhões, mais do que o Município de Juiz de Fora (R$ 12,0 milhões). Só o Fundo Municipal de Saúde recebeu mais.</div>

    <h2>Quem é</h2>
    <ul>
      <li><b>Nome:</b> Instituto Albert Sabin, CNPJ 31.746.494/0001-81 (${lk(CAD, "cadastro no Portal")})</li>
      <li><b>Tipo:</b> associação privada sem fins lucrativos, aberta em 11/10/2018</li>
      <li><b>Endereço no cadastro:</b> Rua Morais e Castro, 366, sala 301, Alto dos Passos</li>
      <li><b>Atividade principal registrada:</b> serviços de arquitetura (CNAE 71111). Não combina com as áreas em que o instituto recebe dinheiro: mulheres, cultura, esporte e direitos humanos.</li>
      <li>Apresenta-se como o braço social do grupo do Hospital Albert Sabin. Foi declarado de utilidade pública municipal pela Câmara (Projeto de Lei 002/2024).</li>
    </ul>

    <h2>Os 13 convênios com o governo federal</h2>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Nº</th><th>Ministério</th><th>Para quê</th><th>Assinado (R$)</th><th>Pago (R$)</th><th>Situação</th></tr></thead><tbody>
      ${CONVS.map(([n, m, o, a, p, s]) => `<tr><td>${n ? lk(C(n), n) : "sem nº na lista"}</td><td>${m}</td><td>${o}</td><td>${a}</td><td>${p}</td><td>${s}</td></tr>`).join("")}
      <tr><td colspan="3"><b>Total</b></td><td><b>16.291.180,24</b></td><td><b>15.791.090,24</b></td><td></td></tr>
    </tbody></table></div>
    <p class="sub">Lista completa e atualizada: ${lk(CONV, "convênios do instituto no Portal da Transparência")}.</p>

    <h2>Quem mandou o dinheiro</h2>
    <p>Todo o valor pago veio de emendas parlamentares (a soma das emendas é igual ao total pago, R$ 15.791.090,24):</p>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Autor da emenda</th><th>Tipo</th><th>Valor (R$)</th></tr></thead><tbody>
      ${AUT.map(([a, t, v]) => `<tr><td>${a}</td><td>${t}</td><td>${rs(v)}</td></tr>`).join("")}
      <tr><td colspan="2"><b>Total</b></td><td><b>15.791.090,24</b></td></tr>
    </tbody></table></div>
    <div class="info">Nas emendas de comissão, o Portal mostra só o nome da comissão, não o deputado que indicou o beneficiário. Essa indicação fica nas atas da própria comissão. Das emendas da Comissão da Mulher que chegaram a Juiz de Fora (R$ 15,9 milhões), 76% foram para o instituto. Fonte: ${lk(EMD, "emendas recebidas pelo instituto")}.</div>

    <h2>O convênio de R$ 10,1 milhões</h2>
    <p>O ${lk(C("973551"), "convênio 973551")}, do Ministério das Mulheres, é o maior. O objetivo é comprar equipamentos para atender mulheres em situação de violência em <b>cinco estados</b>: Minas Gerais, Piauí, Pernambuco, Pará e Ceará.</p>
    <ul>
      <li>Valor: R$ 10.126.026,00, sem contrapartida do instituto.</li>
      <li>Pagamento: R$ 10.125.936,00 de uma vez só, em 18/06/2025 (ordem bancária 2025OB000127).</li>
      <li>Prazo: de 31/12/2024 a 16/11/2026. O prazo acabou e a situação é "aguardando prestação de contas".</li>
    </ul>

    <h2>Para onde vão as emendas federais em Juiz de Fora (2024 a 2026)</h2>
    ${TOP.map(([n, v]) => `<div class="tp-linha"><div class="tp-tit"><b>${n}</b><span>R$ ${v.toLocaleString("pt-BR", {minimumFractionDigits: 1})} mi</span></div><span class="tp-barra"><i style="width:${100 * v / 39.1}%"></i></span></div>`).join("")}
    <p>Desde 2015, o instituto é o 3º maior recebedor de emendas federais da cidade (R$ 15,8 milhões de R$ 157,0 milhões), à frente de todos os hospitais filantrópicos. Ele também recebe emendas dos vereadores: R$ 1,87 milhão de 8 vereadores em 2025 e 2026, por 5 secretarias (veja <a href="#/prefeitura/captacao">Quem capta emendas</a>).</p>

    <h2>Perguntas que precisam de resposta</h2>
    <ul>
      <li>Quais equipamentos foram comprados com os R$ 10,1 milhões, para quais órgãos dos cinco estados, e onde eles estão hoje?</li>
      <li>Quando o instituto vai entregar a prestação de contas do convênio 973551, que venceu em 16/11/2026?</li>
      <li>Que deputados indicaram o instituto nas emendas da Comissão de Defesa dos Direitos da Mulher de 2024?</li>
      <li>Houve chamamento público para escolher o instituto em cada convênio ou a escolha foi direta?</li>
      <li>Como uma entidade de 2018, registrada com atividade de arquitetura, executa ao mesmo tempo convênios de cinco ministérios?</li>
    </ul>
    <p class="sub fonte-linha">Como foi feito: os dados vêm do Portal da Transparência do Governo Federal (CGU), nas consultas de convênios e de emendas parlamentares por favorecido, com o CNPJ do instituto e o município de Juiz de Fora. "Pago" é o valor liberado ou recebido que consta no Portal. Ter convênio e receber emenda é permitido: esta página não acusa irregularidade, só mostra o que os documentos dizem e o que ainda falta explicar. O instituto e os autores das emendas podem ter explicações que não constam nesses registros. Achou um erro? <a href="mailto:radarjflandia@gmail.com?subject=Erro%20no%20Radar">Avise aqui</a>.</p>`;
}

// ---------- Merenda escolar (#/prefeitura/merenda), conferido em 10/12/2026: PNAE no Portal da Transparência da CGU + empenhos da Prefeitura ----------
function pgMerenda() {
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const PT_PNAE = "https://portaldatransparencia.gov.br/transferencias/consulta?municipio=19553&acao=00PI";
  const LEI = "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15226.htm";
  const RES = "https://agenciagov.ebc.com.br/noticias/202602/publicada-a-resolucao-que-reajusta-valores-do-programa-nacional-de-alimentacao-escolar";
  const PNAE = [["2017", 4.41], ["2018", 4.57], ["2019", 4.55], ["2020", 5.25], ["2021", 4.65], ["2022", 4.50], ["2023", 5.34], ["2024", 5.45], ["2025", 6.03], ["2026", 8.13]];
  const mi = v => v.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const ALI26 = [["NSA Alimentos", 6352837.80, 4736909.15], ["Mercado Bellini", 2158207.52, 1547014.42], ["Alimentos Rogel", 1646148.50, 1079803.01], ["Amazonia Indústria e Comércio", 1216099.29, 1076733.82], ["Milk Vitta (laticínios)", 1074278.81, 1000212.18], ["Distribuidora Vib", 136031.25, 136031.25], ["Prover Alimentos", 118503.60, 118473.60]];
  const AGR26 = [["Coopeafamijf", 1524125.25, 277773.02], ["Coop. de Agricultura Familiar de JF e Região", 524342.43, 33942.55], ["Cooperativa Regional de Produtores Rurais", 488514.15, 137842.40], ["Coopraf JF", 356788.30, 0]];
  const linhas = L => L.map(([n, e, p]) => `<tr><td>${n}</td><td>${mi(e)}</td><td>${mi(p)}</td></tr>`).join("");
  app.innerHTML = `
    <h1>Merenda escolar em Juiz de Fora: de onde vem o dinheiro e quem fornece</h1>
    <p class="sub">A merenda das escolas e creches da rede municipal é paga com dinheiro federal (PNAE, do FNDE) e com dinheiro da própria Prefeitura. Esta página junta o que mostram o Portal da Transparência do Governo Federal e os empenhos da Secretaria de Educação. Conferido em 10/12/2026; empenhos da Prefeitura até 19/11/2026.</p>
    <div class="faixa-nums">
      <div><b>R$ 8,1 mi</b><span>de dinheiro federal da merenda (PNAE) recebidos pela Prefeitura em 2026, o maior valor desde 2017</span></div>
      <div><b>45%</b><span>é o mínimo desse dinheiro que a lei manda gastar com a agricultura familiar a partir de 2026</span></div>
      <div><b>5,5%</b><span>foi o que a Prefeitura pagou às cooperativas da agricultura familiar até 19/11/2026</span></div>
    </div>
    <div class="aviso-forte"><b>A agricultura familiar quase não recebeu em 2026.</b> A ${lk(LEI, "Lei 15.226/2025")} subiu de 30% para 45% a parte do dinheiro federal da merenda que deve comprar alimentos direto de agricultores familiares. A Prefeitura recebeu R$ 8,13 milhões do PNAE em 2026. Empenhou (reservou) R$ 2,89 milhões com cooperativas da agricultura familiar (35,6%), mas até 19/11 tinha pago só R$ 449.557,97 (5,5%). No mesmo período, pagou R$ 9,70 milhões aos fornecedores comuns de alimentos.</div>

    <h2>O dinheiro federal da merenda (PNAE)</h2>
    <p>O FNDE manda à Prefeitura um valor por aluno por dia letivo. Em 2026 o valor subiu cerca de 14% (${lk(RES, "Resolução CD/FNDE nº 1/2026")}); para o ensino fundamental passou a R$ 0,57 por aluno por dia. Repasses à Prefeitura de Juiz de Fora, em milhões de reais:</p>
    ${PNAE.map(([a, v]) => `<div class="tp-linha"><div class="tp-tit"><b>${a}</b><span>R$ ${v.toLocaleString("pt-BR", {minimumFractionDigits: 2})} mi${a === "2026" ? " · até novembro" : ""}</span></div><span class="tp-barra"><i style="width:${100 * v / 8.13}%"></i></span></div>`).join("")}
    <p class="sub">Fonte: ${lk(PT_PNAE, "Portal da Transparência, recursos transferidos a Juiz de Fora, ação 00PI (PNAE)")}. As escolas estaduais de Juiz de Fora recebem a merenda pelo Governo de Minas e não entram nesta conta.</p>

    <h2>Agricultura familiar: a regra e o que foi pago</h2>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Ano</th><th>PNAE recebido</th><th>Mínimo da lei</th><th>Empenhado com cooperativas</th><th>Pago às cooperativas</th></tr></thead><tbody>
      <tr><td>2025</td><td>R$ 6,03 mi</td><td>30% (R$ 1,81 mi)</td><td>R$ 1,81 mi (30,1%)</td><td>R$ 1,39 mi (23,1%)</td></tr>
      <tr><td>2026 (até 19/11)</td><td>R$ 8,13 mi</td><td>45% (R$ 3,66 mi)</td><td>R$ 2,89 mi (35,6%)</td><td><b>R$ 0,45 mi (5,5%)</b></td></tr>
    </tbody></table></div>
    <p>Cooperativas da agricultura familiar com empenhos da Educação em 2026 (em reais):</p>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Cooperativa</th><th>Empenhado</th><th>Pago</th></tr></thead><tbody>${linhas(AGR26)}
      <tr><td><b>Total</b></td><td><b>2.893.770,13</b></td><td><b>449.557,97</b></td></tr></tbody></table></div>
    <p>A maior parte do empenhado com a Coopeafamijf (R$ 1,52 milhão) é um único empenho de tomate, de 14/10/2026, ainda sem pagamento registrado. Os agricultores entregam e recebem depois; parte do valor ainda pode ser paga em dezembro.</p>

    <h2>Quem fornece os alimentos (2026)</h2>
    <p>Fornecedores comuns, escolhidos por pregão (em reais, só empenhos da Secretaria de Educação):</p>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>Empresa</th><th>Empenhado</th><th>Pago</th></tr></thead><tbody>${linhas(ALI26)}
      <tr><td><b>Total</b></td><td><b>12.702.106,77</b></td><td><b>9.695.177,43</b></td></tr></tbody></table></div>
    <p>Sozinha, a NSA Alimentos recebeu em 2026 mais que todas as cooperativas juntas em dois anos.</p>

    <h2>Quem cozinha</h2>
    <p>As cozinheiras e ajudantes das escolas municipais são terceirizadas. Desde 25/01/2026, o serviço é da <b>Orbenk Administração e Serviços</b> (pregão eletrônico 62/2025): 135 cozinheiros no ensino fundamental, 32 na educação infantil e 78 ajudantes de cozinha. Empenhado em 2026: R$ 12,60 milhões; pago até 19/11: R$ 8,55 milhões. Antes, o serviço era da PRM Serviços e Mão de Obra (R$ 7,61 milhões empenhados em 2025 e R$ 1,91 milhão em 2026).</p>

    <h2>Quanto custa a merenda e quem paga</h2>
    <div class="tab-rolar"><table class="tab-equipe"><thead><tr><th>2026 (empenhado até 19/11)</th><th>R$</th></tr></thead><tbody>
      <tr><td>Alimentos, fornecedores comuns</td><td>12,70 mi</td></tr>
      <tr><td>Alimentos, agricultura familiar</td><td>2,89 mi</td></tr>
      <tr><td>Cozinheiros e ajudantes (Orbenk e PRM)</td><td>14,51 mi</td></tr>
      <tr><td>Transporte e logística (BSR)</td><td>0,25 mi</td></tr>
      <tr><td><b>Total</b></td><td><b>30,35 mi</b></td></tr>
      <tr><td>Recebido do PNAE (federal)</td><td>8,13 mi</td></tr>
    </tbody></table></div>
    <p>O dinheiro federal cobre pouco mais de um quarto do custo; o resto sai do caixa da Prefeitura. O PNAE só pode ser usado para comprar alimentos, nunca para pagar cozinheiros.</p>

    <h2>Perguntas que a Prefeitura precisa responder</h2>
    <ul>
      <li>Por que, até 19/11/2026, só 5,5% do dinheiro federal da merenda foi pago à agricultura familiar, se a lei exige 45%?</li>
      <li>Quando serão pagos os R$ 2,44 milhões empenhados com as cooperativas e ainda não quitados?</li>
      <li>Em 2025, por que o pago às cooperativas (23,1%) ficou abaixo do mínimo de 30% da época?</li>
      <li>Onde estão os pareceres do Conselho de Alimentação Escolar (CAE) sobre as contas da merenda de 2024 e 2025?</li>
    </ul>
    <p class="sub fonte-linha">Como foi feito: o dinheiro federal vem do Portal da Transparência do Governo Federal (recursos transferidos a Juiz de Fora, ação 00PI, PNAE). Os gastos vêm dos arquivos de despesas do Portal da Transparência da Prefeitura, só da Secretaria de Educação, somando os empenhos de cada fornecedor de alimentos, cooperativa e empresa de cozinheiros. "Empenhado" é o valor reservado; "pago" é o que saiu do caixa. A Prefeitura pode ter pago agricultores em notas que não citam a merenda, e o FNDE confere o percentual na prestação de contas anual, que pode trazer números diferentes. Esta página não acusa irregularidade: mostra o que os registros dizem até 19/11/2026. Achou um erro? <a href="mailto:radarjflandia@gmail.com?subject=Erro%20no%20Radar">Avise aqui</a>.</p>`;
}

// ---------- Subsídio dos ônibus ----------
async function pgOnibus() {
  const D = await temaPref("onibus");
  if (!D || !D.anos) { app.innerHTML = "<h1>Subsídio dos ônibus</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  const MX = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const mi = v => (v / 1e6).toLocaleString("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const anos = Object.keys(D.anos).sort();
  const tot = a => D.anos[a].subsidio + D.anos[a].atrasado;
  const ua = anos[anos.length - 1], prim = anos[0];
  const cheio = anos.filter(a => a < ua), ultCheio = cheio[cheio.length - 1];
  const [, mAte] = (D.dados_ate || "").split("-").map(Number);
  const vezes = tot(ultCheio) / tot(prim);
  const mxA = Math.max(...anos.map(tot), 1);
  // barras por ano: subsídio do ano (azul) + atrasados de anos anteriores (vermelho)
  const W = 680 / anos.length, H = 200, y0 = 40;
  const barras = `<svg viewBox="0 0 760 290" style="width:100%;display:block" role="img" aria-label="Subsídio dos ônibus por ano">
    <line x1="40" y1="${y0 + H}" x2="740" y2="${y0 + H}" stroke="#c9ced6"/>
    ${anos.map((a, i) => { const s = D.anos[a].subsidio, t = D.anos[a].atrasado, x = 60 + i * W, hs = H * s / mxA, ht = H * t / mxA;
      return `<g><rect x="${x}" y="${y0 + H - hs}" width="${W * .55}" height="${hs}" fill="#12407a"><title>${a}: subsídio do ano R$ ${mi(s)} mi</title></rect>
      ${t > 0 ? `<rect x="${x}" y="${y0 + H - hs - ht}" width="${W * .55}" height="${ht}" fill="#c0392b"><title>${a}: atrasados de anos anteriores R$ ${mi(t)} mi</title></rect>` : ""}
      <text x="${x + W * .275}" y="${y0 + H - hs - ht - 8}" text-anchor="middle" font-size="15" font-weight="700" fill="#16202c">${mi(s + t)}</text>
      <text x="${x + W * .275}" y="${y0 + H + 20}" text-anchor="middle" font-size="14" fill="#5a6472">${a}${a === ua && mAte ? "*" : ""}</text></g>`; }).join("")}
    <rect x="60" y="272" width="12" height="12" fill="#12407a"/><text x="78" y="282" font-size="13" fill="#5a6472">Subsídio do ano</text>
    <rect x="230" y="272" width="12" height="12" fill="#c0392b"/><text x="248" y="282" font-size="13" fill="#5a6472">Subsídio atrasado de anos anteriores, pago no ano</text>
  </svg>`;
  const M = D.meses || {}, mAnos = Object.keys(M).sort();
  const mxM = Math.max(...mAnos.flatMap(a => M[a].map(m => m[1])), 1);
  const linhaMes = a => `<div class="tp-meses" style="gap:3px;overflow:visible">${Array.from({length: 12}, (_, i) => { const r = M[a].find(m => +m[0] === i + 1), v = r ? r[1] : 0;
    return `<div class="tp-mes" style="min-width:0"><span class="tp-col" title="${MX[i]} de ${a}: R$ ${mi(v)} mi"><i class="p" style="height:${100 * v / mxM}%;left:15%;right:15%"></i></span><small>${NOMES_MES[i]}</small></div>`; }).join("")}</div>`;
  app.innerHTML = `
    <h1>Subsídio dos ônibus: quanto a Prefeitura paga às empresas</h1>
    <p class="sub">A passagem que o passageiro paga não cobre todo o custo dos ônibus. A diferença é paga pela Prefeitura com dinheiro dos impostos: é o <b>subsídio</b>. O dinheiro vai todo mês para a associação das empresas de ônibus de Juiz de Fora (Astransp, conhecida como Cinturb), que repassa às empresas.</p>
    <div class="faixa-nums">
      <div><b>R$ ${mi(tot(ultCheio))} mi</b><span>em subsídio em ${ultCheio}${D.anos[ultCheio].atrasado ? `, contando R$ ${mi(D.anos[ultCheio].atrasado)} mi atrasados de anos anteriores` : ""}</span></div>
      <div><b>${vezes.toLocaleString("pt-BR", {maximumFractionDigits: 1})} vezes</b><span>o que foi pago em ${prim} (R$ ${mi(tot(prim))} mi)</span></div>
      <div><b>R$ ${mi(tot(ua))} mi</b><span>em ${ua}${mAte ? `, até ${MX[mAte - 1]}` : ""}</span></div>
    </div>
    <h2>Ano a ano</h2>
    <p class="sub">Em milhões de reais.${mAte ? ` * ${ua} vai até ${MX[mAte - 1]}.` : ""}</p>
    ${barras}
    <ul>
      <li><b>O subsídio cresceu muito a partir de 2024.</b> Foi de R$ ${mi(tot(prim))} milhões em ${prim} para R$ ${mi(tot(ultCheio))} milhões em ${ultCheio}.</li>
      ${anos.filter(a => D.anos[a].atrasado > 0).map(a => `<li><b>Contas atrasadas em ${a}:</b> R$ ${mi(D.anos[a].atrasado)} milhões pagos em ${a} eram subsídio de anos anteriores, que não tinha sido pago no ano certo.</li>`).join("")}
    </ul>
    ${mAnos.length ? `<h2>Mês a mês</h2>
    <p class="sub">Valor reservado para o subsídio em cada mês. Em 2025, na maioria dos meses, foram R$ 10 milhões.</p>
    ${mAnos.map(a => `<p style="margin:12px 0 4px"><b>${a}</b> · R$ ${mi(M[a].reduce((t, m) => t + m[1], 0))} mi</p>${linhaMes(a)}`).join("")}` : ""}
    <h2>Os pagamentos mais recentes</h2>
    ${(D.recentes || []).slice(0, 8).map(r => `<div class="linha"><span class="nm">${dataBR(r.d)} · empenho ${esc(r.num)}${r.tipo === "atrasado" ? " · atrasado" : ""}<br><small class="sub">${esc(r.hist.toLowerCase())}</small></span><span class="vl">${reais(r.v)}</span></div>`).join("")}
    <div class="info" style="margin-top:16px"><b>Não confundir com vale-transporte.</b> A Prefeitura também compra passagens da mesma associação para o vale-transporte dos servidores: R$ ${mi(D.anos[ultCheio].vale)} milhões em ${ultCheio}. Isso é benefício dos funcionários, não subsídio, e não entra nos números acima.</div>
    <h2>O que vem por aí</h2>
    <p>Para 2027, a proposta de orçamento reserva R$ 100,0 milhões, menos do que o já pago em 2026 até novembro. Veja <a href="#/prefeitura/subsidio">Subsídio: pago x previsto para 2027</a>.</p>
    <p>A Prefeitura abriu uma licitação para escolher as empresas que vão operar os ônibus por 15 anos, num contrato estimado em R$ 7,36 bilhões. Em março de 2026, o Tribunal de Contas do Estado mandou suspender a licitação, e em julho negou, por unanimidade, o recurso da Prefeitura (Diário Oficial de Contas de 27/03/2026 e de 07/07/2026).</p>
    <p class="sub fonte-linha">Fonte: arquivos de despesas do Portal da Transparência da Prefeitura (empenhos ao CNPJ ${esc(D.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5"))}), de 2022 a ${ua}${D.dados_ate ? `, com dados até ${dataBR(D.dados_ate)}` : ""}. O valor é o empenhado (o que a Prefeitura se comprometeu a pagar, já descontados os cancelamentos). Os números de 2022 a 2024 foram somados dos arquivos oficiais desses anos. Jornais publicaram valores diferentes para alguns anos; o Radar usa só os arquivos oficiais.</p>`;
}

// Realocações por portaria do secretário da Fazenda (art. 23 da LDO): mudam o orçamento sem decreto e fora do limite.
function blocoRealocacoes(D, ano) {
  const R = D.realocacoes, A = R && R.anos && R.anos[ano];
  if (!A || !A.n) return "";
  const el = A.por_tipo.elemento || [0, 0], mod = A.por_tipo.modalidade || [0, 0];
  const saldoE = (A.elementos || []).map(e => ({...e, s: e.ganhou - e.perdeu}));
  const mxE = Math.max(...saldoE.map(e => Math.abs(e.s)), 1);
  const dea = saldoE.find(e => e.cod === "92");
  const linhaE = e => `<div class="tp-linha"><div class="tp-tit"><b>${esc(e.nome)}</b><span>${e.s > 0 ? "+" : "−"}${reais(Math.abs(e.s))}</span></div><span class="tp-barra${e.s < 0 ? " neg" : ""}"><i style="width:${100 * Math.abs(e.s) / mxE}%"></i></span></div>`;
  const cartao = x => `<div class="alerta-card"><div class="ac-topo"><span class="ac-tipo">Portaria ${esc(x.num || "")}-SF · ${dataBR(x.d)}${x.orgaos && x.orgaos.length ? ` · ${esc(x.orgaos.join(", "))}` : ""}</span><span class="ac-valor">${reais(x.v)}</span></div>
      ${x.de && x.de.length ? `<p><b>Saiu de:</b> ${x.de.map(([n, v]) => `${esc(n)} (${reais(v)})`).join("; ")}</p>` : ""}
      ${x.para && x.para.length ? `<p><b>Foi para:</b> ${x.para.map(([n, v]) => `${esc(n)} (${reais(v)})`).join("; ")}</p>` : ""}
      ${x.acoes && x.acoes.length ? `<small class="sub">Ações: ${esc(x.acoes.join("; "))}</small>` : ""}
      <div class="ag-bt"><a href="${D.link_ato}${x.id}" target="_blank" rel="noopener">ver no Diário Oficial</a></div></div>`;
  return `
    <h2>Mudanças por portaria, fora do limite</h2>
    <div class="info">Além dos decretos da prefeita, o secretário da Fazenda também muda o orçamento por <b>portaria</b>, com base no art. 23 da Lei de Diretrizes Orçamentárias. Essas mudanças não contam como crédito adicional: não precisam de decreto e <b>não entram no limite de suplementação</b> aprovado pela Câmara. Elas trocam o tipo de gasto dentro da mesma ação, sem mudar o valor total. Na lei de 2026, o artigo fala só em trocar a modalidade de aplicação. Em 1º de dezembro de 2026, a Câmara aprovou a Mensagem 4742/2026, que mudou esse artigo; a proposta da LDO de 2027 inclui também a troca de elemento de despesa (por exemplo, de serviços para salários) e de função e subfunção.</div>
    <div class="faixa-nums">
      <div><b>${reais(A.valor)}</b><span>mudados por ${fmt(A.n)} portarias em ${ano}</span></div>
      <div><b>${reais(el[1])}</b><span>em ${fmt(el[0])} portarias que trocaram o elemento de despesa</span></div>
      ${mod[0] ? `<div><b>${reais(mod[1])}</b><span>em ${fmt(mod[0])} que trocaram só a modalidade</span></div>` : ""}
    </div>
    ${dea && dea.s > 1e6 ? `<p><b>Contas de anos anteriores.</b> Em ${ano}, ${reais(dea.s)} foram realocados por portaria para pagar <b>despesas de exercícios anteriores</b>: gastos de anos passados que não foram registrados (empenhados) no ano em que aconteceram e acabam pagos com o orçamento do ano seguinte. A lei permite, mas um volume alto mostra contas que ficaram para trás.</p>` : ""}
    <h3>Que tipo de gasto ganhou e perdeu</h3>
    <p class="sub">Saldo por elemento de despesa: o que entrou menos o que saiu nas portarias de ${ano}.</p>
    ${saldoE.slice(0, 12).map(linhaE).join("")}
    <details class="tp-det"><summary>As maiores portarias de ${ano}</summary>
      ${R.maiores.filter(x => x.d.startsWith(ano)).slice(0, 15).map(cartao).join("")}
    </details>
    <details class="tp-det"><summary>As mais recentes</summary>
      ${R.recentes.filter(x => x.d.startsWith(ano)).slice(0, 10).map(cartao).join("")}
    </details>
    <p class="sub">O Radar leu ${fmt(R.lidas)} de ${fmt(R.total)} portarias de realocação publicadas no Diário Oficial; ${fmt(A.conferidas)} de ${fmt(A.n)} de ${ano} têm as contas conferidas (a soma do que saiu bate com a do que entrou). Os nomes dos tipos de gasto foram simplificados a partir da classificação oficial da despesa.</p>`;
}

async function pgCreditos(ano) {
  const D = await temaPref("creditos");
  if (!D || !Object.keys(D.anos || {}).length) { app.innerHTML = "<h1>Orçamento que muda de lugar</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  const anos = Object.keys(D.anos).sort();
  ano = anos.includes(ano) ? ano : anos[anos.length - 1];
  const A = D.anos[ano], O = (D.orcamento || []).find(o => String(o.ano) === ano);
  const mx = Math.max(...A.meses.map(m => m[1]), 1);
  const comDest = A.conferidos > 0 && A.conferidos >= 0.5 * A.n;  // só mostra o "de onde/para onde" com a maioria dos decretos conferida
  const saldo = (A.orgaos || []).map(o => ({...o, s: o.ganhou - o.perdeu})).filter(o => Math.abs(o.s) > 1);
  const ganhou = saldo.filter(o => o.s > 0).sort((a, b) => b.s - a.s).slice(0, 10), perdeu = saldo.filter(o => o.s < 0).sort((a, b) => a.s - b.s).slice(0, 10);
  const mxS = Math.max(...saldo.map(o => Math.abs(o.s)), 1);
  const linhaS = o => `<div class="tp-linha"><div class="tp-tit"><b>${esc(o.orgao)}</b><span>${o.s > 0 ? "+" : "−"}${reais(Math.abs(o.s))}</span></div><span class="tp-barra${o.s < 0 ? " neg" : ""}"><i style="width:${100 * Math.abs(o.s) / mxS}%"></i></span></div>`;
  const tipoTx = {suplementar: "créditos suplementares", extraordinario: "créditos extraordinários", especial: "créditos especiais"};
  app.innerHTML = `
    <h1>Orçamento que muda de lugar</h1>
    <p class="sub">O orçamento é aprovado pela Câmara no fim do ano anterior, mas muda durante o ano. Por decreto, a prefeita coloca dinheiro em uma área e, quase sempre, tira de outra. A Lei do Orçamento já autoriza parte dessas mudanças; elas são legais, mas mostram como as prioridades mudam no caminho.</p>
    ${quadroFolha(A, ano, D)}
    <div class="anos">${anos.map(a => `<button class="${a === ano ? "on" : ""}" onclick="location.hash='#/prefeitura/creditos/${a}'">${a}</button>`).join("")}</div>
    <div class="faixa-nums">
      <div><b>${reais(A.valor)}</b><span>mexidos por ${fmt(A.n)} decretos em ${ano}</span></div>
      ${O && O.total && O.total.ini ? `<div><b>${reais(O.total.ini)}</b><span>orçamento aprovado no início do ano</span></div>
      <div><b>${reais(O.total.atu)}</b><span>orçamento atualizado até ${NOMES_MES[O.ate_mes - 1]} (${O.total.atu >= O.total.ini ? "+" : "−"}${reais(Math.abs(O.total.atu - O.total.ini))})</span></div>` : ""}
    </div>
    <p class="sub">Os ${reais(A.valor)} somam tudo o que os decretos colocaram em alguma área. Como quase sempre o mesmo valor sai de outra área, o tamanho do orçamento muda bem menos: a diferença entre o aprovado e o atualizado é o que realmente entrou a mais.</p>
    <p>${Object.entries(A.por_tipo).map(([t, [n, v]]) => `<b>${fmt(n)}</b> ${tipoTx[t] || t} (${reais(v)})`).join(" · ")}</p>
    <p class="sub">Crédito suplementar reforça uma despesa que já existe no orçamento; crédito especial cria uma despesa nova (precisa de lei); crédito extraordinário é para urgência, como a calamidade das chuvas (veja ${`<a href="#/prefeitura/chuvas">o dinheiro das chuvas</a>`}).</p>
    ${O && O.areas && O.areas.length ? `<h2>Quais áreas ganharam e quais perderam</h2>
    <p class="sub">Orçamento aprovado x atualizado por área, segundo o relatório que a própria Prefeitura envia ao Tesouro Nacional (até ${NOMES_MES[O.ate_mes - 1]} de ${O.ano}).</p>
    <table class="tab-equipe tp-tab"><thead><tr><th>Área</th><th>Aprovado</th><th>Atualizado</th><th>Mudou</th></tr></thead><tbody>
      ${O.areas.filter(a => Math.abs(a.atu - a.ini) > 1).slice(0, 18).map(a => { const d = a.atu - a.ini; return `<tr><td>${esc(a.area)}</td><td>${reais(a.ini)}</td><td>${reais(a.atu)}</td><td class="${d >= 0 ? "pos" : "neg"}">${d >= 0 ? "+" : "−"}${reais(Math.abs(d))}${a.ini ? ` <small>(${d >= 0 ? "+" : "−"}${Math.round(Math.abs(100 * d / a.ini))}%)</small>` : ""}</td></tr>`; }).join("")}
    </tbody></table>` : ""}
    ${comDest ? `<h2>De onde saiu o dinheiro</h2>
    ${A.fontes.map(([f, v]) => `<div class="tp-linha"><div class="tp-tit"><b>${esc(f)}</b><span>${reais(v)}</span></div>${barra2(v, A.valor)}</div>`).join("")}
    <h2>Órgãos que mais receberam</h2><p class="sub">Saldo: o que o órgão recebeu menos o que perdeu nos decretos.</p>${ganhou.map(linhaS).join("") || '<p class="sub">Nenhum.</p>'}
    <h2>Órgãos que mais perderam</h2>${perdeu.map(linhaS).join("") || '<p class="sub">Nenhum.</p>'}
    <p class="sub">Baseado em ${fmt(A.conferidos)} de ${fmt(A.n)} decretos de ${ano}, os que o Radar já leu por inteiro e cujas contas batem com o valor do decreto. A fonte do dinheiro vem de ${fmt(A.lidos)} decretos lidos.</p>` :
    `<div class="info">O Radar está lendo o texto completo de cada decreto (${fmt(A.lidos || 0)} de ${fmt(A.n)} de ${ano} lidos até agora) para mostrar de onde o dinheiro saiu e para qual órgão foi. Essa parte aparece aqui quando a maioria estiver conferida.</div>`}
    ${blocoRealocacoes(D, ano)}
    <h2>Mês a mês</h2>
    <div class="tp-meses">${A.meses.map(([m, v]) => `<div class="tp-mes"><span class="tp-col" title="${reais(v)}"><i class="p" style="height:${100 * v / mx}%;left:15%;right:15%"></i></span><small>${NOMES_MES[+m - 1]}</small></div>`).join("")}</div>
    <h2>Os maiores decretos</h2>
    ${D.maiores.filter(x => x.d.startsWith(ano)).slice(0, 15).map(x => `<div class="alerta-card"><div class="ac-topo"><span class="ac-tipo">Decreto ${esc(x.num || "")} · ${dataBR(x.d)} · ${esc({suplementar: "crédito suplementar", extraordinario: "crédito extraordinário", especial: "crédito especial"}[x.tipo] || x.tipo)}</span><span class="ac-valor">${reais(x.v)}</span></div>
      ${x.para.length ? `<p><b>Para:</b> ${x.para.map(([n, v]) => `${esc(n)} (${reais(v)})`).join("; ")}</p>` : ""}
      ${x.de.length ? `<p><b>De:</b> ${x.de.map(([n, v]) => `${esc(n)} (${reais(v)})`).join("; ")}</p>` : ""}
      ${x.fontes && x.fontes.length ? `<small class="sub">Fonte do dinheiro: ${esc(x.fontes.join(", ").toLowerCase())}</small>` : ""}
      <div class="ag-bt"><a href="${D.link_ato}${x.id}" target="_blank" rel="noopener">ver no Diário Oficial</a></div></div>`).join("")}
    <p class="sub fonte-linha">Fontes: decretos publicados no Diário Oficial do Município (${fmt(D.decretos_lidos)} de ${fmt(D.decretos_total)} já lidos por inteiro), já com as erratas aplicadas e sem os decretos revogados, e Tesouro Nacional (Siconfi), Relatório Resumido da Execução Orçamentária, Anexo 2. Atualizado em ${esc(D.atualizado)}.</p>`;
}

async function pgAditivos(aba) {
  const D = await temaPref("aditivos");
  if (!D || !D.n) { app.innerHTML = "<h1>Aditivos de contratos</h1><p>Os dados ainda não foram publicados. Volte mais tarde.</p>"; return; }
  aba = ["muitos", "antigos", "quantidade"].includes(aba) ? aba : "muitos";
  const totTipos = D.tipos.reduce((s, [, n]) => s + n, 0);
  const anoAtual = new Date().getFullYear();
  const cartaoC = c => `<div class="alerta-card"><div class="ac-topo"><span class="ac-tipo">Contrato ${esc(c.contrato)} · assinado em ${c.ano} · ${esc(c.orgao)}</span><span class="ac-valor">${fmt(c.aditivos_total)}º aditivo</span></div>
    <b class="ac-nome">${esc(c.empresa || "Contratado não identificado no resumo")}</b>
    <small class="sub">${anoAtual - c.ano >= 2 ? `Contrato com ${anoAtual - c.ano} anos. ` : ""}Tipos de aditivo publicados desde ${dataBR(D.desde)}: ${c.tipos.map(t => t.toLowerCase()).join(", ")}.</small>
    ${c.atos.slice().reverse().slice(0, 3).map(a => `<p><small class="sub">${dataBR(a.d)}${a.seq ? ` · ${a.seq}º aditivo` : ""}${a.valor ? ` · ${reais(a.valor)}` : ""}</small><br>${esc(a.objeto || "")} <a href="${D.link_ato}${a.id}" target="_blank" rel="noopener">ver no Diário Oficial</a></p>`).join("")}</div>`;
  const abas = [["muitos", "Mais aditivos"], ["antigos", "Contratos mais antigos"], ["quantidade", "Acréscimos e supressões"]];
  app.innerHTML = `
    <h1>Aditivos de contratos</h1>
    <p class="sub">Depois de assinado, um contrato pode ser mudado por termos aditivos: prorrogar o prazo, reajustar o preço, aumentar ou diminuir a quantidade. Prorrogar serviços contínuos e aluguéis e reajustar pela inflação são permitidos. Acréscimos acima de 25% do valor (50% em reforma) são proibidos por lei, e contratos que se renovam por muitos anos merecem uma pergunta: não seria a hora de uma nova licitação?</p>
    <div class="faixa-nums">
      <div><b>${fmt(D.n)}</b><span>termos aditivos publicados desde ${dataBR(D.desde)}</span></div>
      <div><b>${fmt(D.n_contratos)}</b><span>contratos diferentes</span></div>
      <div><b>${fmt((D.tipos.find(t => t[0].startsWith("Acréscimo")) || [0, 0])[1])}</b><span>mudaram a quantidade contratada</span></div>
    </div>
    <h2>Que tipo de mudança</h2>
    ${D.tipos.map(([t, n]) => `<div class="tp-linha"><div class="tp-tit"><b>${esc(t)}</b><span>${fmt(n)} aditivos</span></div>${barra2(n, totTipos)}</div>`).join("")}
    <p class="sub">Um mesmo aditivo pode ter mais de um tipo, como prorrogação com reajuste.</p>
    <div class="chips lupa-abas">${abas.map(([k, t]) => `<a href="#/prefeitura/aditivos/${k}" class="${k === aba ? "on" : ""}">${t}</a>`).join("")}</div>
    ${aba === "muitos" ? `<p class="sub">Contratos com o maior número de aditivos (o número vem do próprio extrato: “/14” quer dizer 14º aditivo). Muitos são aluguéis de imóveis renovados ano a ano.</p>${D.mais_aditivados.map(cartaoC).join("")}` : ""}
    ${aba === "antigos" ? `<p class="sub">Contratos assinados há 5 anos ou mais que continuam recebendo aditivos.</p>${D.mais_antigos.map(cartaoC).join("")}` : ""}
    ${aba === "quantidade" ? `<p class="sub">Aditivos que aumentaram ou diminuíram a quantidade contratada. O percentual, quando informado, está no texto.</p>
      ${D.quantitativos.map(q => `<div class="alerta-card"><div class="ac-topo"><span class="ac-tipo">${dataBR(q.d)} · contrato ${esc(q.contrato)}${q.seq ? ` · ${q.seq}º aditivo` : ""} · ${esc(q.orgao)}</span><span class="ac-valor">${q.valor ? reais(q.valor) : ""}</span></div>
        <b class="ac-nome">${esc(q.empresa || "Contratado não identificado no resumo")}</b><p>${esc(q.objeto)}</p><div class="ag-bt"><a href="${D.link_ato}${q.id}" target="_blank" rel="noopener">ver no Diário Oficial</a></div></div>`).join("")}` : ""}
    ${D.por_empresa.length ? `<h2>Quem mais recebeu aditivos</h2>${D.por_empresa.slice(0, 12).map(([e, n]) => `<div class="linha"><span class="nm">${esc(e)}</span><span class="vl">${fmt(n)}</span></div>`).join("")}` : ""}
    <p class="sub fonte-linha">Fonte: extratos de termos aditivos publicados no Diário Oficial do Município de ${dataBR(D.desde)} a ${dataBR(D.ate)}. O Radar lê o resumo de cada extrato; o valor nem sempre aparece no resumo. Quem aluga imóvel para a Prefeitura como pessoa física aparece sem nome. Um aditivo é legal na maioria dos casos: a página mostra o que merece uma pergunta, não acusa ninguém.</p>`;
}


// ---------- Combustível da Prefeitura (scripts/prefeitura_combustivel.py, a partir dos empenhos oficiais) ----------
async function pgCombustivelPJF(anoArg) {
  const C = await fetch("dados/prefeitura/combustivel.json").then(r => r.ok ? r.json() : null).catch(() => null);
  if (!C || !C.anos) { app.innerHTML = `<h1>Combustível da Prefeitura</h1><p class="sub">Os dados não carregaram. Tente de novo em instantes.</p>`; return; }
  const anos = Object.keys(C.anos).sort().reverse();
  const ano = anos.includes(anoArg) ? anoArg : anos[0];
  const A = C.anos[ano];
  const brl = v => "R$ " + v.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const anoAtual = ano === String(new Date().getFullYear());
  const diesel = A.tipos.filter(t => t[0] === "diesel").reduce((s, t) => s + t[2], 0);
  const demlurb = (A.secretarias.find(x => /Limpeza Urbana/.test(x[0])) || [0, 0, 0])[2];
  const barras = (lista, iv, rot, sub) => { const mx = Math.max(...lista.map(x => Math.max(x[iv], 0)), 1); return lista.map(x => `
      <div class="tp-linha">
        <div class="tp-tit"><b>${rot(x)}</b><span>${brl(x[iv])}</span></div>
        <span class="tp-barra"><i style="width:${(100 * Math.max(x[iv], 0) / mx).toFixed(1)}%"></i></span>
        ${sub ? `<small class="sub">${sub(x)}</small>` : ""}
      </div>`).join(""); };
  app.innerHTML = `
    <h1>Combustível da Prefeitura</h1>
    <p class="sub">Quanto a Prefeitura de Juiz de Fora gasta comprando gasolina, etanol e diesel para os próprios carros, caminhões e máquinas, quem vende e para qual secretaria. Juntamos todos os empenhos de combustível dos arquivos oficiais de despesas.</p>
    <div class="filtros">${anos.map(a => `<a class="${a === ano ? "on" : ""}" href="#/prefeitura/combustivel/${a}">${a}${a === String(new Date().getFullYear()) ? " (até agora)" : ""}</a>`).join("")}</div>
    <div class="faixa-nums">
      <div><b>${reaisCurto(A.pago)}</b><span>pagos em combustível em ${ano}${anoAtual ? `, até ${dataBR(A.ate)}` : ""}</span></div>
      <div><b>${reaisCurto(A.empenhado)}</b><span>reservados (empenhados) para combustível em ${ano}</span></div>
      <div><b>${A.pago ? Math.round(100 * diesel / A.pago) : 0}%</b><span>do valor pago foi diesel${demlurb ? `; ${reaisCurto(demlurb)} só no Demlurb (Departamento Municipal de Limpeza Urbana)` : ""}</span></div>
    </div>
    <h2>Por tipo de combustível</h2>
    ${barras(A.tipos, 2, x => esc(x[0][0].toUpperCase() + x[0].slice(1)), x => `reservado: ${brl(x[1])}`)}
    <h2>Por secretaria</h2>
    ${barras(A.secretarias, 2, x => esc(x[0]), x => `reservado: ${brl(x[1])} · ${x[3]} ${x[3] > 1 ? "empenhos" : "empenho"}`)}
    <h2>Quem vende</h2>
    ${barras(A.fornecedores, 3, x => `<a href="#/prefeitura/empresa/${ano}/${esc(x[0])}">${esc(x[1])}</a>`, x => `CNPJ ${esc(x[0])} · reservado: ${brl(x[2])} · ${x[4]} ${x[4] > 1 ? "empenhos" : "empenho"}`)}
    <h2>Os maiores empenhos de ${ano}</h2>
    ${A.maiores.slice(0, 15).map(m => `
      <div class="tp-linha">
        <div class="tp-tit"><b>${esc(m[3])}</b><span>${brl(m[5])} pagos</span></div>
        <small class="sub">${esc(m[1])} · ${esc(m[7])}${m[8] ? " (o empenho inclui também lubrificante)" : ""} · empenho ${esc(m[6])} de ${dataBR(m[0])} · reservado: ${brl(m[4])} · <a href="#/prefeitura/busca/${ano}/${esc(m[6])}">conferir na busca</a></small>
      </div>`).join("")}
    <div class="info"><b>Como ler:</b> "reservado" (empenhado) é o dinheiro separado no orçamento para a compra; "pago" é o que já saiu do caixa. Os números são somados exatamente como estão no arquivo oficial, com reforços e anulações. Em alguns empenhos o pago aparece maior que o reservado no mesmo ano; é assim que o arquivo da Prefeitura registra, por isso mostramos os dois números. Entram as compras de combustível em distribuidoras e postos e o serviço de cartão de abastecimento da frota (empresa que gerencia os abastecimentos). <b>Não entram</b> os contratos de aluguel de carros, ônibus e caminhões nem os serviços de transporte contratados (como o transporte escolar), mesmo quando o combustível está incluído no preço. Por isso este número não é o custo total da frota. ${A.com_lubrificante ? `Em ${A.com_lubrificante} ${A.com_lubrificante > 1 ? "empenhos" : "empenho"} a distribuidora também vendeu lubrificante, e o arquivo não separa os valores.` : ""} Gastar mais combustível não é, sozinho, sinal de problema: o tamanho da frota e o tipo de serviço de cada secretaria são diferentes. Para conferir qualquer número, use o link "conferir na busca" ou procure o número do empenho no Portal da Transparência.</div>
    <p class="sub fonte-linha">Também dá para ver o <a href="#/combustivel">combustível dos vereadores</a>. Fonte: <a href="${FONTE_PREF}" target="_blank" rel="noopener">arquivos de despesas do Portal da Transparência de Juiz de Fora</a> (dados até ${dataBR(A.ate)}). Atualizado em ${esc(C.atualizado)}.</p>`;
}

// ---------- Viagens da Prefeitura (tools/viagens.py: arquivos de despesas + Viagens Administrativas) ----------
async function pgViagensPJF(anoArg) {
  const V = await fetch("dados/prefeitura/viagens.json").then(r => r.ok ? r.json() : null).catch(() => null);
  if (!V || !V.despesas) { app.innerHTML = `<h1>Viagens da Prefeitura</h1><p class="sub">Os dados não carregaram. Tente de novo em instantes.</p>`; return; }
  const anos = Object.keys(V.despesas).sort().reverse();
  const ano = anos.includes(anoArg) ? anoArg : anos[0];
  const A = V.despesas[ano], VA = V.viagens_adm;
  const brl = v => "R$ " + v.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const T = A.tipos, t = k => T[k] || 0;
  const NOMES_T = {passagens: "Passagens aéreas", hospedagem: "Hospedagem (hotéis)", diarias_pais: "Diárias no Brasil", diarias_exterior: "Diárias no exterior"};
  const anoAtual = ano === String(new Date().getFullYear());
  const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const mesBR = m => { const [a, mm] = m.split("-"); return MESES_LONGOS[+mm - 1] + " de " + a; };
  const barras = (lista, iv, rot, sub) => { const mx = Math.max(...lista.map(x => Math.max(x[iv], 0)), 1); return lista.map(x => `
      <div class="tp-linha">
        <div class="tp-tit"><b>${rot(x)}</b><span>${brl(x[iv])}</span></div>
        <span class="tp-barra"><i style="width:${(100 * Math.max(x[iv], 0) / mx).toFixed(1)}%"></i></span>
        ${sub ? `<small class="sub">${sub(x)}</small>` : ""}
      </div>`).join(""); };
  const NOMES_t = {passagens: "passagens aéreas", hospedagem: "hotéis", diarias_pais: "diárias no Brasil", diarias_exterior: "diárias no exterior"};
  const tiposTxt = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${NOMES_t[k]}: ${brl(v)}`).join(" · ");
  const cargoAg = (cargo, unid) => { const c = cargo.toLowerCase(); return /prefeit| de /.test(c) ? c : `${c} (${unid})`; };
  const quem = (nome, cargo, unid) => nome ? `<b>${esc(nome)}</b>, ${esc(cargoAg(cargo, unid))}` : `${esc(cargo)}, ${esc(unid)}`;
  const intAno = (VA.internacionais || []).filter(x => (x[0].match(/(\d{4})\s*$/) || [])[1] === ano);
  const dia25 = (V.despesas["2025"] || {}).tipos || {}, dia25t = (dia25.diarias_pais || 0) + (dia25.diarias_exterior || 0);
  const va25 = (VA.por_ano || {})["2025"] || 0;
  const ultimo = VA.meses && VA.meses[1];
  app.innerHTML = `
    <h1>Viagens da Prefeitura</h1>
    ${seloViagens(V)}
    <p class="sub">Quanto a Prefeitura de Juiz de Fora paga em passagens aéreas, hotéis e diárias quando servidores e autoridades viajam a trabalho, por secretaria, para onde vão e quem vende as passagens. A Câmara Municipal tem <a href="#/diarias">página própria</a>.</p>
    <div class="filtros">${anos.map(a => `<a class="${a === ano ? "on" : ""}" href="#/prefeitura/viagens/${a}">${a}${a === String(new Date().getFullYear()) ? " (até agora)" : ""}</a>`).join("")}</div>
    <div class="faixa-nums">
      <div><b>${reaisCurto(A.total)}</b><span>pagos em viagens em ${ano}${anoAtual ? `, até ${dataBR(A.ate)}` : ""}</span></div>
      <div><b>${reaisCurto(t("passagens"))}</b><span>só em passagens aéreas</span></div>
      <div><b>${reaisCurto(t("diarias_exterior"))}</b><span>em diárias para viagens ao exterior</span></div>
    </div>
    ${ultimo ? `<div class="info"><b>Atenção:</b> a lista oficial de viagens (com destino e motivo de cada uma) está publicada só até ${mesBR(ultimo)}. Os meses seguintes não aparecem no Portal da Transparência. E ela não mostra todas as viagens: em 2025, a lista soma ${brl(va25)} (diárias e outras despesas de viagem), mas o arquivo de despesas registra ${brl(dia25t)} só em diárias pagas no mesmo ano.</div>` : ""}
    <h2>Em que foi gasto</h2>
    ${barras(Object.entries(T).sort((a, b) => b[1] - a[1]).map(([k, v]) => [NOMES_T[k], v]), 1, x => esc(x[0]))}
    ${V.casos && V.casos.length ? `<h2>Na lupa</h2>` + V.casos.map(c => `
      <div class="info"><b>${esc(c.titulo)}</b><ul>${c.fatos.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
      ${c.perguntas && c.perguntas.length ? `<p><b>Perguntas sem resposta nos dados publicados:</b></p><ul>${c.perguntas.map(q => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}
      <small class="sub">Fonte: ${esc(c.fonte)}.${c.pedido_lai ? " " + esc(c.pedido_lai) + "." : ""}</small></div>`).join("") : ""}
    <h2>Viagens ao exterior em ${ano}</h2>
    <p class="sub">Diárias pagas para viagens internacionais. O arquivo de despesas não traz o destino; quando o texto do empenho fala do lugar, ele aparece abaixo.</p>
    ${A.exterior.length ? A.exterior.map(x => `<div class="tp-linha"><div class="tp-tit"><b>${esc(x[1])}</b><span>${brl(x[2])}</span></div><small class="sub">empenho de ${dataBR(x[0])}${x[3] ? " · " + esc(x[3]) : " · destino não informado"}</small></div>`).join("") : `<p class="sub">Nenhuma em ${ano}.</p>`}
    ${intAno.length ? `<p class="sub"><b>Na lista oficial de viagens</b> (só até ${mesBR(ultimo)}):</p>` + intAno.map(x => `<div class="tp-linha"><div class="tp-tit"><b>${esc(x[3])}</b><span>${brl(x[6])}</span></div><small class="sub">${quem(x[7], x[1], x[2])} · ${esc(x[0])} · ${esc(x[4])}</small></div>`).join("") : ""}
    <h2>Por secretaria</h2>
    <p class="sub">As passagens e hotéis de quase todas as secretarias são comprados pela Secretaria de Licitações e Contratos, por isso ela aparece no topo.</p>
    ${barras(A.secretarias.slice(0, 15), 1, x => esc(x[0]), x => tiposTxt(x[2]))}
    <h2>Quem vende as passagens e os hotéis</h2>
    ${barras(A.fornecedores, 2, x => `<a href="#/prefeitura/empresa/${ano}/${esc(x[1])}">${esc(x[0])}</a>`, x => `CNPJ ${esc(x[1])} · ${tiposTxt(x[3])}`)}
    ${VA.lancamentos ? `<h2>Para onde vão</h2>
    <p class="sub">Pela lista oficial de viagens, de ${mesBR(VA.meses[0])} a ${mesBR(ultimo)}: ${VA.lancamentos} lançamentos de ${VA.pessoas} pessoas, ${brl(VA.total)} no total. Das idas ao Rio de Janeiro, ${VA.ao_aeroporto_rio} são de motoristas e assessores levando autoridades ao aeroporto.</p>
    ${VA.destinos.slice(0, 12).map(d => `<div class="linha"><span class="nm">${esc(d[0])}</span><span class="vl">${d[1]} ${d[1] > 1 ? "viagens" : "viagem"} · ${brl(d[2])}</span></div>`).join("")}
    <h2>Quem passa mais dias fora</h2>
    <p class="sub">Somando as diárias da lista oficial (meia diária conta 0,5). Prefeita e secretários aparecem com nome, por serem agentes políticos; os demais servidores, só pelo cargo. Viajar muito não é, sozinho, sinal de problema: depende da função.</p>
    ${VA.mais_viajam.slice(0, 10).map(m => `<div class="tp-linha"><div class="tp-tit"><b>${m[6] ? esc(m[6]) + ", " + esc(cargoAg(m[0], m[1])) : esc(m[0]) + ", " + esc(m[1])}</b><span>${m[3].toLocaleString("pt-BR")} diárias</span></div><small class="sub">${m[2]} ${m[2] > 1 ? "viagens" : "viagem"} · ${brl(m[4])} no total · ${esc(m[5])}</small></div>`).join("")}
    <h2>As viagens mais caras da lista</h2>
    ${VA.maiores.slice(0, 8).map(x => `<div class="tp-linha"><div class="tp-tit"><b>${esc(x[3])}</b><span>${brl(x[6])}</span></div><small class="sub">${quem(x[7], x[1], x[2])} · ${esc(x[0])} · ${esc(x[4])}</small></div>`).join("")}` : ""}
    <div class="info"><b>Como ler:</b> os valores são o que já foi <b>pago</b>, somado como está no arquivo oficial de despesas, com reforços e anulações. Entram diárias (no Brasil e no exterior), passagens aéreas e hospedagens. <b>Não entram</b> o transporte de pacientes da Saúde, os ônibus fretados para eventos e a Câmara Municipal. Diárias são pagas a pessoas: o site mostra o nome só da prefeita e dos secretários municipais (agentes políticos); dos demais servidores, só o cargo. No arquivo oficial, os nomes das secretarias às vezes vêm cortados e os destinos com erro (como "Porto Alegre/RJ"); corrigimos só a grafia.</div>
    <p class="sub fonte-linha">Fontes: <a href="${FONTE_PREF}" target="_blank" rel="noopener">arquivos de despesas do Portal da Transparência</a> (dados até ${dataBR(A.ate)}) e <a href="https://www.pjf.mg.gov.br/transparencia/despesas_publicas/adiantamentos_viagens/viagens_administrativas/index.php" target="_blank" rel="noopener">Viagens Administrativas</a>${ultimo ? ` (publicadas até ${mesBR(ultimo)})` : ""}. Atualizado em ${esc(V.atualizado)}.</p>`;
}

// ---------- Coisas curiosas (lista curada à mão; cada número conferido nos empenhos do Portal da Transparência) ----------
// Para atualizar: confira os empenhos de novo antes de mudar qualquer valor.
const CURIOSAS = {
  dados_ate: "2026-11-06",
  itens: [
    {t: "Vigilância eletrônica do prédio do novo HPS, sem licitação", v: "valor não publicado", ic: "alerta",
     d: "A Prefeitura contratou sem licitação, por emergência (art. 75, inciso VIII, da Lei 14.133/2021), segurança eletrônica para a área do novo Hospital de Pronto Socorro, o antigo Hospital Regional: câmeras termográficas, videomonitoramento inteligente, central de monitoramento 24 horas e integração com a Guarda Municipal. O ato foi firmado em 12/11/2026 e publicado no Diário Oficial em 14/11. A vigilância do prédio era feita pelo Estado, que encerrou o contrato da empresa de segurança em setembro, segundo a Tribuna de Minas.",
     q: "Qual é o valor e o prazo do contrato? O ato publicado não informa. Se o Estado saiu em setembro, por que a contratação só saiu em novembro, e por emergência?",
     emp: "Dispensa 105/2026, processo eletrônico 9.918/2026", org: "Secretaria de Saúde", forn: "Torre Segurança Eletrônica e Monitoramento Ltda.",
     link: ["https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=147915", "ver o ato no Diário Oficial ›"]},
    {t: "Bonés para os agentes de trânsito", v: "R$ 134.277,80", ic: "pessoas",
     d: "Um único empenho de março de 2026, já pago, com a descrição \"boné branco (agentes)\". Em agosto há mais R$ 458 em bonés pretos para os técnicos.",
     q: "A descrição publicada fala só em bonés. Quantos foram comprados e por qual preço? O empenho inclui outras peças de uniforme?",
     emp: "2026NE00089, de 06/03/2026", org: "Secretaria de Transporte e Trânsito", forn: "Suporte Ind. e Com. de Artigos Militares Ltda.", busca: ["2026", "Suporte Ind e com de Art Militares"]},
    {t: "Kits lanche para os servidores do Demlurb", v: "R$ 3,77 milhões pagos", ic: "predios",
     d: "Pagos de janeiro de 2025 até novembro de 2026: R$ 1,94 milhão em 2025 e R$ 1,83 milhão em 2026. Parte disso, cerca de R$ 1,1 milhão, é de lanches de anos anteriores que só foram pagos depois (\"despesa de exercício anterior\"). Há ainda R$ 8,4 mil em lanches durante a calamidade das chuvas.",
     q: "Quantos kits são entregues por mês e a que preço? O serviço foi contratado por pregão eletrônico de 2023.",
     emp: "13 empenhos em 2025 e 2026 (por exemplo, 2025NE00058 e 2026NE00014)", org: "Demlurb", forn: "Padre Café Restaurante Ltda. ME", busca: ["2026", "Padre Cafe Restaurante"]},
    {t: "Fantasia do Zé Gotinha", v: "R$ 5.000,00", ic: "coracao",
     d: "Empenho de outubro de 2026 para uma fantasia do Zé Gotinha, o personagem das campanhas de vacinação, feita de espuma, fibra de vidro e lycra. Ainda não foi paga.",
     q: "Curiosidade pequena, mas mostra que até uma fantasia aparece nos gastos públicos.",
     emp: "2026NE04707, de 20/10/2026", org: "Secretaria de Saúde", forn: "Criativa Produtos Ltda.", busca: ["2026", "Criativa Produtos"]},
    {t: "Drones contra a dengue", v: "R$ 587 mil reservados", ic: "alerta",
     d: "Seis empenhos em 2026 para mapear focos do mosquito e aplicar larvicida com drones. Já foram pagos R$ 342 mil, incluindo R$ 149 mil de serviços de 2025. O contrato começou em agosto de 2025.",
     q: "Quantas áreas foram mapeadas e qual foi o resultado no número de casos?",
     emp: "6 empenhos em 2026 (por exemplo, 2026NE00712 e 2026NE04027)", org: "Secretaria de Saúde", forn: "Andrones Soluções Aéreas Ltda.", busca: ["2026", "Andrones Solucoes Aereas"]},
  ],
};
function pgCuriosas() {
  app.innerHTML = `
    <h1>Coisas curiosas</h1>
    <p class="sub">Gastos e contratações da Prefeitura que chamam a atenção. Não são irregularidades: são curiosidades que mostram como o dinheiro é usado no dia a dia. Cada informação foi conferida nos empenhos do Portal da Transparência (dados até ${dataBR(CURIOSAS.dados_ate)}) ou no Diário Oficial.</p>
    ${CURIOSAS.itens.map(x => `<div class="alerta-card">
      <div class="ac-topo"><span class="ac-tipo">${ic(x.ic)} ${esc(x.org)}</span><span class="ac-valor">${esc(x.v)}</span></div>
      <b class="ac-nome">${esc(x.t)}</b>
      <p>${esc(x.d)}</p>
      <p class="cu-perg"><b>Vale perguntar:</b> ${esc(x.q)}</p>
      <p><small class="sub">${x.link ? "Documento" : "Empenho"}: ${esc(x.emp)} · ${x.link ? "Contratada" : "Fornecedor"}: ${esc(x.forn)} · ${x.link ? `<a href="${esc(x.link[0])}" target="_blank" rel="noopener">${esc(x.link[1])}</a>` : `<a href="#/prefeitura/busca/${x.busca[0]}/${encodeURIComponent(x.busca[1])}">ver os lançamentos na busca de gastos ›</a>`}</small></p>
    </div>`).join("")}
    <div class="info">"Reservado" (empenhado) é o dinheiro separado para a despesa; "pago" é o que já saiu do caixa. Viu algo curioso nos gastos? Mande pelo botão do WhatsApp que a gente confere e pode entrar aqui.</div>`;
}

// ---------- PAC em Juiz de Fora (lista curada à mão em 30/11/2026) ----------
// Entram só as obras em que um documento oficial liga o dinheiro ao PAC: o texto do empenho, o ato no Diário Oficial
// ou o termo de compromisso federal citado no empenho. Valores de 2026 somados nos empenhos do arquivo oficial de despesas.
// Para atualizar: some de novo os empenhos (campo emp) no arquivo de despesas antes de mudar qualquer valor.
const PAC_JF = {
  dados_ate: "2026-11-19",
  grupos: [
    ["drenagem", "Drenagem e esgoto (contra enchentes)"],
    ["social", "Trabalho social com os moradores das obras"],
    ["outras", "Outras obras e projetos"],
  ],
  obras: [
    {g: "drenagem", t: "Macrodrenagem e esgoto do Bairro Industrial (Córrego Humaitá)", bairro: "Industrial, Zona Norte", forn: "ETC Empreendimentos e Tecnologia em Construções Ltda.", cnpj: "03193191000143",
     e: 77164950.52, p: 906906.84, emp: "2026NE00117", busca: "ETC Empreendimentos", como: "Concorrência 020/2025",
     pac: "Termo de compromisso federal 1098.077-54/2024 (citado no empenho); o trabalho social desta obra é pago \"com recursos do PAC\", segundo o Diário Oficial",
     d: "Projeto e obra em contrato único (contratação integrada). O empenho começou em R$ 88,2 milhões e foi reduzido em R$ 11 milhões ao longo do ano. Em março a empresa fazia vistorias nos imóveis das ruas José Marangon e Augusto Marinas antes de começar."},
    {g: "drenagem", t: "Córrego São Pedro, 1ª fase", bairro: "Mariano Procópio, Zona Nordeste", forn: "Almeida Sapata Engenharia e Construções Ltda.", cnpj: "66748955000130",
     e: 21026479.09, p: 0, emp: "2026NE00137", busca: "Almeida Sapata", como: "Contratação emergencial, sem licitação",
     pac: "Mesmo termo de compromisso federal 1098.077-54/2024 (citado no empenho); a Prefeitura anunciou a obra como do PAC, \"a custo zero para o município\"",
     d: "Contrato assinado em 19/03/2026, com prazo de 12 meses: ampliar a canalização entre a linha férrea e a Av. Brasil, trocar travessias e fazer reservatório com bombeamento na Rua Feliciano Pena. As obras começaram em março, segundo a imprensa, mas até 19/11 nenhum pagamento aparece no arquivo oficial. A 2ª fase (Democrata, Vale do Ipê e Borboleta) chegou a ter R$ 36,7 milhões reservados para o Consórcio Córrego São Pedro em abril, também sem licitação, e o empenho foi anulado no mesmo ano."},
    {g: "drenagem", t: "Macrodrenagem e esgoto de Santa Luzia (bacia do Ipiranga)", bairro: "Santa Luzia, Zona Sul", forn: "Consórcio Macrodrenagem Santa Luzia", cnpj: "66425436000130",
     e: 13225511.41, p: 0, emp: "2026NE00193", busca: "Macrodrenagem Santa Luzia", como: "Concorrência 026/2025",
     pac: "O empenho diz \"PAC Drenagem\"", ato: [149298, "22/12/2026"],
     d: "Contrato RESCINDIDO em 22/12/2026, sem a obra começar. O contrato n.º 01.2026.050, de R$ 161,7 milhões, foi assinado em 27/04/2026 para projeto e obra (contratação integrada). Segundo a decisão da Secretaria de Obras publicada no PNCP, o consórcio não concluiu a fase de projetos no prazo de um mês que ofereceu na licitação; a rescisão foi feita em comum acordo, com multa de no máximo R$ 202,3 mil, e até 23/12 a obra não tinha sido contratada de novo. Em 2026 foram reservados R$ 13,2 milhões e nada foi pago até 19/11. Veja o sinal de alerta."},
    {g: "social", t: "Trabalho social da obra do Bairro Industrial", bairro: "Industrial", forn: "EMCASA (empresa municipal de habitação)", cnpj: "23871429000150",
     e: 710387.20, p: 270269.55, emp: "2026NE00052", busca: "trabalho social industrial", como: "Dispensa 110/2025 (sem licitação, por ser empresa do próprio município)",
     pac: "O empenho e o Diário Oficial dizem \"com recursos do PAC\"", ato: [136095, "04/11/2025"],
     d: "Acompanhamento das famílias atingidas pela obra, exigido nos contratos do PAC."},
    {g: "social", t: "Trabalho social da obra de Santa Luzia", bairro: "Santa Luzia", forn: "EMCASA (empresa municipal de habitação)", cnpj: "23871429000150",
     e: 1031444.82, p: 0, emp: "2026NE00261", busca: "santaluzia", como: "Dispensa 060/2026",
     pac: "O empenho diz \"recurso PAC\"; o Diário Oficial cita o PAC Cidades Sustentáveis e Resilientes", ato: [143120, "17/06/2026"], d: ""},
    {g: "social", t: "Trabalho social da obra do Córrego São Pedro", bairro: "São Pedro", forn: "EMCASA (empresa municipal de habitação)", cnpj: "23871429000150",
     e: 809423.68, p: 0, emp: "2026NE00263", busca: "trabalho social sao pedro", como: "Dispensa 062/2026",
     pac: "O empenho diz \"recurso PAC\"; o Diário Oficial cita o PAC Cidades Sustentáveis e Resilientes", ato: [143174, "18/06/2026"], d: ""},
    {g: "outras", t: "Casa da Mulher Brasileira", bairro: "", forn: "União Engenharia Ltda.", cnpj: "13401652000180",
     e: 7097778.41, p: 1517272.90, emp: "2026NE00001", busca: "casa da mulher brasileira", org: "Secretaria Especial das Mulheres", como: "Concorrência 035/2025",
     pac: "O empenho diz \"PAC\"", d: "Construção do centro de atendimento a mulheres em situação de violência. É a obra do PAC com mais dinheiro já pago em 2026."},
    {g: "outras", t: "Escola em tempo integral de 5 salas", bairro: "Marilândia", forn: "LBD Engenharia Ltda.", cnpj: "20743945000100",
     e: 3180057.25, p: 0, emp: "2026NE00002 e 2026NE00007", busca: "LBD Engenharia", como: "Concorrência 009/2025",
     pac: "O empenho e o Diário Oficial dizem \"FNDE/Novo PAC\"", ato: [135788, "25/10/2025"], d: "Projeto e obra em contrato único. Nada pago até 19/11."},
    {g: "outras", t: "Regularização fundiária do Jardim Gaúcho", bairro: "Jardim Gaúcho", forn: "EMCASA (empresa municipal de habitação)", cnpj: "23871429000150",
     e: 702962.91, p: 426596.26, emp: "2026NE00051", busca: "reurb habitacao", como: "Dispensa 116/2024",
     pac: "O empenho diz \"Novo PAC\" (proposta 56000001781/2023)", d: "Estudos para dar escritura aos moradores de uma área de interesse social (REURB-S)."},
    {g: "outras", t: "Projeto de restauro do Museu Mariano Procópio", bairro: "Mariano Procópio", forn: "Land5 Arquitetura e Urbanismo Ltda.", cnpj: "40851323000103",
     e: 298799.99, p: 0, emp: "2026NE00084 e 2026NE00085", busca: "Land5 Arquitetura", como: "Concorrência 012/2025",
     pac: "O empenho e o Diário Oficial dizem \"Novo PAC 2023\"", ato: [139525, "21/02/2026"], d: "Só o projeto: fachadas, drenagem do entorno e acessibilidade do prédio e do parque."},
  ],
  // contenção de encostas: notícias de fev/2026 e empenhos depois disso (o empenho não cita o programa)
  encostas: {
    valor: 21.6e6, familias: 2168,
    olavo: {e: 4351993.93, emp: "2026NE00364", data: "09/10/2026", forn: "Barra Nova Engenharia Ltda.", como: "Concorrência 011/2026", ante: 151091.25, ante_emp: "2026NE00206"},
  },
  diario: [
    [125823, "01/01/2025", "Decreto 16.965 cria o Comitê de Gestão Institucional do PAC, para ajudar a prefeita nas decisões sobre o programa."],
    [135897, "29/10/2025", "Convênio com a Cesama no PAC 3 (termo de compromisso 968373/2024), para as duas fazerem juntas as obras de saneamento."],
    [140448, "21/03/2026", "Decreto 17.738 cria um grupo de trabalho para o acompanhamento social das obras de drenagem e contenção de encostas do Novo PAC."],
    [149298, "22/12/2026", "Rescisão em comum acordo do contrato da macrodrenagem e do esgoto de Santa Luzia (n.º 01.2026.050, R$ 161,7 milhões), com o Consórcio Macrodrenagem Santa Luzia, a partir da publicação no PNCP."],
  ],
  noticias: [
    ["https://tmc.com.br/brasil/r-216-mi-do-pac-para-encostas-em-juiz-de-fora-seguem-bloqueados-ha-11-meses/", "TMC, 25/02/2026", "R$ 21,6 mi do PAC para encostas seguem bloqueados há 11 meses"],
    ["https://tribunademinas.com.br/noticias/cidade/26-02-2026/r-600-milhoes-em-obras-nao-chegaram-a-tempo-de-amenizar-tragedia-em-juiz-de-fora.html", "Tribuna de Minas, 26/02/2026", "R$ 600 milhões em obras não chegaram a tempo de amenizar tragédia"],
    ["https://tribunademinas.com.br/noticias/cidade/20-03-2026/empresa-e-contratada-por-r-22-milhoes-para-dar-inicio-as-obras-de-macrodrenagem-do-corrego-sao-pedro.html", "Tribuna de Minas, 20/03/2026", "Empresa é contratada por R$ 22 milhões para as obras do Córrego São Pedro"],
    ["https://www.itatiaia.com.br/juizdefora/pac-em-juiz-de-fora-andamento-de-obras-no-industrial-e-mariano-procopio/", "Itatiaia, 28/03/2026", "PAC em Juiz de Fora: andamento de obras no Industrial e Mariano Procópio"],
    ["https://www.itatiaia.com.br/juizdefora/obras-de-macrodrenagem-na-zona-sul-de-juiz-de-fora-recebem-recursos-do-pac/", "Itatiaia, 14/10/2025", "Obras de macrodrenagem na Zona Sul recebem recursos do PAC"],
  ],
};
const atoPJF = id => `https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=${id}`;
function pgPac() {
  const P = PAC_JF, tot = P.obras.reduce((s, o) => s + o.e, 0), pago = P.obras.reduce((s, o) => s + o.p, 0);
  const E = P.encostas;
  const card = o => `<div class="alerta-card">
      <div class="ac-topo"><span class="ac-tipo">${ic("predios")} ${esc(o.bairro || o.org || "")}</span><span class="ac-valor">${reais(o.e)}</span></div>
      <b class="ac-nome">${esc(o.t)}</b>
      <div class="tp-linha"><div class="tp-tit"><span>${o.p ? `${reais(o.p)} pagos (${pctTx(o.p, o.e)})` : "<b>nada pago</b> até " + dataBR(P.dados_ate)}</span></div>${barra2(o.p, o.e)}</div>
      ${o.d ? `<p>${esc(o.d)}</p>` : ""}
      <p><small class="sub">Empresa: <a href="#/prefeitura/empresa/2026/${o.cnpj}">${esc(o.forn)}</a> · ${esc(o.como)} · empenho ${esc(o.emp)} · <a href="#/prefeitura/busca/2026/${encodeURIComponent(o.busca || o.emp)}">conferir na busca</a>${o.ato ? ` · <a href="${atoPJF(o.ato[0])}" target="_blank" rel="noopener">ato de ${o.ato[1]} no Diário Oficial ›</a>` : ""}</small></p>
      <p><small class="sub"><b>Por que é PAC:</b> ${esc(o.pac)}.</small></p>
    </div>`;
  app.innerHTML = `
    <h1>PAC em Juiz de Fora</h1>
    <p class="sub">O PAC (Novo Programa de Aceleração do Crescimento) é o programa de obras do governo federal. O dinheiro vem de Brasília, mas quem licita, contrata e fiscaliza a obra é a Prefeitura. Aqui estão as obras do PAC que aparecem nos gastos da Prefeitura em 2026: quanto foi reservado, quanto já foi pago e quem foi contratado.</p>
    <div class="faixa-nums">
      <div><b>${reais(tot)}</b><span>reservados (empenhados) em 2026 em ${P.obras.length} obras e serviços ligados ao PAC</span></div>
      <div><b>${reais(pago)}</b><span>já pagos até ${dataBR(P.dados_ate)} (${pctTx(pago, tot)})</span></div>
      <div><b>R$ 426,7 mi</b><span>destinados a Juiz de Fora pelo Ministério das Cidades em drenagem e encostas, segundo o próprio ministério (fev/2026)</span></div>
    </div>
    <div class="alerta-card">
      <div class="ac-topo"><span class="ac-tipo">${ic("alerta")} Contenção de encostas</span><span class="ac-valor">${reaisCurto(E.valor)}</span></div>
      <b class="ac-nome">O dinheiro das encostas ficou travado por falta de projeto</b>
      <p>Em fevereiro de 2026, na semana da tragédia das chuvas, a imprensa mostrou que R$ 21,6 milhões do PAC para conter encostas no Graminha, na Vila Olavo Costa e na Cidade do Sol estavam bloqueados havia 11 meses. O termo foi assinado em julho de 2024, mas o dinheiro só sai depois que a Prefeitura entrega o projeto básico aprovado, e o prazo, que era abril de 2025, foi adiado várias vezes. As obras atenderiam ${fmt(E.familias)} famílias em área de risco.</p>
      <p>Depois disso, os gastos oficiais mostram um anteprojeto para a encosta do Olavo Costa contratado sem licitação em abril (${reais(E.olavo.ante)}, empenho ${E.olavo.ante_emp}) e, em ${E.olavo.data}, a obra contratada: <b>${reais(E.olavo.e)}</b> para a ${esc(E.olavo.forn)} (${esc(E.olavo.como)}, empenho ${E.olavo.emp}), ainda sem pagamento. Os empenhos não citam o PAC, por isso esses valores não entram na soma acima. Não encontramos empenho de 2026 para as obras do Graminha e da Cidade do Sol.</p>
      <p class="cu-perg"><b>Vale perguntar:</b> o projeto do Graminha e da Cidade do Sol já foi aprovado pelo Ministério das Cidades? O dinheiro foi liberado ou o prazo venceu?</p>
    </div>
    ${P.grupos.map(([g, nome]) => `<h2>${esc(nome)}</h2>${P.obras.filter(o => o.g === g).map(card).join("")}`).join("")}
    <h2>No Diário Oficial</h2>
    ${P.diario.map(([id, d, x]) => `<div class="ag-item fala"><div class="ag-tx"><small class="sub">${d}</small><p>${esc(x)}</p><div class="ag-bt"><a href="${atoPJF(id)}" target="_blank" rel="noopener">ver o ato ›</a></div></div></div>`).join("")}
    <div class="info"><b>Como ler:</b> "reservado" (empenhado) é o dinheiro separado no orçamento para a obra; "pago" é o que já saiu do caixa. Em obra grande, a empresa recebe por etapa medida, então é normal o pago começar baixo. Mas obra que começou em março sem nenhum pagamento até novembro merece uma pergunta. Entram só obras em que o empenho, o Diário Oficial ou o termo de compromisso federal citado no empenho ligam o dinheiro ao PAC; pode haver outras obras do programa que o arquivo oficial não identifica. Os valores são de 2026; o que foi gasto em anos anteriores não aparece aqui.</div>
    <h2>Para saber mais</h2>
    ${P.noticias.map(([u, f, t]) => `<p><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a> <small class="sub">· ${esc(f)}</small></p>`).join("")}
    <p class="sub fonte-linha">Fontes: <a href="${FONTE_PREF}" target="_blank" rel="noopener">arquivos de despesas do Portal da Transparência de Juiz de Fora</a> (dados até ${dataBR(P.dados_ate)}), <a href="https://www.pjf.mg.gov.br/e_atos/e_atos.php" target="_blank" rel="noopener">Diário Oficial do Município</a> e <a href="https://www.gov.br/casacivil/pt-br/novopac" target="_blank" rel="noopener">página do Novo PAC no governo federal</a>. Veja também <a href="#/prefeitura/chuvas">o dinheiro das chuvas</a> e <a href="#/prefeitura/obras">obras: previsto x feito</a>.</p>`;
}

// ---------- Imóveis alugados pela Prefeitura (lista curada; valores conferidos nos empenhos do Portal da Transparência) ----------
// pago = pago em 2026 até a data dos dados, nos empenhos de aluguel daquele locador. Para atualizar, conferir de novo.
const ALUGUEIS_PJF = {
  dados_ate: "2026-11-06",
  hps: {mensal: 217460.73, mensal_antes: 208810.14, pago_2026: 1896592.44, atrasado_2025: 626430.42, locador: "Cotresa S/A", doc: "21.557.889/0001-82"},
  lista: [
    ["Esdeva (Associação Propagadora Esdeva)", "Av. Barão do Rio Branco, 3.520, Passos", "Secretaria de Turismo (endereço que a própria secretaria usa nos editais; o valor inclui parcelas de 2025 pagas em 2026)", 480000.00],
    ["Instituto Educacional Allan Kardec", "Rua Almirante Barroso, 155, Paineiras", "Escola Municipal Nilo Camilo Ayupe", 249329.22],
    ["Ribeiro & Arrabal Negócios Imobiliários", "dois imóveis", "CRAS Sul (Ipiranga) e Centro POP, para a população em situação de rua", 235304.92],
    ["Pattaya Gestão Imobiliária", "Rua Marechal Deodoro, 230, salas", "Plano de saúde dos servidores (PAS) e Cursos Populares para Concursos (CPC)", 180609.45],
    ["Aldeias Infantis SOS Brasil", "Av. Juiz de Fora, 667, Grama", "Escola Municipal Georg Rodenbach", 176096.50],
    ["Asa Gestão Patrimonial", "Rua Espírito Santo, 521, Centro", "Escolas Santa Catarina Labouré e Murilo Mendes, depois que a Defesa Civil interditou os prédios", 164000.00],
    ["Pirâmide Imobiliária", "Av. Brasil, 560, Centro", "Arquivo Histórico da Prefeitura e outros setores (inclui R$ 137,6 mil do aluguel de setembro a dezembro de 2025, pago em 2026, e IPTU)", 254209.54],
    ["Universal Imóveis", "dois imóveis, um na Rua Marechal Floriano Peixoto, 768/778", "CREAS Norte e CAPS II Leste", 112400.00],
    ["Dex Participações", "Costa Carvalho", "CRAS Sudeste", 101379.05],
    ["Dinda e Netos Sociedade Imobiliária", "Rua Gilberto de Alencar, 26, Centro", "CAPS III AD (álcool e drogas)", 95200.00],
    ["Farias Empresarial", "Rua Marechal Deodoro, 57, 2º e 3º andares", "Escola Municipal Adenilde Petrina Bispo (Santa Cândida)", 88220.00],
    ["Conselho Central Diocesano (SSVP)", "Rua Paulo Garcia, 627, Benfica", "Escola Municipal Maria das Dores Lizardo", 78146.40],
    ["B2M Participações", "Rua Carlos Chagas, 57, São Mateus", "CAPS IJ (atendimento psicossocial infantojuvenil)", 73728.00],
    ["S Caetano Construtora", "Rua Dom Pedro II, 222, Mariano Procópio", "CAEE Centro (atendimento educacional especializado)", 64838.87],
    ["Cap Participações", "Linhares", "CRAS Leste", 56640.00],
    ["Líder Negócios Imobiliários", "Av. Presidente Itamar Franco, 982, Centro", "Farmácia Central (abastecimento de medicamentos)", 56600.35],
    ["Martins Oliveira Imobiliária", "Rua Marília, 303, Benfica", "Casa de Leitura Delfina Fonseca Lima", 38414.85],
    ["Almar Imóveis", "Rua Porto das Flores, 276, Santa Luzia", "Secretaria de Desenvolvimento Urbano (Sedupp)", 32320.72],
    ["Fábrica de Tecidos São João Evangelista", "Rua Coronel Assis, 15, Floresta", "Escola Municipal Carolina de Assis", 31726.26],
    ["Igreja Batista do Ipiranga", "Rua Capitão Antônio Carias, 36, Ipiranga", "Anexo da Escola Municipal Jardim de Alá", 28574.70],
    ["Mitra Arquidiocesana de Juiz de Fora", "Rua Raulina Magalhães, 40, Grajaú", "Escola Municipal Antônio Faustino", 27166.67],
    ["Centauro Administração de Imóveis", "Rua Abílio Gomes, 33, Francisco Bernardino", "Regional Nordeste de fiscalização da Sedupp", 26408.82],
    ["DDJ Participações", "Linhares", "CRAS Leste (parcelas de 2025 pagas em 2026)", 21328.00],
    ["Instituto Jesus", "Rua Inácio Gama, 813, Nossa Senhora de Lourdes", "UBS do bairro de Lourdes", 17618.65],
    ["R. A. Arbex Gestão Imobiliária", "Av. Sete de Setembro, 768, Costa Carvalho", "Secretaria de Segurança Pública", 11269.54],
    ["HGD Empreendimentos Imobiliários", "Av. Barão do Rio Branco, 2.390, salas 1801 a 1808", "JFPREV (previdência dos servidores)", 10000.00],
    ["Construtora Vankur", "Rua José Lourenço Kelmer, 1.300, sala 203, São Pedro", "Sedupp", 6000.00],
    ["Big Ben Administração de Imóveis", "Av. Presidente Itamar Franco, 996, Centro", "Procon (Agência de Proteção e Defesa do Consumidor)", 3000.00],
  ],
};
function pgAlugueisPJF() {
  const A = ALUGUEIS_PJF, H = A.hps;
  const brl = v => "R$ " + v.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const tot = A.lista.reduce((s, x) => s + x[3], 0) + H.pago_2026 + H.atrasado_2025;
  const mx = Math.max(...A.lista.map(x => x[3]));
  app.innerHTML = `
    <h1>Imóveis alugados pela Prefeitura</h1>
    <p class="sub">Prédios e salas que a Prefeitura aluga para escolas, postos de saúde, CRAS, CAPS e secretarias, com o valor pago em 2026 (até ${dataBR(A.dados_ate)}). Cada valor foi conferido nos empenhos do Portal da Transparência. Não inclui o aluguel social pago às famílias.</p>
    <div class="faixa-nums">
      <div><b>${reaisCurto(tot)}</b><span>pagos em aluguel de imóveis em 2026 nos imóveis desta lista</span></div>
      <div><b>${A.lista.length + 1}</b><span>locadores diferentes</span></div>
      <div><b>${brl(H.mensal)}</b><span>é o aluguel de um único prédio: o do HPS</span></div>
    </div>
    <div class="alerta-card">
      <div class="ac-topo"><span class="ac-tipo">Secretaria de Saúde · dispensa de licitação 125/2022</span><span class="ac-valor">${brl(H.mensal)}/mês</span></div>
      <b class="ac-nome">Hospital de Pronto Socorro (HPS) Dr. Mozart Geraldo Teixeira</b>
      <p>O prédio onde funcionam o HPS e o Departamento de Internação Domiciliar é alugado da empresa ${esc(H.locador)} (CNPJ ${esc(H.doc)}). Desde agosto de 2026, com o reajuste feito na prorrogação do contrato, o aluguel é de ${brl(H.mensal)} por mês (antes eram ${brl(H.mensal_antes)}), cerca de ${reaisCurto(H.mensal * 12)} por ano. É, de longe, o maior aluguel da Prefeitura.</p>
      <div class="nb-conta">
        <div><small>Aluguéis de 2026 já pagos</small><b>${brl(H.pago_2026)}</b></div>
        <div><small>Três parcelas de 2025 pagas só em 2026</small><b>${brl(H.atrasado_2025)}</b></div>
        <div><small>Total pago em 2026</small><b>${brl(H.pago_2026 + H.atrasado_2025)}</b></div>
      </div>
      <p class="cu-perg"><b>Vale perguntar:</b> há quantos anos o HPS funciona em prédio alugado? Quanto custaria ter um prédio próprio? Por que parcelas de 2025 só foram pagas em 2026?</p>
      <p><small class="sub"><a href="#/prefeitura/busca/2026/Cotresa">Ver os pagamentos à Cotresa na busca de gastos ›</a></small></p>
    </div>
    <h2>Os outros imóveis alugados</h2>
    ${A.lista.slice().sort((a, b) => b[3] - a[3]).map(([loc, end, uso, v]) => `
      <div class="tp-linha">
        <div class="tp-tit"><b>${esc(uso)}</b><span>${brl(v)}</span></div>
        <span class="tp-barra"><i style="width:${(100 * v / mx).toFixed(1)}%"></i></span>
        <small class="sub">${esc(end)} · locador: <a href="#/prefeitura/busca/2026/${encodeURIComponent(loc.split(" (")[0])}">${esc(loc)}</a></small>
      </div>`).join("")}
    <div class="info"><b>Lei da placa:</b> desde setembro de 2026, uma lei municipal proposta pela vereadora Roberta Lopes e sancionada pela prefeita obriga os imóveis alugados pela Prefeitura a exibir na entrada o valor mensal do aluguel, o dono ou a imobiliária, a vigência do contrato e o que funciona no local. <a href="https://www.acessa.com/cidade/2026/09/340757-juiz-de-fora-passa-a-exigir-valor-da-locacao-na-porta-de-predios-publicos.html" target="_blank" rel="noopener">Notícia no Acessa.com</a>. Passou por um desses prédios? Veja se a placa está lá.</div>
    <div class="info"><b>Como ler:</b> os valores são o que foi pago em 2026 até ${dataBR(A.dados_ate)}, e alguns incluem parcelas atrasadas de 2025. Alugar imóvel para serviço público é permitido e muitas vezes necessário, como quando a Defesa Civil interdita uma escola. Alguns empenhos de aluguel aparecem no Portal sem o nome do locador e ficaram fora desta lista. Desde 18/11/2026 o site da Prefeitura recusa o acesso do nosso robô, por isso os dados param em ${dataBR(A.dados_ate)}.</div>`;
}

// ---------- Previdência dos servidores (JFPREV): multas, juros e parcelamentos (conferido nos empenhos) ----------
const PREV_JF = {
  dados_ate: "2026-11-06",
  memorando: {multa: 6163166.22, juros: 4889345.97},
  atraso26: [
    {t: "Multa pelo atraso no repasse do Imposto de Renda de setembro a dezembro e do 13º de 2025", v: 1812652.48, emp: "2026NE00717"},
    {t: "Correção pelo mesmo atraso", v: 184901.72, emp: "2026NE00718"},
    {t: "Multa pelo atraso no repasse do Imposto de Renda de junho de 2026", v: 196429.57, emp: "2026NE01042"},
  ],
  parcel: {p2025: 18181910.60, p2026: 43493784.90},
};
function pgPrevidencia() {
  const P = PREV_JF, brl = v => "R$ " + v.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const mem = P.memorando.multa + P.memorando.juros, a26 = P.atraso26.reduce((s, x) => s + x.v, 0);
  app.innerHTML = `
    <h1>A conta da previdência dos servidores</h1>
    <p class="sub">O JFPREV é o instituto que paga as aposentadorias e pensões dos servidores municipais. A Prefeitura precisa repassar a ele, todo mês, a sua contribuição e o Imposto de Renda descontado dos aposentados. Quando o repasse atrasa ou fica abaixo do devido, vêm multa, juros e parcelamento. Todos os números abaixo foram conferidos nas notas de empenho do Portal da Transparência (dados até ${dataBR(P.dados_ate)}).</p>
    <div class="faixa-nums">
      <div><b>${reaisCurto(mem + a26)}</b><span>pagos ao JFPREV só em multas, juros e correção desde 2025</span></div>
      <div><b>${reaisCurto(P.parcel.p2025 + P.parcel.p2026)}</b><span>pagos em parcelas de dívidas antigas com o JFPREV em 2025 e 2026</span></div>
      <div><b>R$ 135 milhões</b><span>em débitos parcelados em 60 meses no fim de 2025</span></div>
    </div>
    <div class="alerta-card">
      <div class="ac-topo"><span class="ac-tipo">${ic("alerta")} Secretaria de Recursos Humanos · março de 2025</span><span class="ac-valor">${brl(mem)}</span></div>
      <b class="ac-nome">Multas e juros pagos ao JFPREV em 2025</b>
      <p>Quatro empenhos de março de 2025, citando o Memorando 3180/2025, foram feitos "para pagamento de multa" e "para pagamento de juros" ao JFPREV. Todos já foram pagos.</p>
      <div class="nb-conta">
        <div><small>Multas (2025NE00125 e 2025NE00128)</small><b>${brl(P.memorando.multa)}</b></div>
        <div><small>Juros (2025NE00126 e 2025NE00129)</small><b>${brl(P.memorando.juros)}</b></div>
        <div><small>Total</small><b>${brl(mem)}</b></div>
      </div>
      <p class="cu-perg"><b>Vale perguntar:</b> as notas não dizem a que se referem as multas. De quais meses eram os repasses e por que atrasaram? O que diz o Memorando 3180/2025?</p>
      <p><small class="sub"><a href="#/prefeitura/busca/2025/Juiz%20de%20Fora%20Previdencia">Ver os lançamentos de 2025 na busca de gastos ›</a></small></p>
    </div>
    <div class="alerta-card">
      <div class="ac-topo"><span class="ac-tipo">${ic("alerta")} Secretaria da Fazenda · 2026</span><span class="ac-valor">${brl(a26)}</span></div>
      <b class="ac-nome">Em 2026, multas com o motivo escrito: atraso</b>
      <p>Nestas notas a própria Prefeitura escreveu o motivo: atraso no repasse do Imposto de Renda retido dos aposentados e pensionistas, que pertence ao JFPREV.</p>
      ${P.atraso26.map(x => `<div class="tp-linha"><div class="tp-tit"><b>${esc(x.t)}</b><span>${brl(x.v)}</span></div><small class="sub">Empenho ${esc(x.emp)}, já pago</small></div>`).join("")}
      <p class="cu-perg"><b>Vale perguntar:</b> mesmo depois do parcelamento de dezembro de 2025, o repasse de junho de 2026 também atrasou. Os repasses de 2026 estão em dia agora?</p>
      <p><small class="sub"><a href="#/prefeitura/busca/2026/Juiz%20de%20Fora%20Previdencia">Ver os lançamentos de 2026 na busca de gastos ›</a></small></p>
    </div>
    <h2>Os parcelamentos</h2>
    <p>A Prefeitura já pagava um parcelamento antigo de débitos com o JFPREV, que as próprias notas explicam como "devido a repasses de recursos insuficientes": a parcela principal é de ${brl(1637079.23)} por mês, mais juros e correção. Em dezembro de 2025 a Câmara aprovou um novo parcelamento, ratificado pela Lei 15.267/2025, com quatro termos (0862, 0865, 0866 e 0867/2025).</p>
    <div class="nb-conta">
      <div><small>Pago em parcelamentos em 2025</small><b>${brl(P.parcel.p2025)}</b></div>
      <div><small>Pago em parcelamentos em 2026 (até ${dataBR(P.dados_ate)})</small><b>${brl(P.parcel.p2026)}</b></div>
    </div>
    <p>Segundo o diretor-presidente do JFPREV, em entrevista à Tribuna de Minas, o novo parcelamento soma cerca de R$ 135 milhões, em 60 parcelas de cerca de R$ 2,25 milhões corrigidas pelo IPCA mais juros. Entram nele a contribuição suplementar de maio a agosto de 2025 (R$ 61 milhões), o aporte para o déficit de junho a agosto de 2025 (R$ 12,4 milhões), o Imposto de Renda dos aposentados não repassado de junho a dezembro de 2024 e de maio a agosto de 2025 (R$ 52,7 milhões) e repasses de 2022 e 2023 previstos na Lei da Transação (R$ 8,8 milhões). <a href="https://tribunademinas.com.br/noticias/politica/12-12-2025/jfprev-explica-deficit-atuarial-e-debitos-que-serao-parcelados-pela-prefeitura.html" target="_blank" rel="noopener">Matéria da Tribuna de Minas</a>.</p>
    <div class="info"><b>Na Câmara:</b> em outubro de 2025 o plenário aprovou o Pedido de Informação 309/2025, que pede à Prefeitura os empenhos e pagamentos das contribuições ao JFPREV de 2022 a 2025, mês a mês e por secretaria, citando atrasos sobretudo na Educação e na Saúde. <a href="https://www.camarajf.mg.gov.br/sal/mostrapfs.php?n=153758" target="_blank" rel="noopener">Ver o pedido</a>.</div>
    <div class="info"><b>Como ler:</b> multa, juros e correção são dinheiro público que sai da Prefeitura e entra no próprio instituto de previdência do Município; não é dinheiro que some, mas é dinheiro que poderia ir para outras áreas se os repasses estivessem em dia. Os parcelamentos pagam dívidas reconhecidas e são legais. A Prefeitura pode explicar cada caso. Desde 18/11/2026 o site da Prefeitura recusa o acesso do nosso robô, por isso os dados param em ${dataBR(P.dados_ate)}.</div>`;
}

// ---------- Investimentos: previsto x feito (Siconfi, RREO Anexo 1, linha Investimentos) ----------
const OBRAS_PREV = {
  anos: [
    {ano: "2024", ini: 235.06, atu: 419.07, emp: 272.85, liq: 247.26, pago: 243.64, obs: "ano fechado"},
    {ano: "2025", ini: 408.02, atu: 590.73, emp: 301.76, liq: 283.49, pago: 278.87, obs: "ano fechado"},
    {ano: "2026", ini: 734.15, atu: 784.39, emp: 419.21, liq: 159.57, pago: 155.92, obs: "só até agosto"},
  ],
};
function pgObrasPrevistas() {
  const M = v => "R$ " + v.toLocaleString("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1}) + " mi";
  const pc = (a, b) => Math.round(100 * a / b) + "%";
  const A = OBRAS_PREV.anos, a25 = A[1];
  app.innerHTML = `
    <h1>Obras e investimentos: previsto x feito</h1>
    <p class="sub">"Investimentos" é a parte do orçamento para obras, reformas, compra de equipamentos e veículos. Comparamos o que a Prefeitura previu no orçamento com o que de fato foi feito, pelos relatórios oficiais que ela mesma envia ao Tesouro Nacional (Siconfi, Relatório Resumido da Execução Orçamentária).</p>
    <div class="faixa-nums">
      <div><b>${pc(a25.liq, a25.atu)}</b><span>do orçamento de investimentos de 2025 virou obra ou compra entregue (liquidada)</span></div>
      <div><b>${M(a25.atu - a25.liq)}</b><span>previstos para investimentos em 2025 que não foram executados no ano</span></div>
      <div><b>${M(A[2].ini)}</b><span>previstos para 2026, quase o dobro de 2025</span></div>
    </div>
    ${A.map(x => `<div class="alerta-card">
      <div class="ac-topo"><span class="ac-tipo">${x.ano} · ${x.obs}</span><span class="ac-valor">${pc(x.liq, x.atu)} feito</span></div>
      <div class="tp-linha"><div class="tp-tit"><b>Previsto (orçamento atualizado)</b><span>${M(x.atu)}</span></div><span class="tp-barra"><i style="width:100%"></i></span></div>
      <div class="tp-linha"><div class="tp-tit"><b>Contratado (empenhado)</b><span>${M(x.emp)}</span></div><span class="tp-barra"><i style="width:${(100 * x.emp / x.atu).toFixed(1)}%"></i></span></div>
      <div class="tp-linha"><div class="tp-tit"><b>Entregue (liquidado)</b><span>${M(x.liq)}</span></div><span class="tp-barra"><i style="width:${(100 * x.liq / x.atu).toFixed(1)}%"></i></span></div>
      <small class="sub">Orçamento aprovado no início do ano: ${M(x.ini)} · pago: ${M(x.pago)}</small>
    </div>`).join("")}
    <p class="cu-perg"><b>Vale perguntar:</b> quais obras previstas em 2025 ficaram para depois? Com só ${pc(A[2].liq, A[2].atu)} entregue até agosto, o orçamento de ${M(A[2].ini)} para 2026 é realista?</p>
    <div class="info"><b>Como ler:</b> o orçamento costuma crescer durante o ano com créditos adicionais, e o que não é feito em um ano pode virar "resto a pagar" no seguinte; no fim de 2025 o saldo total de restos a pagar da Prefeitura (todas as despesas) era de R$ 40,6 milhões. Obra que atrasa nem sempre é culpa da Prefeitura: há licitações que fracassam, chuvas e recursos de convênio que demoram. 2026 tem só até agosto (o relatório de setembro e outubro ainda não foi publicado). Fonte: <a href="https://siconfi.tesouro.gov.br/" target="_blank" rel="noopener">Siconfi, Tesouro Nacional</a>, RREO, Anexo 1, linha Investimentos.</div>`;
}


// Gastos que deram o que falar: números conferidos nos empenhos oficiais (Portal da Transparência, 2025 e 2026 até 19/11/2026)
// e nos contratos publicados no PNCP. Atualizar à mão quando sair arquivo novo de despesas.
const POLEMICOS = {
  dados_ate: "2026-11-19",
  itens: [
    {id: "boniteza", t: "Carro do Boniteza", ic: "carro", pago: 1932126.23, contrato: 3910560,
     resumo: "Carro com câmeras e inteligência artificial que rodava pelos bairros fotografando buracos, lixo, calçadas e outros problemas de zeladoria.",
     fatos: [
       "Empresa: Mapzer Inteligência Artificial Ltda (CNPJ 38.537.651/0001-98), contratada <b>sem licitação</b> (inexigibilidade nº 008/2025, contrato 01.2025.128), assinado em 10/07/2025.",
       "Valor do contrato: <b>R$ 3.910.560,00</b> por 24 meses (R$ 162.940,00 por mês).",
       "Pago até agora: <b>R$ 1.932.126,23</b>, todo lançado em 2026 (R$ 814.700,00 por serviços de 2025 e o resto por meses de 2026), pela Secretaria de Desenvolvimento Urbano.",
       "A Prefeitura rescindiu o contrato em agosto de 2026, cerca de um ano depois da assinatura. Disse que a ferramenta \"cumpriu de forma satisfatória a etapa para a qual foi contratada\" e não informou o motivo nem se houve multa (Tribuna de Minas, 07/08/2026).",
       "Uma ação popular questiona o contrato e o Ministério Público entrou no processo (Folha JF, 08/08/2026)."],
     links: [["#/prefeitura/empresa/2026/38537651000198", "pagamentos à Mapzer no Radar"], ["https://tribunademinas.com.br/noticias/cidade/07-08-2026/carro-do-boniteza-pjf-rescinde-contrato.html", "Tribuna de Minas"], ["https://folhajf.com.br/pjf-rescinde-com-carro-boniteza/", "Folha JF"]]},
    {id: "publicidade", t: "R$ 3 milhões em publicidade", ic: "jornal", pago: 255.68, contrato: 3000000,
     resumo: "Contrato com agência de propaganda para campanhas da Prefeitura: criação, produção e compra de espaço em TV, rádio, jornal e internet.",
     fatos: [
       "Contrato atual: Today Marketing Ltda (CNPJ 58.059.934/0001-89), contrato 01.2026.153, assinado em 29/10/2026, <b>R$ 3.000.000,00</b> por um ano, pela Secretaria de Comunicação Pública.",
       "Até 19/11/2026 foram reservados R$ 75.000,00 para a agência e pagos R$ 255,68.",
       "Antes disso houve outra tentativa: a Concorrência 023/2025, de até R$ 3 milhões por ano, teve contrato assinado com a Sagres Criativa em 20/03/2026 e anulado pela própria Prefeitura em 16/04/2026. Uma nova concorrência (012/2026) foi suspensa em agosto de 2026 para revisão do edital (Acessa.com).",
       "Em 2026, somando todas as secretarias, a Prefeitura reservou R$ 1,82 milhão em \"serviços de publicidade e propaganda\" e pagou R$ 721,6 mil até 19/11. Quem mais recebeu nesse tipo de despesa: TV Juiz de Fora, Uma Petite e Solar Comunicações."],
     links: [["#/prefeitura/empresa/2026/58059934000189", "pagamentos à Today Marketing no Radar"], ["https://www.acessa.com/cidade/2026/11/344962-prefeitura-de-juiz-de-fora-firma-novo-contrato-de-rs3-milhoes-para-servicos-de-publicidade.html", "Acessa.com, 26/11/2026"], ["https://concreto.jor.br/politica/prefeitura-cancela-contrato-de-publicidade-de-r-3-milhoes-apos-recuo-eleitoral-de-cidinha/", "anulação do contrato anterior"]]},
    {id: "produtora", t: "Produtora de vídeo renovada por mais um ano", ic: "jornal", pago: 156071.79, contrato: 800000,
     resumo: "Produtora de áudio e vídeo contratada pela Secretaria de Comunicação Pública para os vídeos e campanhas da Prefeitura. O contrato foi prorrogado por mais um ano depois de usar menos da metade do valor no primeiro ano.",
     fatos: [
       "Empresa: Uma Petite Ltda (CNPJ 51.953.241/0001-96), contrato 01.2025.211, pregão eletrônico 075/2025: <b>R$ 800.000,00</b> (valor estimado) por 12 meses, a partir de 12/12/2025.",
       "Em 16/12/2026 a Prefeitura publicou o termo aditivo 01.2025.211/01, que <b>prorroga o contrato até 12/12/2027</b>. O extrato não informa valor novo.",
       "Execução em 2026 (dados até 12/12/2026): R$ 355.000,00 reservados (44% do valor do contrato), R$ 288.730,64 em serviços já atestados e <b>R$ 156.071,79 pagos</b>. Ficaram <b>R$ 132.658,85</b> atestados e ainda não pagos à própria produtora.",
       "Pela Receita Federal, é uma microempresa de Juiz de Fora aberta em agosto de 2023, no Simples Nacional, com capital social de R$ 60 mil e atividade principal de produção de filmes para publicidade.",
       "A prorrogação de serviço contínuo é permitida pela Lei 14.133/2021 (arts. 106 e 107). A renovação foi publicada cinco dias depois do protocolo, na Câmara, do <a href=\"#/impeachment\">pedido de cassação da prefeita</a> pelos atrasos nos pagamentos aos hospitais do SUS."],
     links: [["https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=149038", "termo aditivo no Diário Oficial (16/12/2026)"], ["https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=137602", "extrato do contrato (16/12/2025)"], ["#/prefeitura/empresa/2026/51953241000196", "pagamentos à Uma Petite no Radar"]]},
    {id: "led", t: "Painéis de LED nas ruas", ic: "alerta", pago: 1598505.25, contrato: 2674000, contrato_t: "contrato de 24 meses, com os aditivos:",
     resumo: "Aluguel de painéis eletrônicos de mensagens nas vias, usados para avisos de trânsito.",
     fatos: [
       "Empresa: Trafeg Sinalização (CNPJ 35.864.628/0001-10), escolhida no pregão eletrônico 021/2025, para \"locação de painéis de mensagens variáveis\" da Secretaria de Mobilidade Urbana.",
       "Contrato 01.2025.133: <b>24 meses</b> a partir de 21/07/2025, por R$ 107.450,00 por mês, total estimado de R$ 2.578.800,00.",
       "Dois aditivos em 2026. Em 30/04, <b>mais 5 painéis móveis</b>: R$ 137.200,00 por mês. Em 17/06, <b>menos 4 painéis móveis</b>: R$ 113.400,00 por mês e total estimado de <b>R$ 2.674.000,00</b>.",
       "Pelas contas do Radar com esses valores, cada painel móvel custa R$ 5.950,00 por mês e cada fixo, R$ 8.960,00. O contrato atual corresponde a 10 fixos e 4 móveis.",
       "Pago: R$ 128.668,58 em 2025 e R$ 1.469.836,67 em 2026, total de <b>R$ 1.598.505,25</b>.",
       "Os painéis são alugados, não comprados: o dinheiro paga o uso enquanto durar o contrato. No edital, a Prefeitura justifica o aluguel pela flexibilidade, pela rapidez e porque a manutenção fica com a empresa.",
       "O limite registrado na ata de preços 03.2025.285 é de R$ 3.578.400,00, que equivale a até 20 painéis por 24 meses. <b>Correção em 28/12/2026:</b> esta página dizia que esse valor era para 12 meses; 12 meses é a validade da ata."],
     links: [["#/prefeitura/empresa/2026/35864628000110", "pagamentos à Trafeg no Radar"], ["https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=132322", "contrato no Diário Oficial"], ["https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=141796", "aditivo de abril"], ["https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=143237", "aditivo de junho"], ["https://www.pjf.mg.gov.br/anexos/EDITAL_PE_21___2025.pdf", "edital do pregão"]]},
    {id: "radares", t: "Radares de trânsito", ic: "carro", pago: 5835027.36, contrato: 35400338.40, contrato_t: "novo contrato (5 anos) de",
     resumo: "Radares de velocidade e de avanço de sinal: fornecimento, instalação, operação e manutenção.",
     fatos: [
       "Empresa: Mobit Mobilidade, Iluminação e Tecnologia Ltda (CNPJ 16.383.848/0001-87), que já operava os radares da cidade.",
       "Pago: R$ 2.435.889,80 em 2025 e R$ 3.399.137,56 em 2026 até 19/11, total de <b>R$ 5.835.027,36</b>.",
       "Novo contrato 01.2026.123, assinado em 04/09/2026 (pregão eletrônico 125/2025): <b>R$ 35.400.338,40</b> por cinco anos, cerca de R$ 7 milhões por ano. A Prefeitura disse que é a \"continuidade do serviço\" e não informou quantos radares nem onde (Acessa.com, 11/09/2026)."],
     links: [["#/prefeitura/empresa/2026/16383848000187", "pagamentos à Mobit no Radar"], ["https://www.acessa.com/cidade/2026/09/339390-prefeitura-contrata-empresa-por-rs35-milhoes-para-operar-e-manter-sistema-de-radares-em-juiz-de-fora.html", "Acessa.com"]]},
    {id: "drones", t: "Drones contra a dengue", ic: "alerta", pago: 341833.88, contrato: null,
     resumo: "Drones contra a dengue, contratados pela Secretaria de Saúde para achar e tratar focos do mosquito.",
     fatos: [
       "Empresa: Andrones Soluções Aéreas Ltda (CNPJ 33.544.403/0001-50), pregão eletrônico 104/2024, contrato com vigência desde 05/08/2025.",
       "Em 2026 foram reservados R$ 587.405,84 e pagos <b>R$ 341.833,88</b> até 19/11, incluindo R$ 149.439,80 de serviços de 2025 que só foram pagos este ano (em 2025 o empenho foi aberto e depois cancelado).",
       "A Defesa Civil tem um drone próprio (DJI Phantom 4), com seguro de R$ 18,7 mil contratado em 2025.",
       "São mais de meio milhão de reais reservados para drones em um único ano. A Prefeitura não divulgou quantas áreas foram mapeadas nem o efeito no número de casos de dengue."],
     links: [["#/prefeitura/empresa/2026/33544403000150", "pagamentos à Andrones no Radar"], ["#/prefeitura/curiosas", "também em Coisas curiosas"]]},
    {id: "tablets", t: "Tablets para as escolas", ic: "alerta", pago: 0, contrato: 13980000, contrato_t: "ata de preços de", reservado: 13980000,
     resumo: "Compra de 10 mil tablets para a rede municipal, com 103 telas interativas, 103 centrais de carregamento e suportes.",
     fatos: [
       "Empresa: Otacom Technologies Ltda (CNPJ 52.165.835/0001-03). Ata de registro de preços 03.2025.454, de 11/12/2025 (pregão eletrônico 110/2025), de <b>R$ 13.980.000,00</b>.",
       "Em 25/02/2026 a Secretaria de Educação reservou o valor inteiro, R$ 13.980.000,00, em um único empenho (2026NE00546). Até 19/11/2026 nada tinha sido pago.",
       "O Ministério Público abriu o Inquérito Civil 02.16.0145.0371324.2026-08 em 14/04/2026 (patrimônio público), a pedido da SIEG Apoio Administrativo, segundo o Diário Oficial do MPMG de 16/04/2026. Pela imprensa, apura possível falta de transparência na compra (Acessa.com, 28/04/2026).",
       "É o maior valor desta lista: mais de três vezes o contrato inteiro do Carro do Boniteza."],
     links: [["#/prefeitura/tablets", "tudo sobre a compra dos tablets"], ["#/prefeitura/empresa/2026/52165835000103", "a Otacom no Radar"], ["https://www.acessa.com/cidade/2026/04/322046-mp-investiga-contrato-de-rs139-milhoes-da-prefeitura-de-juiz-de-fora-para-compra-de-equipamentos-tecnologicos.html", "Acessa.com"]]},
    {id: "mural", t: "Pintura da fachada da Prefeitura", ic: "predios", pago: 0, contrato: 32691.30, contrato_t: "contratos dos artistas:", rotulo: "valor a confirmar",
     resumo: "Mural de 47 metros de altura com bem-te-vi, pardal, garça e folhas de manga na fachada do prédio da Prefeitura, na Avenida Brasil, terminado em novembro de 2023.",
     fatos: [
       "Feito pelo programa Boniteza em Cores, da Empav (empresa municipal de pavimentação e urbanidades), com os artistas Fernanda Vale (Pekena Lumen), Gabriel Toledo (Conduta), Mariana Tenório e Mariana Macedo (Tribuna de Minas, 13/11/2023).",
       "No Diário Oficial de 22/09/2023, a Empav publicou os contratos 041 a 044/2023 com exatamente esses quatro artistas, pelo credenciamento nº 004/2023 (painéis artísticos em praças, viadutos, pontes e empenas), no valor de <b>R$ 32.691,30</b>, a partir de 20/09/2023.",
       "O extrato não diz onde o trabalho foi feito nem se os R$ 32.691,30 são o total ou o valor de cada um dos quatro contratos (o que daria cerca de R$ 130 mil). <b>O valor ainda precisa ser confirmado</b>.",
       "O gasto com tinta, balancim e andaime não aparece: a Empav tem orçamento próprio, fora dos arquivos de despesas da Prefeitura.",
       "As mesmas artistas também receberam prêmios da Secretaria de Governo pelo edital É Nóis na Praça, para pintura de praças: R$ 95 mil para Fernanda Vale e R$ 85 mil para Mariana Tenório em 2023."],
     links: [["https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=110488", "extrato dos contratos no Diário Oficial"], ["https://tribunademinas.com.br/noticias/cidade/13-11-2023/mural-pjf.html", "Tribuna de Minas"]]},
    {id: "china", t: "Viagem à China", ic: "pin", pago: 330600, contrato: 441560,
     resumo: "Missão oficial da delegação de Juiz de Fora à China, de 11 a 23 de outubro de 2025.",
     fatos: [
       "A agência MTA Turismo e Cia Ltda (CNPJ 52.185.488/0001-72) foi contratada <b>sem licitação</b> (inexigibilidade 073/2025) dois dias antes da viagem, por até R$ 441.560,00.",
       "Pago: <b>R$ 330.600,00</b> (R$ 257.200,00 em passagens e R$ 73.400,00 em hospedagem), fora as diárias dos servidores.",
       "A Prefeitura já tinha agência de viagens contratada por pregão. O tamanho da delegação não aparece nos arquivos publicados."],
     links: [["#/prefeitura/viagens", "todos os detalhes em Viagens da Prefeitura"]]},
    {id: "holanda", t: "Viagens à Holanda", ic: "pin", pago: 15597.42, contrato: null,
     resumo: "Missões da Frente Nacional de Prefeitos sobre resiliência climática e gestão da água.",
     fatos: [
       "Maio de 2025: a prefeita Margarida Salomão ficou fora de 16 a 26/05 (9,75 diárias, R$ 5.608,67). A Prefeitura não divulgou a agenda; o vice-prefeito também viajou, segundo a Folha JF.",
       "Abril de 2026: a secretária de Obras, Bruna Ferreira da Rocha, foi a Amsterdã de 10 a 19/04 (9,75 diárias, R$ 5.341,05).",
       "Nos arquivos de despesas, as diárias para a Holanda somam <b>R$ 15.597,42</b>: R$ 5.550,00 (maio de 2025) e R$ 5.092,96 (março de 2026) pela Secretaria de Governo, e R$ 4.954,46 (abril de 2026) pela Secretaria de Obras.",
       "Não aparece pagamento de passagem aérea para a Holanda nos arquivos da Prefeitura. Quem pagou as passagens não está informado."],
     links: [["#/prefeitura/viagens", "Viagens da Prefeitura"], ["https://folhajf.com.br/margarida-e-detoni-viagem-europa-caos-saude-jf/", "Folha JF, 16/05/2025"]]},
  ],
};

function pgPolemicos() {
  const P = POLEMICOS, I = P.itens;
  const total = I.reduce((s, x) => s + x.pago, 0);
  const mx = Math.max(...I.map(x => x.pago));
  app.innerHTML = `
    <h1>Gastos que deram o que falar</h1>
    <p class="sub">Carro do Boniteza, publicidade, produtora de vídeo, painéis de LED, radares, drones, tablets, a pintura da fachada, China e Holanda: quanto a Prefeitura de Juiz de Fora pagou de verdade em cada assunto, segundo os arquivos oficiais de despesas e os contratos publicados.</p>
    <div class="faixa-nums"><div><b>${reais(total)}</b><span>pagos nesses assuntos em 2025 e 2026 (até ${dataBR(P.dados_ate)})</span></div></div>
    <h2>Quanto foi pago em cada um</h2>
    ${I.map(x => `<a class="tp-linha" href="#/prefeitura/polemicos" onclick="document.getElementById('pl-${x.id}').scrollIntoView({behavior:'smooth'});return false" style="display:block;color:inherit;text-decoration:none"><div class="tp-tit"><b>${esc(x.t)}</b><span>${x.rotulo || (x.pago ? reais(x.pago) : "nada pago ainda")}</span></div><span class="tp-barra"><i style="width:${Math.max(1, 100 * x.pago / mx)}%"></i></span>${x.contrato ? `<small class="sub">${x.contrato_t || "contrato de"} ${reais(x.contrato)}</small>` : ""}</a>`).join("")}
    <p class="sub">Pago é o dinheiro que já saiu do caixa. O valor do contrato é o máximo combinado, que pode não ser gasto todo.</p>
    ${I.map(x => `<div class="alerta-card" id="pl-${x.id}" style="scroll-margin-top:120px">
      <div class="ac-topo"><span class="ac-tipo">${ic(x.ic)} ${esc(x.t)}</span><span class="ac-valor">${x.rotulo || (x.pago ? reais(x.pago) + " pagos" : reais(x.reservado) + " reservados")}</span></div>
      <p>${esc(x.resumo)}</p>
      <ul>${x.fatos.map(f => `<li>${f}</li>`).join("")}</ul>
      <div class="ag-bt">${x.links.map(([u, t]) => `<a href="${u}"${u.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${esc(t)}</a>`).join(" ")}</div></div>`).join("")}
    <p class="sub fonte-linha">Fontes: arquivos de despesas do ${fonteLink("Portal da Transparência da Prefeitura")} (2025 completo; 2026 até ${dataBR(P.dados_ate)}, planilha baixada em 23/11/2026; no item da produtora de vídeo, até 12/12/2026), contratos publicados pela Prefeitura no <a href="https://pncp.gov.br" target="_blank" rel="noopener">Portal Nacional de Contratações Públicas</a> e reportagens citadas em cada item. A pintura da fachada é de 2023 e vem do Diário Oficial. Os valores pagos somam os pagamentos à empresa ligados ao assunto; um mesmo empenho pode ter pagamentos em datas diferentes.</p>`;
}


// Página da compra dos tablets da Educação (Pregão 110/2025). Fontes: PNCP, Portal de Compras Públicas, arquivos de despesas, Receita Federal e imprensa.
function pgTablets() {
  const PN = "https://pncp.gov.br/pncp-api/v1/orgaos/18338178000102/compras/2025/272/arquivos/";
  const doc = (n, t) => `<a href="${PN}${n}" target="_blank" rel="noopener">${t}</a>`;
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const linha = (d, t) => `<div class="ag-item"><div class="ag-tx"><small class="sub">${d}</small><p>${t}</p></div></div>`;
  app.innerHTML = `
    <h1>Tablets das escolas: a compra de R$ 14 milhões</h1>
    <p class="sub">Como a Prefeitura de Juiz de Fora escolheu a empresa que vai vender 10 mil tablets e 103 telas interativas para a rede municipal de ensino, segundo os documentos oficiais do pregão.</p>
    <div class="faixa-nums">
      <div><b>R$ 13,98 mi</b><span>valor da ata de preços</span></div>
      <div><b>R$ 0</b><span>pagos até 19/11/2026</span></div>
      <div><b>10 mil</b><span>tablets, mais 103 telas interativas</span></div>
    </div>
    <div class="aviso-forte"><b>O Ministério Público investiga.</b> O Inquérito Civil nº 02.16.0145.0371324.2026-08 foi instaurado em 14/04/2026 em Juiz de Fora, na área de patrimônio público, sob responsabilidade da promotora Danielle Vignoli Guzella Leite, segundo o ${lk("https://www.mpmg.mp.br/diariooficial/DO-20260416.PDF", "Diário Oficial do MPMG de 16/04/2026, página 42")}. Quem levou o caso ao MP foi a SIEG Apoio Administrativo, uma das empresas que pediram mudanças no edital do pregão. Segundo o ${lk("https://www.acessa.com/cidade/2026/04/322046-mp-investiga-contrato-de-rs139-milhoes-da-prefeitura-de-juiz-de-fora-para-compra-de-equipamentos-tecnologicos.html", "Acessa.com (28/04/2026)")}, o inquérito apura possível falta de transparência na compra.</div>

    <h2>A compra</h2>
    <ul>
      <li><b>Pregão eletrônico nº 110/2025</b> (registro de preços), processo 14.710/2025, para a Secretaria de Educação. Tudo em um lote só: 10.000 tablets com sistema de gerenciamento (MDM), 103 telas interativas, 103 centrais de carregamento e 103 suportes móveis, com garantia e suporte.</li>
      <li><b>Vencedora:</b> Otacom Technologies Ltda (CNPJ 52.165.835/0001-03), por <b>R$ 13.980.000,00</b>. Marca e modelo declarados no pregão: "próprio".</li>
      <li><b>Ata de registro de preços 03.2025.454</b>, assinada em 11/12/2025, válida até 13/12/2026.</li>
      <li><b>Empenho 2026NE00546</b>, de 25/02/2026: a Secretaria de Educação reservou os R$ 13,98 milhões de uma vez. Até 19/11/2026 nada tinha sido pago, e não há informação pública sobre a entrega.</li>
    </ul>

    <h2>A empresa</h2>
    <ul>
      <li>Aberta em 13/09/2023 em Três Rios (RJ), segundo a Receita Federal. Tinha cerca de dois anos quando venceu.</li>
      <li>Empresa de pequeno porte, capital social de R$ 2 milhões, um sócio-administrador. Atividade principal: desenvolvimento e licenciamento de programas de computador.</li>
    </ul>

    <h2>O que chama atenção</h2>
    <div class="alerta-card"><div class="ac-topo"><span class="ac-tipo">${ic("alerta")} 1. O teto da licitação veio da própria vencedora</span></div>
      <p>Na pesquisa de preços, a Prefeitura aceitou só duas propostas completas: Otacom (R$ 19.036.240,00) e CooperX Brasil (R$ 20.690.740,00). Gazin (R$ 11.999.000,00) e Positivo (R$ 12.000.000,00) cotaram só os tablets e foram deixadas de lado. A Microsens pediu prazo até 08/10/2025 para cotar e o pedido foi negado "em razão do planejamento estratégico da gestão sobre a data de publicação do edital".</p>
      <p>O valor de referência escolhido foi o menor, o da Otacom: <b>R$ 19.036.240,00</b>. No pregão, a proposta inicial da Otacom foi exatamente esse valor.</p>
      <div class="ag-bt">${doc(9, "pesquisa de preços (estudo técnico preliminar)")}</div></div>
    <div class="alerta-card"><div class="ac-topo"><span class="ac-tipo">${ic("alerta")} 2. Venceu com benefício de pequena empresa em uma compra de R$ 19 milhões</span></div>
      <p>Na disputa de lances, a Repremig (que ofereceu Samsung) chegou ao menor preço: R$ 13.988.147,74. Como empresa de pequeno porte, a Otacom teve direito a um lance de desempate e cobriu por R$ 13.980.000,00, R$ 8.147,74 a menos.</p>
      <p>A Lei de Licitações (Lei 14.133/2021, art. 4º, § 1º, I) diz que esse benefício <b>não se aplica</b> quando o valor estimado do item passa da receita máxima de uma empresa de pequeno porte (R$ 4,8 milhões por ano). O item estava estimado em R$ 19 milhões. A Repremig recorreu por esse motivo e a Microsens também recorreu. A decisão dos recursos não foi publicada com os documentos do pregão.</p>
      <div class="ag-bt">${doc(5, "ata da sessão, com todos os lances")} ${lk("https://planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm", "Lei 14.133, art. 4º")}</div></div>
    <div class="alerta-card"><div class="ac-topo"><span class="ac-tipo">${ic("alerta")} 3. Edital com valor errado e documentos publicados meses depois</span></div>
      <p>Um dia depois de publicado, o pregão foi retificado em 10/10/2025 com o motivo "valor informado errado". O edital original não abre no Portal Nacional de Contratações Públicas (PNCP).</p>
      <p>O edital corrigido, o termo de referência, as impugnações, os esclarecimentos, os documentos técnicos da Otacom e o arquivo da ata só foram publicados no PNCP em <b>04/05/2026</b>: quase cinco meses depois da assinatura da ata e três semanas depois de aberto o inquérito do Ministério Público.</p>
      <div class="ag-bt">${doc(6, "edital corrigido")} ${doc(7, "termo de referência")}</div></div>
    <div class="alerta-card"><div class="ac-topo"><span class="ac-tipo">${ic("alerta")} 4. Quatro pedidos para mudar o edital, todos negados</span></div>
      <p>SIEG Apoio Administrativo, Controle Serviços e Comércio de Informática (duas vezes) e Microtécnica Informática pediram mudanças no edital. Todos os pedidos foram negados em 04/11/2025, véspera da disputa. A Microtécnica argumentou que exigir o sistema de gerenciamento "nativo e integrado" ao tablet amarrava o software ao fabricante e limitava a concorrência. Outra empresa pediu o preço estimado de cada item, porque o edital só trazia o valor total.</p>
      <div class="ag-bt">${doc(23, "impugnação da Microtécnica")} ${doc(2, "resposta técnica da EMTECJF e da Educação")}</div></div>

    <h2>Passo a passo</h2>
    ${linha("26 a 30/09/2025", "Pesquisa de preços com fornecedores. A Otacom cota R$ 19.036.240,00.")}
    ${linha("09/10/2025", "Edital publicado. Valor de referência: R$ 19.036.240,00, em lote único.")}
    ${linha("10/10/2025", "Retificação: \"valor informado errado\". Edital e termo de referência com \"valor correto\".")}
    ${linha("31/10/2025", "Quatro impugnações e quatro pedidos de esclarecimento.")}
    ${linha("04/11/2025", "Impugnações negadas. Doze empresas mandam proposta, de R$ 5 milhões a R$ 300 milhões.")}
    ${linha("05/11/2025", "Disputa de lances. Repremig chega a R$ 13.988.147,74; Otacom cobre com R$ 13.980.000,00 no desempate de pequena empresa.")}
    ${linha("13/11/2025", "Diligências: certidão de falência da comarca de Três Rios e comprovação de responsável técnico.")}
    ${linha("26 e 27/11/2025", "Amostras analisadas pela EMTECJF: tablet de 12 polegadas e tela de 75 polegadas, acima do pedido. Otacom habilitada. Repremig e Microsens anunciam recurso.")}
    ${linha("05 e 09/12/2025", "Adjudicação e homologação. O despacho traz o nome da secretária de Educação, Ana Lívia de Souza Coimbra, e foi assinado digitalmente por Priscila Fernandes Sant'Anna.")}
    ${linha("11/12/2025", "Ata de registro de preços 03.2025.454 assinada: R$ 13.980.000,00.")}
    ${linha("25/02/2026", "Empenho de R$ 13.980.000,00 pela Secretaria de Educação.")}
    ${linha("14/04/2026", "Ministério Público abre o Inquérito Civil 02.16.0145.0371324.2026-08, a pedido da SIEG Apoio Administrativo (publicado no Diário Oficial do MPMG em 16/04/2026).")}
    ${linha("04/05/2026", "Documentos do pregão publicados no PNCP.")}
    ${linha("19/11/2026", "Nenhum pagamento registrado nos arquivos da Prefeitura.")}

    <h2>Perguntas sem resposta</h2>
    <ul>
      <li>Como foram julgados os recursos da Repremig e da Microsens, e por que valeu o benefício de pequena empresa num item de R$ 19 milhões?</li>
      <li>Qual era o valor "errado" do edital original?</li>
      <li>Quanto custa cada tablet e cada tela na proposta da Otacom?</li>
      <li>Os equipamentos foram entregues? Em quais escolas?</li>
      <li>Por que os documentos só foram ao PNCP em maio de 2026?</li>
    </ul>

    <h2>Documentos</h2>
    <div class="ag-bt" style="flex-wrap:wrap">
      ${lk("https://pncp.gov.br/app/editais/18338178000102/2025/272", "pregão no PNCP")}
      ${lk("https://www.mpmg.mp.br/diariooficial/DO-20260416.PDF", "Diário Oficial do MPMG (16/04/2026, p. 42)")}
      ${lk("https://pncp.gov.br/app/contratos/18338178000102/2025/657", "ata 03.2025.454 no PNCP")}
      ${lk("https://www.portaldecompraspublicas.com.br/processos/MG/Prefeitura-Municipal-de-Juiz-de-Fora-13/RPE-110-2025-2025-428661", "sessão no Portal de Compras Públicas")}
      ${doc(5, "ata final da sessão")} ${doc(9, "pesquisa de preços")} ${doc(3, "laudo das amostras")} ${doc(4, "homologação")} ${doc(6, "edital corrigido")} ${doc(7, "termo de referência")} ${doc(23, "impugnação da Microtécnica")} ${doc(2, "resposta às impugnações")}
      <a href="#/prefeitura/empresa/2026/52165835000103">pagamentos à Otacom no Radar</a>
      <a href="#/prefeitura/polemicos">outros gastos que deram o que falar</a>
    </div>
    <p class="sub fonte-linha">Fontes: documentos do Pregão Eletrônico 110/2025 publicados pela Prefeitura no Portal Nacional de Contratações Públicas e no Portal de Compras Públicas; arquivo de despesas de 2026 do ${fonteLink("Portal da Transparência")} (até 19/11/2026); cadastro de CNPJ da Receita Federal; Diário Oficial do Ministério Público de Minas Gerais; Acessa.com. Os pontos acima são o que os documentos mostram; a Prefeitura pode ter explicações que não foram publicadas.</p>`;
}


// Saúde de JF: siga o dinheiro (no ar desde 01/12/2026). Números fixos conferidos em 01/12/2026.
// Fontes: SIOPS (RREO Anexo 12), Fundo Nacional de Saúde, arquivos de despesas da PJF, atas do CMS, MPMG e imprensa.
const SAUDE = {
  anos: ["2023", "2024", "2025", "2026*"],
  proprio: [323.5, 259.1, 298.2, 275.7], uniao: [467.7, 540.3, 607.6, 596.7], estado: [140.6, 199.4, 198.4, 156.6],
  pct: [25.35, 18.47, 19.19, 20.41],
  total: [871.9, 1107.1, 1159.0, 1315.7],
  sub: [["Hospitais, especialidades e urgência", 1003.9], ["Atenção básica (postos de saúde)", 160.0], ["Administração e outras", 103.7], ["Vigilância epidemiológica", 32.6], ["Remédios e insumos (suporte terapêutico)", 11.4], ["Vigilância sanitária", 4.1]],
  dea: [["2023", 43.7, 8.4], ["2024", 87.6, 14.1], ["2025", 97.5, 8.4], ["2026*", 129.3, null]],
  hosp: [["Hospital e Maternidade Therezinha de Jesus (HMTJ)", 138778283, 1111048, 16722994], ["Santa Casa de Misericórdia", 99474912, 1853959, 21533487], ["Hospital São Vicente de Paulo (HSVP)", 60485225, 3684762, 8631844], ["IBG Saúde (Hospital João Felício)", 53744923, 6430617, 10038112], ["HU/UFJF (Ebserh)", 53199281, 4987588, 1508791], ["Ascomcer", 53005394, 2980765, 13132116], ["Hospital Ana Nery", 30296927, 890248, 2447949], ["Instituto Oncológico", 27327215, 2176491, 5603654], ["Hospital Evandro Ribeiro", 24771175, 299382, 4271595], ["Hospital Regional João Penido (Fhemig)", 8339718, 2496511, 4444310], ["DaVita (hemodiálise)", 7828938, 1743478, 2212603]],
};

function pgSaude() {
  const S = SAUDE;
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const ofi = `<span class="sd-selo of">documento oficial</span>`, imp = `<span class="sd-selo im">imprensa</span>`;
  const auditor = (txt) => `<details class="sd-aud"><summary>${ic("lupa")} Olhar de auditor</summary>${txt}</details>`;
  const cap = (n, t) => `<h2 class="sd-cap"><span>${n}</span>${t}</h2>`;
  const ATA = (a, f) => `https://www.pjf.mg.gov.br/conselhos/cms/reunioes/atas/${a}/arquivos/${f}`;
  const mxT = Math.max(...S.total);
  const barras = S.anos.map((a, i) => { const tot = S.proprio[i] + S.uniao[i] + S.estado[i];
    return `<div class="sd-ano"><div class="sd-pilha" style="height:${100 * tot / mxT}%">
      <i class="es" style="flex:${S.estado[i]}" title="Estado: R$ ${S.estado[i]} mi"></i><i class="un" style="flex:${S.uniao[i]}" title="União: R$ ${S.uniao[i]} mi"></i><i class="pr" style="flex:${S.proprio[i]}" title="Prefeitura: R$ ${S.proprio[i]} mi"></i></div>
      <small><b>${a}</b><br>R$ ${Math.round(tot)} mi</small></div>`; }).join("");
  const subTot = S.sub.reduce((x, y) => x + y[1], 0);
  const mxD = Math.max(...S.dea.map(d => d[1]));
  const mxH = S.hosp[0][1];
  app.innerHTML = `
  <style>
    .sd-cap{display:flex;gap:10px;align-items:center;margin-top:28px}.sd-cap span{background:var(--verde);color:#fff;border-radius:50%;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;font-size:16px}
    .sd-selo{font-size:11px;font-weight:700;border-radius:20px;padding:2px 8px;margin-left:6px;white-space:nowrap}.sd-selo.of{background:var(--verde-claro);color:var(--verde)}.sd-selo.im{background:#eee;color:#555}
    .sd-aud{background:var(--azul-claro);border-radius:10px;padding:8px 12px;margin:10px 0;font-size:14px}.sd-aud summary{cursor:pointer;font-weight:700;color:var(--azul)}.sd-aud svg{width:16px;height:16px;vertical-align:-3px}
    .sd-big{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}.sd-big div{background:#fff;border-radius:14px;padding:12px;box-shadow:0 1px 2px rgba(11,37,69,.1)}.sd-big b{display:block;font-size:24px;color:var(--verde)}.sd-big .alerta b{color:#c0392b}
    .sd-graf{display:flex;gap:12px;align-items:flex-end;height:220px;margin:12px 0}.sd-ano{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;text-align:center}.sd-pilha{width:70%;max-width:60px;display:flex;flex-direction:column;border-radius:8px 8px 0 0;overflow:hidden}.sd-pilha i{display:block}
    .sd-leg{display:flex;flex-wrap:wrap;gap:12px;font-size:13px}.sd-leg span::before{content:"";display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px;background:var(--c)}
    .pr{background:#0f6b4b}.un{background:#3b7dd8}.es{background:#f2b705}
    .sd-termo{display:flex;gap:8px;margin:10px 0}.sd-termo div{flex:1;text-align:center;font-size:13px}.sd-termo .tb{height:120px;background:#eee;border-radius:20px;position:relative;width:28px;margin:0 auto 4px;overflow:hidden}.sd-termo .tb i{position:absolute;left:0;right:0;bottom:0;background:#0f6b4b}.sd-termo .tb em{position:absolute;left:0;right:0;bottom:${100 * 15 / 30}%;border-top:2px dashed #c0392b}
    .sd-fluxo{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:12px 0;font-size:14px}.sd-fluxo div{background:#fff;border:2px solid var(--verde);border-radius:12px;padding:8px 10px;text-align:center;flex:1;min-width:110px}.sd-fluxo div.trava{border-color:#c0392b;background:#fdecea}.sd-fluxo span{font-size:20px;color:#888}
    .sd-placar td,.sd-placar th{padding:6px;border-bottom:1px solid var(--linha);font-size:14px;text-align:left}.sd-placar .ok{color:var(--verde);font-weight:700}.sd-placar .no{color:#c0392b;font-weight:700}.sd-placar .meio{color:#a06c00;font-weight:700}
    .sd-pares{display:flex;gap:10px;align-items:flex-end;height:180px;margin:12px 0}.sd-pares>div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:12px;text-align:center}.sd-pares .dup{display:flex;gap:3px;align-items:flex-end;height:100%;width:100%;justify-content:center}.sd-pares .dup i{width:40%;max-width:26px;border-radius:5px 5px 0 0}
  </style>
  <h1>Saúde de JF: siga o dinheiro</h1>
  <p class="sub">De onde vem, para onde vai e onde trava o dinheiro da saúde pública de Juiz de Fora. Cada número tem fonte; abra "Olhar de auditor" para ver a regra da lei e o que ainda precisa ser explicado.</p>
  <p class="sub">Números conferidos em 01/12/2026. Os dados de 2026 vão até outubro (SIOPS) ou até 19/11 (despesas da Prefeitura).</p>

  ${cap(1, "Em 30 segundos")}
  <div class="sd-big">
    <div><b>R$ 1,32 bi</b>gasto com saúde em 2026 (empenhado até outubro) ${ofi}</div>
    <div><b>21%</b>desse gasto saiu do caixa da Prefeitura; o resto veio da União e do Estado ${ofi}</div>
    <div><b>R$ 673 mi</b>repassados pelo Fundo Nacional de Saúde de janeiro a novembro de 2026, mais que em 2025 inteiro ${ofi}</div>
    <div class="alerta"><b>R$ 43,4 mi</b>em repasses atrasados aos hospitais reconhecidos pela Prefeitura em outubro, segundo o Ministério Público ${ofi}</div>
  </div>

  ${cap(2, "De onde vem o dinheiro")}
  <p>Quase quatro de cada cinco reais da saúde de Juiz de Fora vêm de fora: do Ministério da Saúde (União) e do Governo de Minas (Estado). O dinheiro do Estado entra sempre bem abaixo do previsto no orçamento: de 60% a 76% do esperado.</p>
  <div class="sd-graf">${barras}</div>
  <div class="sd-leg"><span style="--c:#0f6b4b">Prefeitura (recursos próprios)</span><span style="--c:#3b7dd8">União (SUS federal)</span><span style="--c:#f2b705">Estado (SUS estadual)</span></div>
  <p class="sub">As barras somam o dinheiro próprio e os repasses do SUS. O gasto total é maior porque inclui outras fontes, como emendas, convênios e saldos de anos anteriores. 2026 vai até outubro. ${ofi}</p>
  <h3>O mínimo da lei: 15%</h3>
  <p>A Constituição obriga a Prefeitura a aplicar pelo menos 15% dos impostos e transferências que recebe em saúde. Juiz de Fora cumpre, mas caiu de 25% para 18% em 2024.</p>
  <div class="sd-termo">${S.anos.map((a, i) => `<div><div class="tb"><i style="height:${100 * S.pct[i] / 30}%"></i><em></em></div><b>${S.pct[i].toLocaleString("pt-BR")}%</b><br>${a}</div>`).join("")}</div>
  <p class="sub">Linha vermelha tracejada: o mínimo de 15%. Em 2023 a Prefeitura aplicou R$ 321 milhões próprios; em 2024, R$ 257 milhões (20% a menos), mesmo com a receita maior.</p>
  ${auditor(`<p><b>Regra:</b> Constituição, art. 198, e Lei Complementar 141/2012, art. 7º (municípios: mínimo de 15% da receita de impostos e transferências constitucionais).</p><p><b>O que olhar:</b> a queda de 2024 não é ilegal, mas mostra a Prefeitura dependendo mais do dinheiro de fora. Nas atas do Conselho de Saúde, o orçamento de 2025 previa aplicar só 15,82%, quase no mínimo, e foi reprovado pelo Conselho.</p><p>Fontes: ${lk("http://siops.datasus.gov.br/consleirespfiscal.php", "SIOPS, RREO Anexo 12")} · ${lk("https://consultafns.saude.gov.br/recursos/consulta-consolidada/repasse-bloco?page=1&count=50&ano=2025&sgUf=MG&coMunicipioIbge=313670", "Fundo Nacional de Saúde")}</p>`)}

  ${cap(3, "Para onde vai")}
  <p>Três de cada quatro reais vão para hospitais, especialistas, exames e urgência. Os postos de saúde (atenção básica) ficam com 12%.</p>
  ${S.sub.map(([t, v]) => `<div class="tp-linha"><div class="tp-tit"><b>${t}</b><span>R$ ${v.toLocaleString("pt-BR")} mi · ${Math.round(100 * v / subTot)}%</span></div><span class="tp-barra"><i style="width:${100 * v / S.sub[0][1]}%"></i></span></div>`).join("")}
  <p class="sub">Despesa empenhada com saúde em 2026, até outubro, por área (SIOPS). ${ofi}</p>

  ${cap(4, "O caminho até o hospital (e onde trava)")}
  <div class="sd-fluxo"><div>Ministério da Saúde e Governo de Minas</div><span>→</span><div>Fundo Municipal de Saúde</div><span>→</span><div class="trava">Liberação do pagamento pela Fazenda</div><span>→</span><div>Hospitais e clínicas</div></div>
  <p>O dinheiro do SUS chega ao Fundo Municipal de Saúde, mas o pagamento aos hospitais depende da programação financeira da Prefeitura. Desde 2024 os hospitais reclamam de atraso.</p>
  ${[["04/12/2024", "Hospitais avisam no Conselho de Saúde que os pagamentos \"poderão ocorrer em até 60 dias\"; a regra municipal manda pagar no dia 20. O Conselho aprova representações ao MP, TCE, TCU e auditoria do SUS.", lk(ATA(2024, "ext_19_11.pdf").replace("ext_19_11", "ext_04_12"), "ata") + ofi],
     ["abr/2026", "Decreto 17.761 passa o controle financeiro da Saúde para a Secretaria da Fazenda. O MP recomenda revogar; o decreto é revogado em junho.", lk("https://www.acessa.com/cidade/2026/06/330828-juiz-de-fora-revoga-decreto-que-transferia-gestao-financeira-da-saude-para-a-fazenda.html", "Acessa.com") + imp],
     ["jul a set/2026", "Santa Casa chega a R$ 15 milhões em repasses pendentes; o HMTJ, a R$ 16,5 milhões, e restringe hemodiálise e UTI.", lk("https://www.acessa.com/cidade/2026/09/340692-sindisaude-aciona-mpmg-por-atrasos-da-prefeitura-em-repasses-do-sus-a-hospitais-de-juiz-de-fora.html", "Acessa (Santa Casa)") + " · " + lk("https://www.acessa.com/cidade/2026/10/341800-hospital-maternidade-therezinha-de-jesus-restringe-atendimentos-por-falta-de-repasses-de-rs164-milhoes-em-juiz-de-fora.html", "Acessa (HMTJ)") + imp],
     ["08/10/2026", "Mediação do Ministério Público: a Prefeitura reconhece R$ 43,4 milhões em atraso e promete pagar, incluindo R$ 17,2 milhões de emendas que já estavam disponíveis.", lk("https://www.mpmg.mp.br/portal/menu/comunicacao/noticias/apos-intermediacao-do-mpmg-municipio-de-juiz-de-fora-apresenta-plano-para-regularizar-repasses-financeiros-a-servicos-de-saude-2C9F8AA6A113ED0F01A11D75D8667BF0-00.shtml", "MPMG") + ofi],
     ["02/10 e 10/11/2026", "Hospitais fazem paralisações parciais por falta de repasse.", lk("https://tribunademinas.com.br/noticias/politica/10-11-2026/prefeitura-anuncia-pagamento-de-r-17-milhoes-apos-paralisacao-parcial-de-hospitais-em-jf.html", "Tribuna") + imp],
     ["23/11/2026", "O Ministério Público entra na Justiça (ação civil pública) para garantir os repasses e proibir que o pagamento dependa da programação financeira.", lk("https://www.mpmg.mp.br/portal/menu/comunicacao/noticias/mpmg-ajuiza-acao-para-garantir-repasses-a-hospitais-do-sus-em-juiz-de-fora.shtml", "MPMG") + ofi],
     ["out e nov/2026", "A Câmara abre duas CPIs da Saúde: uma das emendas e outra dos repasses aos hospitais desde 2023.", lk("https://tribunademinas.com.br/noticias/politica/01-12-2026/camara-de-jf-instaura-segunda-cpi-da-saude-para-investigar-repasses-a-hospitais.html", "Tribuna") + imp]
    ].map(([d, t, f]) => `<div class="ag-item"><div class="ag-tx"><small class="sub">${d}</small><p>${t}</p><small>${f}</small></div></div>`).join("")}
  ${auditor(`<p><b>Regra:</b> Lei Complementar 141/2012 (o dinheiro do SUS deve ser movimentado pelo Fundo de Saúde e usado na finalidade) e Lei 8.080/1990. A Lei 14.133/2021, art. 141, exige pagar na ordem cronológica.</p><p><b>O que pedir:</b> a data em que cada repasse federal entrou no Fundo e a data em que cada hospital foi pago, mês a mês. Se o dinheiro fica parado no caixa enquanto o hospital espera, isso precisa de explicação.</p>`)}

  ${cap(5, "Contas do ano passado")}
  <p>Quando um serviço é feito num ano e só registrado e pago no ano seguinte, ele aparece como "despesa de exercícios anteriores". No Fundo Municipal de Saúde, esse valor triplicou desde 2023. Já as dívidas registradas formalmente para o ano seguinte (restos a pagar) ficaram pequenas.</p>
  <div class="sd-pares">${S.dea.map(([a, v, rp]) => `<div><div class="dup"><i style="height:${100 * v / mxD}%;background:#c0392b" title="R$ ${v} mi"></i>${rp != null ? `<i style="height:${100 * rp / mxD}%;background:#999" title="R$ ${rp} mi"></i>` : ""}</div><b>${a}</b>R$ ${v.toLocaleString("pt-BR")} mi${rp != null ? `<br><span class="sub">restos a pagar: R$ ${rp.toLocaleString("pt-BR")} mi</span>` : ""}</div>`).join("")}</div>
  <div class="sd-leg"><span style="--c:#c0392b">Contas de anos anteriores pagas no ano</span><span style="--c:#999">Restos a pagar inscritos no ano anterior (dinheiro próprio na saúde)</span></div>
  <p class="sub">Em 2026 (até 19/11), as maiores: Santa Casa R$ 21,5 mi, HMTJ R$ 16,7 mi, Ascomcer R$ 13,1 mi, IBG Saúde R$ 10,0 mi. Fontes: arquivos de despesas da Prefeitura e SIOPS. ${ofi}</p>
  ${auditor(`<p><b>Regra:</b> a Lei 4.320/1964 (art. 60) proíbe despesa sem empenho prévio; o art. 37 permite pagar contas de anos anteriores só em casos específicos. A LC 141, art. 24, controla os restos a pagar da saúde.</p><p><b>Por que importa:</b> se o serviço é prestado sem empenho e pago no ano seguinte, a dívida não aparece nas contas do ano em que existiu. <b>Isto é um sinal, não uma prova:</b> é preciso ver os processos de reconhecimento de dívida.</p>`)}

  ${cap(6, "Quem recebe e quem está esperando")}
  <p>Quanto a Prefeitura pagou em 2026 a cada hospital e quanto ainda deve de serviço que ela mesma já conferiu (liquidado e não pago), até 19/11.</p>
  ${S.hosp.map(([n, p, g, d]) => `<div class="tp-linha"><div class="tp-tit"><b>${n}</b><span>${reais(p)} pagos</span></div><span class="tp-barra"><i style="width:${100 * p / mxH}%"></i></span><small class="sub">${g > 0 ? `<b style="color:#c0392b">${reais(g)}</b> conferidos e não pagos · ` : ""}${reais(d)} eram contas de anos anteriores</small></div>`).join("")}
  <p class="sub">Atenção: a dívida que os hospitais cobram é maior, porque inclui serviços que a Prefeitura ainda nem registrou. Em outubro, o HMTJ dizia ter R$ 16,5 milhões em aberto. Mais detalhes em <a href="#/prefeitura/hospitais">Hospitais</a>. ${ofi}</p>

  ${cap(7, "Quem fiscaliza: o Conselho Municipal de Saúde")}
  <p>O Conselho reúne usuários, trabalhadores e governo e deve aprovar o orçamento e as prestações de contas da Saúde. As atas mostram votações atrasadas, documentos entregues em cima da hora e um orçamento reprovado.</p>
  <table class="sd-placar"><thead><tr><th>Data</th><th>O que foi votado</th><th>Resultado</th></tr></thead><tbody>
  ${[["28/09/2022", "Orçamento 2023", "ok", "Aprovado com material \"finalizado hoje no final da tarde\"", ATA(2022, "ord_28092022.pdf")],
     ["14/12/2022", "Prestação de contas (RAG) de 2021", "meio", "Aprovada com ressalvas, um ano depois", ATA(2022, "ord14122022.pdf")],
     ["22/11/2023", "Orçamento 2024", "meio", "Aprovado depois de pedido de vista, com R$ 48 milhões a menos do caixa da Prefeitura", ATA(2023, "ord22-11-23.pdf")],
     ["19/11/2024", "Orçamento 2025", "no", "Reprovado: 14 contra, 10 a favor (previa aplicar 15,82%)", ATA(2024, "ext_19_11.pdf")],
     ["11/12/2024", "Relatórios quadrimestrais de 2023 e 2024", "meio", "Aprovados em bloco, com atraso", ATA(2024, "ord_11_12.pdf")],
     ["27/02/2025", "Prestação de contas (RAG) de 2023", "meio", "Aprovada mais de um ano depois", ATA(2025, "ord-27-02.pdf")],
     ["11/12/2025", "Orçamento 2026", "meio", "Aprovado com ressalvas, depois de já enviado à Câmara", ATA(2025, "ata-extraordinaria-do-dia-11-12-2025-cms.pdf")],
     ["28/05/2026", "Prestação de contas (RAG) de 2025", "ok", "Aprovada por unanimidade, sem o parecer da Comissão de Recursos", ATA(2026, "ATA_28-05-2026.pdf")]
    ].map(([d, t, c, r, u]) => `<tr><td>${d}</td><td>${t}</td><td class="${c}">${r} <a href="${u}" target="_blank" rel="noopener">ata</a></td></tr>`).join("")}
  </tbody></table>
  <p><b>O que os gestores disseram:</b></p>
  <ul>
    <li>Secretário de Saúde, ao defender o orçamento de 2025: o Conselho "precisa começar a aprender a rosnar. E se rosnar não resolver, precisa aprender a latir" (${lk(ATA(2024, "ext_19_11.pdf"), "ata de 19/11/2024")}).</li>
    <li>Presidente do Conselho, sobre conversa com a prefeita: "ela falou assim, 'nós temos que aprovar o RAG'" (${lk(ATA(2025, "ord-27-02.pdf"), "ata de 27/02/2025")}).</li>
    <li>Equipe de planejamento da Saúde, sobre o percentual do orçamento de 2026: "Eu assumo que não é 19,55%, é 16" (${lk(ATA(2025, "ata-extraordinaria-do-dia-11-12-2025-cms.pdf"), "ata de 11/12/2025")}).</li>
  </ul>
  ${auditor(`<p><b>Regra:</b> Lei 8.142/1990 (controle social) e LC 141/2012, arts. 36 e 41: o Relatório Anual de Gestão vai ao Conselho até 30 de março do ano seguinte, e o Conselho emite parecer.</p><p><b>O que pedir:</b> as resoluções do Conselho sobre cada relatório e orçamento, e a ata de 29/05/2025 (relatório de 2024), que não está publicada.</p>`)}

  ${cap(8, "Fila e atendimento")}
  <ul>
    <li>As reclamações à Ouvidoria por consulta com especialista passaram de 4.269 em 2024 para cerca de 9.250 em 2025, com esperas de até dois anos. A lista de espera de cirurgias fica com os hospitais: "essa listagem não passa pela Prefeitura" (${lk(ATA(2026, "ATA_26-03-26.pdf"), "ata do Conselho, 26/03/2026")}) ${ofi}</li>
    <li>Fila de 6 a 8 mil cirurgias eletivas no início de 2026 (${lk("https://tribunademinas.com.br/noticias/cidade/05-04-2026/juiz-foranos-relatam-falta-de-medicos-escassez-de-insumos-e-longas-esperas-nas-ubss.html", "Tribuna")}) ${imp}</li>
    <li>Médicos de UPAs com salário atrasado e habilitações federais vencidas em dezembro de 2026 (${lk("https://tribunademinas.com.br/noticias/cidade/01-12-2026/atraso-no-pagamento-de-medicos-restringe-atendimentos-na-upa-sao-pedro.html", "Tribuna")}) ${imp}</li>
  </ul>

  ${cap(9, "Dicionário do auditor")}
  <dl class="sd-dic">
    <dt>Empenho, liquidação e pagamento</dt><dd>Empenho é reservar o dinheiro; liquidação é conferir que o serviço foi feito; pagamento é o dinheiro sair. "Liquidado e não pago" é dívida já reconhecida.</dd>
    <dt>MAC</dt><dd>Média e Alta Complexidade: dinheiro federal para hospitais, cirurgias, exames e especialistas.</dd>
    <dt>FAEC</dt><dd>Dinheiro federal separado para procedimentos específicos, como hemodiálise, transplantes e mutirões de cirurgia.</dd>
    <dt>ASPS</dt><dd>Ações e Serviços Públicos de Saúde: o que conta para o mínimo de 15%.</dd>
    <dt>RAG e RDQA</dt><dd>Relatório Anual de Gestão e Relatório Detalhado do Quadrimestre Anterior: as prestações de contas da Saúde ao Conselho e à Câmara.</dd>
    <dt>Restos a pagar</dt><dd>Despesas de um ano que ficam registradas para pagar no ano seguinte.</dd>
    <dt>Despesa de exercícios anteriores</dt><dd>Conta de um ano que não foi registrada na época e é paga num ano seguinte.</dd>
  </dl>

  ${cap(10, "Perguntas sem resposta")}
  <ul>
    <li>Em que data cada repasse federal entrou e em que data cada hospital foi pago?</li>
    <li>Por que as contas de anos anteriores triplicaram, e quais serviços foram prestados sem empenho?</li>
    <li>Por que cerca de 20% do dinheiro federal para hospitais fica retido em empréstimos e cessão de crédito (R$ 103 milhões em 2026)?</li>
    <li>Quanto Juiz de Fora recebe para atender pacientes de 94 cidades da região?</li>
    <li>Onde estão as resoluções do Conselho de Saúde e a ata de 29/05/2025?</li>
  </ul>
  <p class="sub fonte-linha">Fontes: ${lk("http://siops.datasus.gov.br/consleirespfiscal.php", "SIOPS (Ministério da Saúde)")}, ${lk("https://consultafns.saude.gov.br/", "Fundo Nacional de Saúde")}, arquivos de despesas do ${fonteLink("Portal da Transparência da Prefeitura")} (2023 a 19/11/2026), ${lk("https://www.pjf.mg.gov.br/conselhos/cms/reunioes/atas/index.php", "atas do Conselho Municipal de Saúde")}, ${lk("https://www.pjf.mg.gov.br/secretarias/ss/instrumento-planejamento/arquivos/rag2025.pdf", "Relatório Anual de Gestão 2025")}, Ministério Público de Minas Gerais e imprensa local (marcada como "imprensa"). Os pontos de atenção são o que os documentos mostram; a Prefeitura pode ter explicações que não foram publicadas.</p>`;
}


// LOA 2027: o orçamento proposto para 2027 (Mensagem 4738/2026). Números fixos conferidos em 08/12/2026
// no projeto de lei, na mensagem da prefeita e nos anexos publicados no sistema da Câmara (proposição 163866).
const LOA27 = {
  prop: "https://www.camarajf.mg.gov.br/sal/proposicao.php?num=163866",
  sal: "https://www.camarajf.mg.gov.br/sal/",
  receita: 5761324719.00, despesa: 5930632548.02,
  fiscal: [2841672070.73, 3010979899.75], seguridade: [2646861682.27, 2646861682.27], investimento: [272790966.00, 272790966.00],
  loa26: 4766374160.17, loa25: 4185215528.29, ldo27: 4810729185.55,
  // Anexo art. 22, III da Lei 4.320 (2025 realizado, 2026 orçado, 2027 proposto), só orçamento fiscal e da seguridade
  evol: [
    ["Salários e encargos (pessoal)", 1861.6, 2031.6, 2200.9],
    ["Custeio (contas do dia a dia, serviços, repasses)", 1205.1, 1614.9, 1716.0],
    ["Investimentos (obras e equipamentos)", 278.9, 734.2, 1452.8],
    ["Juros da dívida", 38.8, 55.9, 94.6],
    ["Pagamento do principal da dívida", 56.8, 88.7, 95.4],
  ],
  credito: [68.8, 232.5, 522.2],
  uniaoCap: [11.3, 353.4, 677.0],
  unidades: [
    ["Saúde (Fundo Municipal de Saúde)", 1517.2], ["Obras", 1135.2], ["JFPrev (aposentadorias e pensões)", 691.1],
    ["Fazenda (inclui dívida e precatórios)", 367.0], ["Fundeb (educação)", 349.8], ["Educação", 327.8],
    ["Mobilidade Urbana", 250.3], ["Recursos Humanos", 235.0], ["Demlurb (limpeza urbana)", 170.9],
    ["Desenvolvimento Urbano e Participação Popular", 91.1], ["Câmara Municipal", 73.2], ["Licitações e Gestão de Contratos", 71.4],
    ["Procuradoria", 59.8], ["Assistência Social", 59.1], ["Segurança Urbana e Cidadania", 37.4], ["Governo", 30.7],
  ],
  anexos: [
    [1575, "Anexo 1: receita e despesa por categoria"], [1585, "Sumário geral: receita por fonte e despesa por função"],
    [1597, "Despesa por unidade (secretarias, fundos e autarquias)"], [1591, "Despesa por fonte de recursos"], [1592, "Receita por fonte de recursos"], [1590, "Evolução das receitas e despesas (2025 a 2027)"],
    [1594, "Gastos obrigatórios com saúde"], [1589, "Gastos obrigatórios com educação"], [1593, "Investimento da Cesama"],
    [1595, "Orçamento da primeira infância"], [1643, "Orçamento da Câmara"],
  ],
};

function pgLoa2027() {
  const L = LOA27;
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const doc = (p, t) => lk(L.sal + p, t);
  const bi = v => "R$ " + (v / 1e9).toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2}) + " bi";
  const mi = v => "R$ " + Math.round(v / 1e6).toLocaleString("pt-BR") + " mi";
  const miN = v => "R$ " + v.toLocaleString("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1}) + " mi";
  const p1 = v => v.toLocaleString("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1}) + "%";
  const ofi = `<span class="lo-selo">documento oficial</span>`;
  const auditor = (txt) => `<details class="lo-aud"><summary>${ic("lupa")} Olhar de auditor</summary>${txt}</details>`;
  const deficit = L.despesa - L.receita;
  const cresc = 100 * (L.despesa / L.loa26 - 1);
  const mxU = L.unidades[0][1];
  const mxE = Math.max(...L.evol.map(e => e[3]));
  const anoCol = (rot, v, mx, cls) => `<span class="lo-l">${rot}</span><span class="bl-b"><i class="${cls}" style="width:${100 * v / mx}%"></i></span><span class="bl-v">${miN(v)}</span>`;
  app.innerHTML = `
  <style>
    .lo-selo{font-size:11px;font-weight:700;border-radius:20px;padding:2px 8px;margin-left:6px;white-space:nowrap;background:var(--verde-claro);color:var(--verde)}
    .lo-aud{background:var(--azul-claro);border-radius:10px;padding:8px 12px;margin:10px 0;font-size:14px}.lo-aud summary{cursor:pointer;font-weight:700;color:var(--azul)}.lo-aud svg{width:16px;height:16px;vertical-align:-3px}
    .lo-balanca{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.lo-balanca div{border-radius:14px;padding:14px;text-align:center}.lo-balanca .rc{background:var(--verde-claro)}.lo-balanca .dp{background:#fdecea}.lo-balanca b{display:block;font-family:"Barlow Condensed",sans-serif;font-size:30px;line-height:1.1}
    .lo-buraco{text-align:center;font-size:17px;margin:4px 0 14px}.lo-buraco b{color:#c0392b}
    .lo-evo{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;margin:6px 0 16px;font-size:14px}.lo-evo .bl-b{display:block;height:12px;background:#eef1f4;border-radius:99px;overflow:hidden}.lo-evo i{display:block;height:100%;border-radius:99px}
    .lo-evo i.a25{background:#9aa5b1}.lo-evo i.a26{background:#3b7dd8}.lo-evo i.a27{background:#0f6b4b}.lo-l{color:var(--apoio)}.bl-v{text-align:right;font-variant-numeric:tabular-nums}
    .lo-leg{display:flex;flex-wrap:wrap;gap:12px;font-size:13px;margin-bottom:8px}.lo-leg span::before{content:"";display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px;background:var(--c)}
    .lo-tab{width:100%;border-collapse:collapse;margin:10px 0}.lo-tab td,.lo-tab th{padding:6px;border-bottom:1px solid var(--linha);font-size:14px;text-align:left}.lo-tab td.n{text-align:right;font-variant-numeric:tabular-nums}
    @media (max-width:520px){.lo-balanca b{font-size:24px}}
  </style>
  <h1>Orçamento de 2027: o que a Prefeitura propõe</h1>
  <p class="sub">O projeto da Lei Orçamentária Anual (LOA) de 2027 diz quanto a Prefeitura de Juiz de Fora espera arrecadar e quanto pode gastar no ano que vem. Ele está na Câmara e precisa ser votado até o fim do ano. Tudo aqui foi tirado dos documentos oficiais do projeto (${lk(L.prop, "Mensagem do Executivo 4738/2026")}).</p>
  <p class="sub">Números conferidos em 08/12/2026. Situação: em tramitação na Comissão de Finanças. Audiência pública marcada para 08/12/2026, às 15h, na Câmara.</p>

  <div class="faixa-nums">
    <div><b>${bi(L.despesa)}</b><span>de despesa proposta para 2027</span></div>
    <div><b>+${p1(cresc)}</b><span>sobre o orçamento aprovado para 2026 (${bi(L.loa26)})</span></div>
    <div><b>${mi(deficit)}</b><span>a mais de despesa do que de receita</span></div>
  </div>

  <h2>A conta não fecha: a própria prefeita propõe déficit</h2>
  <div class="lo-balanca">
    <div class="rc">Receita estimada<b>${bi(L.receita)}</b></div>
    <div class="dp">Despesa fixada<b>${bi(L.despesa)}</b></div>
  </div>
  <p class="lo-buraco">Diferença: <b>${mi(deficit)}</b> (${p1(100 * deficit / L.receita)} da receita)</p>
  <p>No projeto de lei, o artigo 2º estima a receita em <b>R$ 5.761.324.719,00</b> e o artigo 3º fixa a despesa em <b>R$ 5.930.632.548,02</b>. Toda a diferença está no orçamento fiscal (receita de ${bi(L.fiscal[0])} para despesa de ${bi(L.fiscal[1])}); a seguridade social e o investimento da Cesama estão equilibrados. ${ofi}</p>
  <div class="aviso-forte"><b>Não é interpretação do Radar.</b> Na mensagem que acompanha o projeto, a prefeita Margarida Salomão escreve que propõe "um déficit de 3% da receita total", com a "segurança" de que ajustes ao longo de 2027 vão zerá-lo até o fim do ano. Em 16/11/2026, a Divisão de Contabilidade e Finanças da própria Câmara registrou na análise técnica que "o montante das despesas previstas supera o valor das receitas estimadas" e pediu que a Comissão de Finanças considere isso à luz da Lei de Responsabilidade Fiscal. ${ofi}</div>
  <h3>De onde sairia o dinheiro que falta?</h3>
  <p>O projeto não diz. Nenhum artigo da lei indica de onde viriam os ${mi(deficit)}, e a mensagem da prefeita fala só em "ajustes" ao longo de 2027, sem dizer quais. O anexo de fontes de recursos mostra onde está o buraco: em todas as fontes ligadas a um destino certo (SUS, Fundeb, convênios, empréstimos, previdência), a receita e a despesa são iguais. A diferença inteira fica nos <b>recursos livres de impostos</b>, o dinheiro do próprio caixa da Prefeitura: despesa de R$ 1.765.361.657,94 para receita de R$ 1.596.053.828,92, exatamente ${mi(deficit)} a menos. ${ofi}</p>
  <p>Ou seja: a falta está no dinheiro que a Prefeitura pode usar livremente, inclusive para salários e contas do dia a dia, e não em verba com destino carimbado. Pela Lei 4.320 (art. 43), para gastar além do previsto a Prefeitura precisaria de sobra de caixa de anos anteriores, de arrecadação acima da estimada ou de cortes em outras despesas. O projeto não aponta nenhuma delas.</p>
  ${auditor(`<p><b>A regra:</b> a Lei 4.320/1964 organiza o orçamento para que a despesa fixada caiba na receita estimada, e a Lei de Responsabilidade Fiscal (LC 101/2000, art. 1º, § 1º) exige ação planejada para manter o equilíbrio das contas. A LDO de 2027 (Lei 15.472/2026) previa receitas e despesas iguais, de cerca de ${bi(L.ldo27)}.</p>
    <p><b>O que olhar:</b> com despesa maior que receita já na largada, a Prefeitura depende de cortes, de receita acima do previsto ou de dinheiro guardado de anos anteriores para fechar o ano. Os anos recentes mostram o contrário: em 2025 entraram cerca de 85% da receita prevista, e em 2026 a arrecadação também ficou abaixo do previsto (veja o ${lk("#/prefeitura/placar", "Placar fiscal")}).</p>
    <p><b>Pergunta para a audiência:</b> de onde vêm os ${mi(deficit)} que faltam e quais despesas serão cortadas se o ajuste não vier?</p>`)}

  <h2>Um orçamento 24% maior</h2>
  <p>O orçamento proposto cresce ${mi(L.despesa - L.loa26)} sobre o de 2026. Em julho, a LDO de 2027 estimava ${bi(L.ldo27)}, quase o mesmo valor de 2026. A prefeita explica na mensagem que o motivo principal é a reconstrução depois da calamidade das chuvas de fevereiro de 2026: só para infraestrutura urbana (drenagem, contenção de encostas, requalificação) estão programados R$ 1,32 bilhão.</p>
  <table class="lo-tab">
    <tr><th>Lei</th><th>Orçamento total</th></tr>
    <tr><td>LOA 2025 (Lei 15.042/2024)</td><td class="n">${bi(L.loa25)}</td></tr>
    <tr><td>LOA 2026 (Lei 15.300/2025)</td><td class="n">${bi(L.loa26)}</td></tr>
    <tr><td>LDO 2027 (Lei 15.472/2026), estimativa de julho</td><td class="n">${bi(L.ldo27)}</td></tr>
    <tr><td><b>Projeto da LOA 2027</b> (despesa)</td><td class="n"><b>${bi(L.despesa)}</b></td></tr>
  </table>

  <h2>Onde cresce</h2>
  <div class="lo-leg"><span style="--c:#9aa5b1">2025 (o que foi gasto)</span><span style="--c:#3b7dd8">2026 (orçado)</span><span style="--c:#0f6b4b">2027 (proposto)</span></div>
  ${L.evol.map(([t, a, b, c]) => `<h3 style="margin:14px 0 2px;font-size:15px">${t}</h3><div class="lo-evo">${anoCol("2025", a, mxE, "a25")}${anoCol("2026", b, mxE, "a26")}${anoCol("2027", c, mxE, "a27")}</div>`).join("")}
  <p class="sub">Orçamentos fiscal e da seguridade social, tabela de evolução do art. 22 da Lei 4.320 enviada com o projeto. Sem o investimento da Cesama. ${ofi}</p>
  <p>O investimento dobra de um ano para o outro e chega a ${miN(1452.8)}, cinco vezes o que foi efetivamente investido em 2025. Os juros da dívida também crescem: de ${miN(38.8)} gastos em 2025 para ${miN(94.6)} previstos em 2027.</p>

  <h2>De onde viria o dinheiro das obras</h2>
  <p>Boa parte do investimento depende de dinheiro que ainda precisa chegar:</p>
  <ul>
    <li><b>Empréstimos (operações de crédito): ${miN(L.credito[2])}</b> previstos em 2027, contra ${miN(L.credito[1])} no orçamento de 2026 e ${miN(L.credito[0])} que de fato entraram em 2025.</li>
    <li><b>Transferências de capital da União: ${miN(L.uniaoCap[2])}</b>, quase tudo em convênios (R$ 569 mi), contra ${miN(L.uniaoCap[1])} no orçamento de 2026 e ${miN(L.uniaoCap[0])} em 2025.</li>
  </ul>
  ${auditor(`<p><b>O que olhar:</b> receita de convênio e de empréstimo só entra quando o contrato é assinado e a obra anda. Se esse dinheiro não vier, a despesa autorizada não acontece, mas o orçamento fica "inflado". Vale comparar com o que aconteceu em 2026 no ${lk("#/prefeitura/obras", "Obras: previsto x feito")} e no ${lk("#/prefeitura/emprestimos", "Empréstimos")}.</p>
    <p><b>Pergunta:</b> quais convênios federais já estão assinados, e quanto dos ${miN(L.credito[2])} em empréstimos já tem contrato?</p>`)}

  <h2>Mais liberdade para mudar o orçamento: 30%</h2>
  <p>O artigo 4º do projeto autoriza a Prefeitura a abrir créditos adicionais (mudar o orçamento por decreto, sem nova lei) até <b>30% da despesa total</b>. No orçamento de 2026 o limite era de <b>20%</b> (Lei 15.300/2025, art. 4º). ${ofi}</p>
  <div class="faixa-nums">
    <div><b>${bi(0.2 * L.loa26)}</b><span>limite em 2026 (20%)</span></div>
    <div><b>${bi(0.3 * L.despesa)}</b><span>limite proposto para 2027 (30%)</span></div>
    <div><b>${bi(0.3 * L.despesa - 0.2 * L.loa26)}</b><span>a mais que a Prefeitura poderia remanejar sem voltar à Câmara</span></div>
  </div>
  <p>Em 2026 a Prefeitura chegou perto do limite: veja quanto o orçamento já mudou em ${lk("#/prefeitura/creditos", "Orçamento que muda")}.</p>

  <h2>Para onde vai, por área</h2>
  ${L.unidades.map(([t, v]) => `<div class="tp-linha"><div class="tp-tit"><b>${t}</b><span>${miN(v)}</span></div><span class="tp-barra"><i style="width:${100 * v / mxU}%"></i></span></div>`).join("")}
  <p class="sub">Maiores unidades do orçamento fiscal e da seguridade social (total de ${bi(5657841582.02)}). Fora daqui: Cesama, com ${miN(272.8)} de investimento. ${ofi}</p>

  <h2>Os mínimos da Constituição</h2>
  <ul>
    <li><b>Saúde: 15,97%</b> da receita de impostos e transferências (mínimo da lei: 15%). Fica a menos de 1 ponto do piso. ${ofi}</li>
    <li><b>Educação: 25,17%</b> (mínimo da lei: 25%). Também colado no piso. ${ofi}</li>
  </ul>
  ${auditor(`<p><b>A regra:</b> Constituição, arts. 198 e 212, e LC 141/2012. O percentual previsto no orçamento é uma promessa: o que vale é o aplicado no fim do ano. Na saúde, a Prefeitura aplicou 18,47% em 2024 e 19,19% em 2025 (SIOPS), mais que o planejado. Em 2024 o Conselho Municipal de Saúde reprovou a proposta da LOA 2025, que previa 15,82% (veja ${lk("#/prefeitura/saude", "Saúde: siga o dinheiro")}).</p>`)}

  <h2>Linha do tempo</h2>
  ${[["30/09/2026", "A prefeita envia o projeto à Câmara (prazo da Lei Orgânica: 15/10)."],
     ["06/10/2026", "Ofício 3051/2026 troca seis anexos do projeto \"em razão da necessidade de atualização\". Os totais da lei não mudam."],
     ["21/10/2026", "A Comissão de Finanças pede parecer jurídico e diligência."],
     ["22/10/2026", "Diretoria Jurídica da Câmara: projeto constitucional e legal, com audiência pública obrigatória. O parecer diz que não avalia os números."],
     ["16/11/2026", "Análise técnica da Câmara aponta despesa maior que a receita."],
     ["23/11/2026", "Fim do prazo, prorrogado, para os vereadores lançarem emendas ao orçamento."],
     ["08/12/2026", "Audiência pública na Câmara, às 15h (divulgada pela Câmara e pela imprensa)."],
     ["até o fim da sessão legislativa", "Votação em plenário e envio para sanção da prefeita (Lei Orgânica, art. 60, III)."],
    ].map(([d, t]) => `<div class="ag-item"><div class="ag-tx"><small class="sub">${d}</small><p>${t}</p></div></div>`).join("")}

  <h2>Perguntas que o cidadão pode fazer</h2>
  <ul>
    <li>De onde virão os ${mi(deficit)} que faltam nos recursos livres, e quais despesas serão cortadas se não vierem?</li>
    <li>Por que aumentar de 20% para 30% o limite para mudar o orçamento sem passar pela Câmara?</li>
    <li>Quais obras dependem de empréstimos e convênios ainda não assinados?</li>
    <li>Como fica o pagamento de salários e fornecedores se a arrecadação de 2027 repetir a frustração de 2025 e 2026?</li>
  </ul>

  <h2>Documentos</h2>
  <div class="ag-bt" style="flex-wrap:wrap">
    ${lk(L.prop, "projeto na Câmara (todos os anexos)")}
    ${doc("textop.php?idt=308663", "texto do projeto de lei")}
    ${doc("textop.php?idt=308662", "mensagem da prefeita")}
    ${doc("textop.php?idt=310132", "análise técnica da Câmara (16/11)")}
    ${doc("mostrapft.php?n=309241", "parecer jurídico")}
    ${doc("textop.php?idt=308692", "ofício de troca dos anexos")}
    ${L.anexos.map(([c, t]) => doc("anexo.php?t=p&cod=" + c, t)).join(" ")}
    ${lk("https://www.camarajf.mg.gov.br/sal/norma.php?njc=&njn=15300&njt=LEI", "LOA 2026 (Lei 15.300)")}
    <a href="#/prefeitura/subsidio">subsídio dos ônibus na LOA 2027</a>
  </div>
  <p class="sub fonte-linha">Fontes: Mensagem do Executivo 4738/2026 e anexos (sistema iS@L da Câmara Municipal de Juiz de Fora); Lei 15.300/2025 (LOA 2026); Lei 15.042/2024 (LOA 2025); Lei 15.472/2026 (LDO 2027). Valores em reais correntes, sem correção pela inflação. O projeto ainda pode mudar com as emendas dos vereadores. O Radar mostra o que os documentos dizem; a Prefeitura pode ter explicações que não constam neles.</p>`;
}

// ===== O Caos na Saúde Pública de Juiz de Fora (#/prefeitura/caos-saude), conferido em 09/12/2026 =====
function pgCaosSaude() {
  const S = SAUDE, L = LOA27;
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const ofi = `<span class="cs-selo of">documento oficial</span>`, imp = `<span class="cs-selo im">imprensa</span>`;
  const auditor = (txt) => `<details class="cs-aud"><summary>${ic("lupa")} Olhar de auditor</summary>${txt}</details>`;
  const cap = (n, t) => `<h2 class="cs-cap"><span>${n}</span>${t}</h2>`;
  const p1 = v => v.toLocaleString("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1}) + "%";
  const saude26 = 1460, saude27 = 1517.2; // R$ mi: LOA 2026 aprovada (Tribuna de Minas, 04/01/2026) e projeto da LOA 2027 (anexo 1597)
  const part26 = 100 * saude26 * 1e6 / L.loa26, part27 = 100 * saude27 * 1e6 / L.despesa;
  const empenhado26 = S.total[3];
  const MP_ACP = "https://www.mpmg.mp.br/portal/menu/comunicacao/noticias/mpmg-ajuiza-acao-para-garantir-repasses-a-hospitais-do-sus-em-juiz-de-fora-2C9F8A98A1F6DCAB01A20A79E6CC7EA6-00.shtml";
  const MP_MED = "https://www.mpmg.mp.br/portal/menu/comunicacao/noticias/apos-intermediacao-do-mpmg-municipio-de-juiz-de-fora-apresenta-plano-para-regularizar-repasses-financeiros-a-servicos-de-saude-2C9F8AA6A113ED0F01A11D75D8667BF0-00.shtml";
  const RDQA = f => `https://www.pjf.mg.gov.br/secretarias/ss/instrumento-planejamento/arquivos/${f}`;
  const tempo = [
    ["23/02/2026", "Temporal atinge Juiz de Fora e a cidade entra em calamidade. A rede de saúde passa a atender vítimas em abrigos e UBS.", imp, "https://tribunademinas.com.br/?p=817833"],
    ["março/2026", "Segundo o sindicato dos trabalhadores dos hospitais (SindSaúde-JF), começam os atrasos nos repasses da Prefeitura aos hospitais do SUS.", imp, "https://www.acessa.com/cidade/2026/11/343938-hospitais-que-atendem-o-sus-anunciam-paralisacao-parcial-por-falta-de-repasses-da-prefeitura-de-juiz-de-fora.html"],
    ["15/05/2026", "A Justiça anula, a pedido do Ministério Público, a licitação do projeto do Novo HPS. O edital só foi republicado em 17/09/2026.", imp, "https://tribunademinas.com.br/noticias/cidade/15-05-2026/justica-cassa-licitacao-novo-hps.html"],
    ["18/06/2026", "É revogado o Decreto 17.761/2026, que tinha passado o controle financeiro da Saúde para a Secretaria da Fazenda, depois de recomendação do MPMG.", imp, "#/prefeitura/saude"],
    ["25/07/2026", "Santa Casa avisa que pode restringir novos atendimentos do SUS por atraso de cerca de R$ 17,5 milhões.", imp, "https://tribunademinas.com.br/?p=855919"],
    ["02/10/2026", "Primeira paralisação parcial: seis hospitais atendem só urgência e emergência por um dia.", imp, "https://diariodocomercio.com.br/geral/?p=10518"],
    ["08/10/2026", "Na mediação do Ministério Público, a Prefeitura reconhece R$ 43,4 milhões em pendências com os hospitais.", ofi, MP_MED],
    ["19/10/2026", "A Câmara instala a 1ª CPI da Saúde, sobre as emendas impositivas dos vereadores destinadas à Saúde.", imp, "https://www.acessa.com/cidade/2026/10/amp/342579-sob-presidencia-de-sargento-mello-casal-camara-de-juiz-de-fora-instala-cpi-da-saude.html"],
    ["05/11/2026", "Cidinha Louzada assume a Secretaria de Saúde. É a sexta pessoa no cargo desde 2021.", imp, "https://www.acessa.com/cidade/2026/11/343655-cidinha-louzada-assume-a-secretaria-de-saude-de-juiz-de-fora-em-meio-a-cpi-da-saude-na-camara.html"],
    ["10/11/2026", "Segunda paralisação parcial (Santa Casa, Ascomcer, HSVP, IBG e HMTJ). O sindicato fala em cerca de R$ 80 milhões em atraso.", imp, "https://tribunademinas.com.br/noticias/politica/10-11-2026/crise-da-saude.html"],
    ["12/11/2026", "Hospitais suspendem a paralisação após a Prefeitura prometer repasses até o dia 20 de cada mês.", imp, "https://www.acessa.com/cidade/2026/11/344136-hospitais-que-atendem-pelo-sus-em-juiz-de-fora-suspendem-paralisacao-parcial-apos-compromisso-da-prefeitura.html"],
    ["23/11/2026", "O Ministério Público entra com ação civil pública para garantir os repasses aos hospitais do SUS.", ofi, MP_ACP],
    ["30/11/2026", "A Câmara aprova a 2ª CPI da Saúde, para seguir o dinheiro do Fundo Municipal de Saúde até os hospitais (jan/2023 a nov/2026).", imp, "https://www.acessa.com/cidade/2026/12/amp/345272-camara-de-jf-aprova-segunda-cpi-da-saude-comissao-vai-apurar-se-atraso-em-verbas-fechou-leitos-e-causou-falta-de-insumos.html"],
    ["01/12/2026", "Com salários de médicos atrasados, a UPA São Pedro passa a atender só urgência e emergência. A Prefeitura diz que as habilitações federais das UPAs São Pedro e Santa Luzia estão vencidas.", imp, "https://tribunademinas.com.br/noticias/cidade/01-12-2026/atraso-no-pagamento-de-medicos-restringe-atendimentos-na-upa-sao-pedro.html"],
    ["05/12/2026", "Com alta de casos de Covid (253 dos 362 casos do ano começaram em novembro), usuários relatam falta de vacina em UBS.", imp, "https://tribunademinas.com.br/noticias/cidade/05-12-2026/com-aumento-de-casos-de-covid-usuarios-relatam-falta-de-doses-em-jf.html"],
  ];
  const secs = [
    ["Ana Pimentel", "jan/2021 a fev/2022", "Médica. Saiu para disputar a eleição de deputada federal.", "https://tribunademinas.com.br/?p=460103"],
    ["Ivan Chebli", "fev/2022 a jun/2024", "Dentista e advogado, servidor da Prefeitura. Saiu \"por motivos pessoais\".", "https://tribunademinas.com.br/?p=460103"],
    ["Alfeu Gomes de Oliveira Júnior", "jun/2024 a dez/2024", "Formado pela UFJF em 1984, especialista em saúde pública, servidor da Prefeitura desde 1985.", "https://www.acessa.com/cidade/2024/06/217668-prefeitura-anuncia-novo-secretario-de-saude-em-juiz-de-fora.html"],
    ["Ana Luísa Guimarães", "jan/2025 a meados de 2025", "Graduada em Ciências Contábeis. Foi secretária adjunta de Saúde (2021 e 2022) e diretora do Demlurb.", "https://tribunademinas.com.br/noticias/politica/17-12-2024/margarida-salomao-secretariado.html"],
    ["Jonathan Ferreira Tomaz", "2025 a nov/2026", "Era subsecretário de Vigilância Sanitária (2021 a 2025), para onde voltou. Formação não informada nas fontes consultadas.", RDQA("2--RDQA-2025-relat-rio-DIGSUS.pdf")],
    ["Cidinha Louzada", "desde 05/11/2026", "Advogada e gestora pública. Vereadora (1989 a 1992), chefe de gabinete de Margarida Salomão (2013 a 2020), secretária de Governo (2021 a 2024) e de Desenvolvimento Urbano com Participação Popular (2025 a 2026).", "https://tribunademinas.com.br/?p=810499"],
  ];
  const sinais = [
    ["Orçamento da Saúde quase parado", `O projeto da LOA 2027 reserva <b>R$ 1,517 bilhão</b> para o Fundo Municipal de Saúde ${ofi}. O orçamento aprovado para 2026 era de R$ 1,46 bilhão ${imp}. A Saúde cresce <b>${p1(100 * (saude27 / saude26 - 1))}</b>, enquanto o orçamento total da Prefeitura cresce ${p1(100 * (L.despesa / L.loa26 - 1))}. Em 2026 a Saúde era ${p1(part26)} do orçamento; em 2027 cai para <b>${p1(part27)}</b>. Em 05/11, a prefeita disse que a Saúde representa "cerca de um terço" do orçamento.`],
    ["2026 já gastou quase o previsto para 2027 inteiro", `Até outubro de 2026, a Saúde já tinha empenhado <b>R$ ${empenhado26.toLocaleString("pt-BR", {minimumFractionDigits: 1})} milhões</b> (SIOPS, 5º bimestre) ${ofi}. É ${p1(100 * empenhado26 / saude27)} de tudo o que o projeto prevê para os 12 meses de 2027, e ainda faltavam novembro e dezembro.`],
    ["Dinheiro próprio colado no piso", `O projeto promete aplicar <b>15,97%</b> dos impostos na saúde em 2027 (mínimo da lei: 15%) ${ofi}. Em 2026, até outubro, a aplicação real foi de ${p1(S.pct[3])}. O previsto é promessa e costuma ficar abaixo do realizado, mas mostra o tamanho do compromisso que a Prefeitura assume no papel.`],
    ["Buraco nos recursos livres", `O orçamento de 2027 já nasce com <b>R$ 169 milhões</b> a mais de despesa do que de receita, e toda a diferença está nos recursos livres de impostos ${ofi}. É desse caixa que sai a parte da Prefeitura na saúde. Veja ${`<a href="#/prefeitura/loa2027">Orçamento de 2027</a>`}.`],
    ["Contas de 2026 empurradas para 2027", `As despesas de anos anteriores pagas pelo Fundo de Saúde saltaram de R$ 43,7 milhões (2023) para <b>R$ 129,3 milhões</b> em 2026 até 19/11 ${ofi}. Em 19/11 havia ainda <b>R$ 38,2 milhões</b> de serviços já atestados e não pagos ${ofi}. O que não for pago em 2026 vira conta de 2027.`],
    ["Obras e serviços travados", `A licitação do projeto do Novo HPS foi anulada pela Justiça em maio de 2026 e o edital só foi republicado em setembro; a obra não começou ${imp}. O Estado desistiu da obra do Hospital Regional em 2025 ${imp}. As UPAs São Pedro e Santa Luzia estão com habilitações federais vencidas, segundo a própria Prefeitura ${imp}.`],
    ["Gestão trocando no meio da crise", `Seis titulares na Secretaria de Saúde em menos de seis anos, duas CPIs com prazo que entra em 2027 (a 2ª tem 120 dias) e uma ação do Ministério Público ainda sem decisão final ${imp}.`],
  ];
  app.innerHTML = `
  <style>
    .cs-hero{background:linear-gradient(135deg,#7a1010,#c0392b);color:#fff;border-radius:16px;padding:18px 18px 14px;margin:6px 0 14px}.cs-hero h1{color:#fff;margin:0 0 6px}.cs-hero p{margin:0;opacity:.95}
    .cs-cap{display:flex;gap:10px;align-items:center;margin-top:28px}.cs-cap span{background:#c0392b;color:#fff;border-radius:50%;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;font-size:16px}
    .cs-selo{font-size:11px;font-weight:700;border-radius:20px;padding:2px 8px;margin-left:6px;white-space:nowrap}.cs-selo.of{background:var(--verde-claro);color:var(--verde)}.cs-selo.im{background:#eee;color:#555}
    .cs-aud{background:var(--azul-claro);border-radius:10px;padding:8px 12px;margin:10px 0;font-size:14px}.cs-aud summary{cursor:pointer;font-weight:700;color:var(--azul)}.cs-aud svg{width:16px;height:16px;vertical-align:-3px}
    .cs-tl{border-left:3px solid #c0392b;margin:10px 0 10px 8px;padding-left:14px}.cs-tl div{position:relative;margin:0 0 12px}.cs-tl div::before{content:"";position:absolute;left:-21px;top:5px;width:11px;height:11px;border-radius:50%;background:#c0392b}
    .cs-tl small{font-weight:700;color:#c0392b}.cs-tl p{margin:2px 0 0}
    .cs-secs{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin:12px 0}.cs-secs div{background:#fff;border-radius:14px;padding:12px;box-shadow:0 1px 2px rgba(11,37,69,.1)}.cs-secs b{display:block;font-size:16px}.cs-secs .per{display:inline-block;font-size:12px;font-weight:700;background:var(--calcada);border-radius:20px;padding:1px 8px;margin:4px 0}.cs-secs .atual{border:2px solid #c0392b}.cs-secs p{margin:4px 0;font-size:14px}
    .cs-sinal{background:#fff;border-left:5px solid #c0392b;border-radius:10px;padding:10px 14px;margin:10px 0;box-shadow:0 1px 2px rgba(11,37,69,.08)}.cs-sinal b.t{display:block;font-size:16px;margin-bottom:4px}.cs-sinal p{margin:0;font-size:15px;line-height:1.45}
    .cs-comp{display:grid;grid-template-columns:auto 1fr auto;gap:6px 10px;align-items:center;margin:10px 0}.cs-comp .bb{height:14px;background:#eef1f4;border-radius:99px;overflow:hidden}.cs-comp i{display:block;height:100%;border-radius:99px;background:#c0392b}.cs-comp i.v{background:#3b7dd8}.cs-comp span.n{font-variant-numeric:tabular-nums}
  </style>
  <div class="cs-hero">
    <h1>O Caos na Saúde Pública de Juiz de Fora</h1>
    <p>Hospitais parando por falta de repasse, UPA atendendo só urgência, duas CPIs, ação do Ministério Público e a sexta pessoa no comando da Secretaria de Saúde desde 2021. Aqui está o que os documentos mostram, em ordem, e o que o orçamento indica para 2027.</p>
  </div>
  <p class="sub">Conferido em 09/12/2026. Cada informação traz a etiqueta ${ofi} (dado de órgão público: Prefeitura, SIOPS, Ministério da Saúde, Ministério Público, Câmara) ou ${imp} (fato noticiado, ainda sem documento oficial público). Para os números detalhados do dinheiro, veja ${`<a href="#/prefeitura/saude">Saúde de JF: siga o dinheiro</a>`}.</p>

  <div class="faixa-nums">
    <div><b>R$ 43,4 mi</b><span>em pendências com hospitais reconhecidas pela Prefeitura ao Ministério Público (out/2026)</span></div>
    <div><b>2 CPIs</b><span>da Saúde abertas na Câmara em 2026, mais uma ação civil pública do MPMG</span></div>
    <div><b>6 titulares</b><span>na Secretaria de Saúde desde janeiro de 2021</span></div>
  </div>

  ${cap(1, "Em 30 segundos")}
  <ul>
    <li><b>O dinheiro chega, o pagamento atrasa.</b> O Ministério da Saúde repassou ao Fundo Municipal R$ 672,7 milhões de janeiro a novembro de 2026, mais do que em todo o ano de 2025 (R$ 624,4 milhões) ${ofi}. Mesmo assim, os hospitais do SUS relatam atrasos desde março ${imp}.</li>
    <li><b>Os hospitais pararam duas vezes</b> (02/10 e 10/11), atendendo só urgência e emergência ${imp}.</li>
    <li><b>O Ministério Público foi à Justiça</b> em 23/11 para garantir os repasses a sete hospitais ${ofi}.</li>
    <li><b>A Câmara abriu duas CPIs</b>: uma sobre emendas da Saúde e outra sobre o caminho do dinheiro até os hospitais ${imp}.</li>
    <li><b>Para 2027</b>, o orçamento proposto para a Saúde cresce bem menos que o resto da Prefeitura e o piso de aplicação fica perto do mínimo legal ${ofi}.</li>
  </ul>

  ${cap(2, "Linha do tempo de 2026")}
  <div class="cs-tl">${tempo.map(([d, t, s, u]) => `<div><small>${d}</small><p>${t} ${s} <a href="${u}"${u.startsWith("#") ? "" : ' target="_blank" rel="noopener"'}>fonte</a></p></div>`).join("")}</div>

  ${cap(3, "Seis secretários em menos de seis anos")}
  <p>Desde que Margarida Salomão assumiu, em janeiro de 2021, a Secretaria de Saúde, a pasta com o maior orçamento da Prefeitura, teve seis titulares. A média é de cerca de um ano por pessoa. Os períodos e cargos estão nos relatórios oficiais de gestão da Saúde (RAG e RDQA) ${ofi}; a formação vem dos perfis divulgados na posse ${imp}.</p>
  <div class="cs-secs">${secs.map(([n, p, f, u], i) => `<div${i === secs.length - 1 ? ' class="atual"' : ""}><b>${n}</b><span class="per">${p}</span><p>${f}</p><a href="${u}" target="_blank" rel="noopener">fonte</a></div>`).join("")}</div>

  <h3>A nova secretária</h3>
  <p>Cidinha Louzada (PT) deixou a Secretaria de Desenvolvimento Urbano com Participação Popular e assumiu a Saúde em 05/11/2026, durante a 1ª CPI da Saúde ${imp}. Nos perfis publicados pela imprensa ela é apresentada como advogada e gestora pública; <b>nenhum deles cita formação ou experiência anterior na área da saúde</b>. Em 2026 ela chegou a se apresentar como pré-candidata a deputada estadual e desistiu em março para continuar na Sedupp ${imp}.</p>
  <p>Ao anunciar a troca, a prefeita comparou o momento a um "segundo tempo" do governo e disse que o principal desafio da Saúde é reduzir as filas até zerá-las ${imp}. Cinco dias depois da posse, os hospitais pararam; à Tribuna de Minas, a secretária se disse "surpreendida" com a paralisação, e a reportagem registrou que ela disse não saber quanto era devido ${imp}. Dois dias depois, os hospitais suspenderam o movimento após reunião com ela e a promessa de repasses até o dia 20 de cada mês ${imp}.</p>
  <h3>A lei não exige diploma. O caos exige competência.</h3>
  <p>Nenhuma lei obriga o secretário municipal de Saúde a ter formação na área. Mas o cargo não é um cargo qualquer: pela Lei 8.080/1990 (art. 9º), a direção do SUS no município é da Secretaria de Saúde, e nos relatórios oficiais de Juiz de Fora o secretário aparece como gestor do Fundo Municipal de Saúde ${ofi}. Na prática, quem senta nessa cadeira precisa, desde o primeiro dia, saber fazer isto:</p>
  <ul>
    <li><b>Administrar cerca de R$ 1,5 bilhão por ano</b>, o maior orçamento da Prefeitura, com regras rígidas de uso do dinheiro do SUS (LC 141/2012) ${ofi}.</li>
    <li><b>Gerir contratos com hospitais filantrópicos e privados</b>, com metas, produção e pagamento no prazo. Só o HMTJ recebeu R$ 138,8 milhões do Fundo em 2026, até 19/11 ${ofi}.</li>
    <li><b>Controlar a fila de leitos, cirurgias e especialistas</b> de uma cidade polo, que é referência hospitalar para 94 municípios da Macrorregião Sudeste ${ofi}.</li>
    <li><b>Prestar contas</b> a cada quatro meses ao Conselho Municipal de Saúde e à Câmara (RDQA), todo ano ao Ministério da Saúde (RAG e SIOPS), e responder ao Ministério Público, à Justiça, ao Tribunal de Contas e a duas CPIs ${ofi}.</li>
    <li><b>Negociar com o Estado e a União</b> repasses, habilitações de serviços (como as das UPAs, hoje vencidas) e a regulação de pacientes de fora ${imp}.</li>
  </ul>
  <p>São competências técnicas de gestão em saúde: financiamento do SUS, contratualização, regulação, vigilância e planejamento. Pelo currículo público, a nova secretária não tinha ocupado antes nenhum cargo na área da saúde. Assumiu no pior momento financeiro da rede, e cinco dias depois já enfrentava a paralisação dos hospitais.</p>

  <h3>Na fila, a conta é em vidas</h3>
  <p>A demora não é só número de planilha. Casos documentados em Juiz de Fora:</p>
  <ul>
    <li><b>Out/2026:</b> o Tribunal de Justiça de Minas Gerais condenou o Estado e o Município de Juiz de Fora a indenizar os quatro filhos de uma mulher com leucemia que morreu numa UPA da cidade em 2022, à espera de transferência para hospital especializado, mesmo com ordem judicial de transferência em 24 horas. Ainda cabe recurso ${ofi} (${lk("https://tjmg.jus.br/portal-tjmg/noticias/filhos-de-paciente-que-morreu-aguardando-transferencia-devem-ser-indenizados.htm", "nota do TJMG")}).</li>
    <li><b>Jul/2025:</b> um idoso morreu na UPA Santa Luzia depois de seis dias esperando vaga em CTI. Havia liminar mandando transferi-lo em 24 horas. A Prefeitura informou 79 tentativas de transferência, todas sem vaga ${imp} (${lk("https://tribunademinas.com.br/noticias/cidade/15-07-2025/idoso-morre-em-upa-a-espera-de-vaga-em-cti-familia-denuncia-negligencia-e-descumprimento-de-liminar.html", "Tribuna de Minas")}).</li>
    <li><b>Judicialização recorde:</b> em levantamento de 2025, Juiz de Fora liderava Minas Gerais em ações judiciais por atendimento de saúde, com 1.895 processos, mais que a soma das quatro cidades seguintes ${imp} (${lk("https://tribunademinas.com.br/especiais/saude/23-07-2025/judicializacao-da-saude-jf-e-a-recordista-em-liminares-judiciais-envolvendo-saude-em-minas-gerais.html", "Tribuna de Minas")}).</li>
    <li><b>Fila de cirurgias eletivas</b> estimada entre 6 e 8 mil pessoas, controlada pelos próprios hospitais: "essa listagem não passa pela Prefeitura", disse a Ouvidoria no Conselho Municipal de Saúde em 26/03/2026 ${ofi}.</li>
  </ul>
  ${auditor(`<p><b>O que pedir à Secretaria (Lei de Acesso à Informação):</b></p>
    <ul><li>O ato de nomeação da secretária e a equipe técnica que a assessora (adjunta, subsecretários e suas formações).</li>
    <li>O plano escrito, com metas e prazos, para zerar as filas, como anunciou a prefeita.</li>
    <li>Quantos pacientes estão hoje nas UPAs à espera de leito, e há quanto tempo.</li>
    <li>Quantas ordens judiciais de transferência a Prefeitura recebeu em 2026 e quantas cumpriu no prazo.</li></ul>`)}

  ${cap(4, "Onde o dinheiro trava")}
  <p>Os números completos estão em ${`<a href="#/prefeitura/saude">Saúde de JF: siga o dinheiro</a>`}. O resumo:</p>
  <ul>
    <li><b>R$ 38,2 milhões</b> em serviços já atestados e não pagos pelo Fundo de Saúde em 19/11/2026. Maiores credores: IBG Saúde, HU/Ebserh, HSVP e Ascomcer ${ofi}.</li>
    <li><b>R$ 129,3 milhões</b> pagos em 2026 como "despesas de exercícios anteriores", ou seja, contas de anos passados que não foram empenhadas na época. Em 2023 eram R$ 43,7 milhões ${ofi}.</li>
    <li><b>R$ 103,3 milhões</b> do repasse federal de média e alta complexidade retidos em 2026 para pagar empréstimos: uma cessão de crédito do próprio Fundo e consignados dos hospitais ${ofi}.</li>
    <li><b>O Estado</b> repassou em 2026 (até outubro) só ${p1(59.6)} do que o orçamento municipal previa receber dele ${ofi}.</li>
    <li><b>No Conselho Municipal de Saúde</b>, a proposta de orçamento de 2025 foi reprovada (14 a 10) e a de 2026 foi aprovada com ressalvas depois de já ter sido enviada à Câmara ${ofi}.</li>
  </ul>

  ${cap(5, "Quem está investigando")}
  <ul>
    <li><b>Ministério Público de Minas Gerais:</b> ação civil pública de 23/11/2026 para garantir repasses à Santa Casa, HMTJ, HSVP, Ascomcer, Instituto Oncológico, Hospital Ana Nery e IBG Saúde ${ofi} (${lk(MP_ACP, "nota do MPMG")}).</li>
    <li><b>1ª CPI da Saúde</b> (instalada em 19/10/2026): uso das emendas impositivas dos vereadores destinadas à Saúde ${imp}.</li>
    <li><b>2ª CPI da Saúde</b> (aprovada em 30/11/2026, autor Maurício Delgado): atrasos, retenções e possíveis desvios nos repasses federais e estaduais aos hospitais, e efeitos como falta de insumos e leitos fechados. Membros: Cido Reis, Julinho Rossignoli, Juraci Scheffer, Vitinho e Maurício Delgado. Prazo inicial de 120 dias ${imp}.</li>
    <li><b>Tribunal de Contas do Estado:</b> a área técnica apontou possível quebra da ordem cronológica de pagamentos na Saúde em uma compra de 2025 (denúncia da empresa Irídia). Ainda não há julgamento ${imp}.</li>
  </ul>

  ${cap(6, "2027: por que a situação pode ficar mais crítica")}
  <div class="aviso-forte"><b>Atenção:</b> esta parte é uma leitura do Radar sobre os números oficiais do orçamento, não uma previsão garantida. O orçamento ainda pode mudar na Câmara, e a Prefeitura pode ter explicações que não aparecem nos documentos.</div>
  <div class="cs-comp">
    <span>2026 (aprovado)</span><span class="bb"><i class="v" style="width:${100 * saude26 / saude27}%"></i></span><span class="n">R$ 1,46 bi</span>
    <span>2027 (proposto)</span><span class="bb"><i style="width:100%"></i></span><span class="n">R$ 1,52 bi</span>
    <span>2026 (já empenhado até out.)</span><span class="bb"><i class="v" style="width:${100 * empenhado26 / saude27}%"></i></span><span class="n">R$ 1,32 bi</span>
  </div>
  ${sinais.map(([t, x]) => `<div class="cs-sinal"><b class="t">${t}</b><p>${x}</p></div>`).join("")}
  ${auditor(`<p><b>Como fizemos as contas:</b> orçamento da Saúde em 2027 = unidade Fundo Municipal de Saúde no anexo de despesa por unidade do projeto da LOA 2027 (Mensagem 4738/2026). Orçamento de 2026 = valor aprovado pela Câmara, divulgado pela Tribuna de Minas em 04/01/2026. Participação = orçamento da Saúde dividido pela despesa total de cada lei (R$ 4,77 bi em 2026 e R$ 5,93 bi em 2027). Empenhado em 2026 = despesa total com saúde no SIOPS até o 5º bimestre. Valores em reais correntes, sem correção pela inflação.</p>
    <p><b>Ressalva:</b> empenho não é pagamento, e parte do empenho do ano pode ser feita de uma vez no início. Por isso a comparação com 2027 mostra ordem de grandeza, não um déficit exato.</p>`)}

  ${cap(7, "Perguntas que o cidadão pode fazer")}
  <ul>
    <li>Se o dinheiro federal entra no Fundo de Saúde, por que os hospitais recebem com atraso? Em que data cada repasse do Ministério chegou e em que data foi pago a cada hospital?</li>
    <li>Quanto exatamente a Prefeitura deve hoje a cada hospital, e quanto disso vai passar para 2027?</li>
    <li>Como um orçamento de R$ 1,517 bilhão vai dar conta de 2027, se 2026 já tinha empenhado R$ 1,32 bilhão até outubro?</li>
    <li>Qual é a equipe técnica da nova secretária, e qual é o plano escrito para zerar as filas?</li>
    <li>Quando as habilitações federais das UPAs São Pedro e Santa Luzia serão renovadas?</li>
    <li>Qual é o cronograma real do Novo HPS?</li>
  </ul>

  <h2>Documentos e fontes</h2>
  <div class="ag-bt" style="flex-wrap:wrap">
    ${lk("http://siops.datasus.gov.br/consleirespfiscal.php", "SIOPS (aplicação em saúde)")}
    ${lk("https://consultafns.saude.gov.br/recursos/consulta-consolidada/repasse-bloco?page=1&count=50&ano=2026&sgUf=MG&coMunicipioIbge=313670", "Fundo Nacional de Saúde: repasses a JF")}
    ${lk(L.prop, "projeto da LOA 2027 na Câmara")}
    ${lk(L.sal + "anexo.php?t=p&cod=1597", "LOA 2027: despesa por unidade")}
    ${lk(L.sal + "anexo.php?t=p&cod=1594", "LOA 2027: gastos obrigatórios com saúde")}
    ${lk(MP_ACP, "MPMG: ação civil pública (23/11)")}
    ${lk(MP_MED, "MPMG: mediação (08/10)")}
    ${lk(RDQA("rag2025.pdf"), "Relatório Anual de Gestão 2025")}
    ${lk("https://www.pjf.mg.gov.br/conselhos/cms/reunioes/atas/index.php", "atas do Conselho Municipal de Saúde")}
    <a href="#/prefeitura/saude">Saúde: siga o dinheiro</a>
    <a href="#/prefeitura/hospitais">Hospitais</a>
    <a href="#/prefeitura/loa2027">Orçamento de 2027</a>
  </div>
  <p class="sub fonte-linha">Fontes oficiais: SIOPS (RREO Anexo 12), Fundo Nacional de Saúde, arquivos de despesas do Portal da Transparência da PJF, relatórios de gestão da Secretaria de Saúde (RAG e RDQA), atas do Conselho Municipal de Saúde, projeto da LOA 2027 (Câmara Municipal) e notas do MPMG. Imprensa: Tribuna de Minas, Acessa.com, Folha JF, Diário do Comércio, Itatiaia. O Radar mostra o que os documentos dizem; a Prefeitura e a Secretaria de Saúde podem ter explicações que não constam neles. Achou um erro? <a href="mailto:radarjflandia@gmail.com?subject=Erro%20no%20Radar">Avise aqui</a>.</p>`;
}

// Servidores na posse (dez/2020) x hoje (out/2026). Folhas de pagamento do Portal da Transparência da PJF, baixadas em 16/12/2026.
const SERV_POSSE = {
  antes: "dez/2020", depois: "out/2026",
  total: [10033, 11667], pessoas: [9310, 10704], estagiarios: [0, 333],
  vinculos: [["Temporários", 2958, 4583], ["Efetivos (concursados)", 6061, 6170], ["Comissionados", 390, 274], ["Emprego público e celetistas", 606, 601], ["Outros (Conselho Tutelar, cedidos, coordenação)", 18, 39]],
  areas: [["Educação", 5130, 6145, 2764, 3285], ["Saúde", 3039, 3537, 194, 912]],
};
function pgServPosse() {
  const S = SERV_POSSE, n = x => x.toLocaleString("pt-BR"), pct = (a, b) => (b >= a ? "+" : "") + Math.round(100 * (b - a) / a) + "%";
  const mx = Math.max(...S.vinculos.map(v => Math.max(v[1], v[2])));
  const sem = S.total[1] - S.estagiarios[1];
  app.innerHTML = `
    <h1>Servidores da Prefeitura: na posse x hoje</h1>
    <p class="sub">Quantas pessoas trabalham na Prefeitura de Juiz de Fora hoje, comparado com o mês anterior à posse da prefeita Margarida Salomão (janeiro de 2021), segundo as folhas de pagamento oficiais.</p>
    <div class="faixa-nums">
      <div><b>${n(S.total[0])}</b><span>servidores ativos em ${S.antes}</span></div>
      <div><b>${n(S.total[1])}</b><span>servidores ativos em ${S.depois}</span></div>
      <div><b>+${n(S.total[1] - S.total[0])}</b><span>a mais (${pct(S.total[0], S.total[1])})</span></div>
    </div>
    <div class="aviso-forte"><b>Quase todo o aumento veio de contratos temporários:</b> de ${n(S.vinculos[0][1])} para ${n(S.vinculos[0][2])} (${pct(S.vinculos[0][1], S.vinculos[0][2])}). Os concursados (efetivos) cresceram ${pct(S.vinculos[1][1], S.vinculos[1][2]).replace("+", "")}.</div>
    <h2>Por tipo de vínculo</h2>
    ${S.vinculos.map(([t, a, b]) => `<div class="tp-linha"><div class="tp-tit"><b>${esc(t)}</b><span>${n(a)} › ${n(b)} (${pct(a, b)})</span></div>
      <span class="tp-barra" style="opacity:.55"><i style="width:${100 * a / mx}%"></i></span><span class="tp-barra"><i style="width:${100 * b / mx}%"></i></span>
      <small class="sub">barra clara: ${S.antes}; barra cheia: ${S.depois}</small></div>`).join("")}
    <h2>Onde cresceu</h2>
    <div style="overflow-x:auto"><table class="tab-equipe"><thead><tr><th>Área</th><th>Ativos ${S.antes}</th><th>Ativos ${S.depois}</th><th>Temporários ${S.antes}</th><th>Temporários ${S.depois}</th></tr></thead>
      <tbody>${S.areas.map(([a, x, y, t1, t2]) => `<tr><td>${a}</td><td>${n(x)}</td><td>${n(y)} (${pct(x, y)})</td><td>${n(t1)}</td><td>${n(t2)} (${pct(t1, t2)})</td></tr>`).join("")}</tbody></table></div>
    <p class="sub">Na Saúde, os temporários quase quintuplicaram: de ${n(S.areas[1][3])} para ${n(S.areas[1][4])}.</p>
    <h2>Para ler com cuidado</h2>
    <ul>
      <li><b>Estagiários:</b> a folha de ${S.depois} traz ${n(S.estagiarios[1])} estagiários (a maioria lançada como temporário); a de ${S.antes} não traz nenhum. Sem eles, o total de hoje seria ${n(sem)}, ou seja, ${n(sem - S.total[0])} a mais (${pct(S.total[0], sem)}).</li>
      <li><b>Pessoas x matrículas:</b> uma pessoa pode ter duas matrículas (por exemplo, professor com dois cargos). Contando nomes diferentes, foram de ${n(S.pessoas[0])} para ${n(S.pessoas[1])} (${pct(S.pessoas[0], S.pessoas[1])}).</li>
      <li><b>Aposentados e pensionistas</b> ficaram fora da conta: a folha de 2020 incluía os dois grupos e a de 2026 não traz nenhum deles.</li>
      <li><b>Comissionados:</b> em janeiro de 2021, mês da posse, eram 580 na folha (troca de equipe); em ${S.depois}, ${n(S.vinculos[2][2])}.</li>
      <li>Contratar temporário é permitido por lei para necessidade temporária, como substituição de professores e reforço da saúde. O que a lei exige é concurso para vagas permanentes.</li>
    </ul>
    <h2>Perguntas que precisam de resposta</h2>
    <ul><li>Quantos dos ${n(S.vinculos[0][2])} temporários ocupam funções permanentes que deveriam ser de concurso?</li><li>Há concurso previsto para a Saúde e a Educação?</li><li>Quanto custa por mês a folha dos temporários?</li></ul>
    <p class="sub fonte-linha">Fonte: ${fonteLink("Portal da Transparência da Prefeitura")}, consulta de remuneração dos servidores (órgão PJF), planilhas das competências ${S.antes} e ${S.depois}, baixadas em 16/12/2026. Contagem de linhas da folha com vínculo ativo; áreas pela lotação (Educação inclui SE e SE/Fundeb; Saúde, SS). A planilha de nov/2026 ainda não estava publicada.</p>`;
}
