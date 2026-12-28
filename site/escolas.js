// ===== Ranking das escolas (#/prefeitura/escolas) =====
// Dados: data/prefeitura/escolas.json, gerado por scripts/escolas.py com arquivos do Inep.
// Municipais em primeiro lugar (utilidade pública); particulares e estaduais/federais como consulta.
let ESCOLAS = null;
const ES_VER = {etapa: "ai", nivel: "", busca: ""};
const ES_ETAPA = {
  ai: {t: "1º ao 5º ano", s: "5º ano", ind: "Ideb"},
  af: {t: "6º ao 9º ano", s: "9º ano", ind: "Ideb"},
  em: {t: "Ensino médio", s: "3º ano do médio", ind: "Ideb"},
  en: {t: "Enem 2025", s: "3º ano do médio", ind: "Enem"},
};
const esNota = x => x.toLocaleString("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1});
// notas iguais ficam na mesma posição
function esPosicoes(lista, valor) {
  const o = [...lista].sort((a, b) => valor(b) - valor(a) || a.n.localeCompare(b.n, "pt-BR"));
  let p = 0;
  return o.map((x, i) => { if (!i || valor(x) !== valor(o[i - 1])) p = i + 1; return [p, x]; });
}
async function pgEscolas(aba) {
  if (!ESCOLAS) {
    app.innerHTML = '<p class="carregando">Carregando…</p>';
    try { const r = await fetch("dados/prefeitura/escolas.json"); if (!r.ok) throw 0; ESCOLAS = await r.json(); }
    catch (e) { app.innerHTML = "<h1>Ranking das escolas</h1><p>Os dados ainda não estão disponíveis.</p>"; return; }
  }
  const D = ESCOLAS, rede = aba === "particulares" ? "particular" : aba === "estaduais" ? "publica" : "municipal";
  const daRede = D.escolas.filter(x => rede === "publica" ? x.r === "estadual" || x.r === "federal" : x.r === rede);
  const etapas = {municipal: ["ai", "af"], publica: ["ai", "af", "em", "en"], particular: ["en"]}[rede];
  if (!etapas.includes(ES_VER.etapa)) ES_VER.etapa = etapas[0];
  ES_VER.nivel = ""; ES_VER.busca = "";
  const M = D.escolas.filter(x => x.r === "municipal"), nota = (l, k) => l.filter(x => x[k] && x[k].st === "ok");
  const mAi = nota(M, "ai"), mAf = nota(M, "af");
  const acima = k => nota(M, k).filter(x => x[k].i25 >= D.publica_brasil[k]).length;
  const nd = k => M.filter(x => x[k] && x[k].st === "nd").length;
  const subiram = k => nota(M, k).filter(x => x[k].i23 != null).map(x => [Math.round((x[k].i25 - x[k].i23) * 10) / 10, x]).sort((a, b) => b[0] - a[0] || a[1].n.localeCompare(b[1].n, "pt-BR"));
  const sAi = subiram("ai"), corte = sAi[4] ? sAi[4][0] : 0, top = sAi.filter(([d]) => d >= corte && d > 0);
  const abas = [["", "municipal", "Escolas municipais", "da Prefeitura"], ["/estaduais", "publica", "Estaduais e federais", "públicas"], ["/particulares", "particular", "Particulares", "só ensino médio"]];

  app.innerHTML = `
  <style>
    .es-hero{background:linear-gradient(135deg,#0b2545,#0f6b4b);color:#fff;border-radius:16px;padding:18px;margin:6px 0 12px}.es-hero h1{color:#fff;margin:0 0 6px}.es-hero p{margin:0;opacity:.95}
    .es-abas{display:grid;grid-template-columns:1.6fr 1fr 1fr;gap:8px;margin:14px 0}
    .es-abas a{display:flex;flex-direction:column;justify-content:center;text-decoration:none;color:var(--tinta);background:var(--calcada);border-radius:12px;padding:10px 12px;line-height:1.2;font-size:15px}
    .es-abas a small{color:var(--apoio)}.es-abas a.princ{font-size:19px;border:2px solid var(--verde)}.es-abas a.on{background:var(--verde);color:#fff}.es-abas a.on small{color:#fff}
    .es-et{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.es-et button{font:inherit;font-weight:700;border:2px solid #0b2545;background:#fff;color:#0b2545;border-radius:999px;padding:8px 16px;cursor:pointer;min-height:44px}.es-et button[aria-pressed=true]{background:#0b2545;color:#fff}
    .es-filtros{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}.es-filtros label{font-size:14px;color:var(--apoio)}.es-filtros input,.es-filtros select{display:block;width:100%;font:inherit;padding:10px;border:1px solid #b8c0ca;border-radius:10px;background:#fff;color:var(--tinta);min-height:46px}
    .es-l{border-bottom:1px solid var(--linha)}.es-l summary{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:11px 2px;cursor:pointer;list-style:none}.es-l summary::-webkit-details-marker{display:none}
    .es-p{font-family:"Barlow Condensed",sans-serif;font-weight:700;font-size:23px;color:#0b2545}.es-n b{display:block;line-height:1.25}.es-n small{color:var(--apoio)}
    .es-v{text-align:right;font-family:"Barlow Condensed",sans-serif;font-weight:700;font-size:27px;line-height:1;color:#0b2545}.es-v small{display:block;font:500 13px/1.3 "Barlow",sans-serif;color:var(--apoio);margin-top:3px}
    .es-b{grid-column:2/-1;height:8px;background:var(--calcada);border-radius:4px;overflow:hidden}.es-b i{display:block;height:100%;background:var(--verde);border-radius:4px}
    .es-d{background:var(--calcada);border-radius:10px;padding:10px 12px;margin:0 0 12px;font-size:15px}.es-d p{margin:0 0 4px}
    .es-abre{color:var(--azul);font-size:13px;text-decoration:underline}
    .es-sobe{display:flex;justify-content:space-between;gap:12px;background:var(--verde-claro);border-radius:10px;padding:10px 12px;margin:6px 0}.es-sobe b:last-child{color:var(--verde);white-space:nowrap}
    @media (max-width:560px){.es-abas{grid-template-columns:1fr 1fr}.es-abas a.princ{grid-column:1/-1}.es-filtros{grid-template-columns:1fr}}
  </style>
  <div class="es-hero"><h1>Ranking das escolas de Juiz de Fora</h1><p>Como está a escola municipal do seu bairro? Procure pelo nome, veja a nota oficial e saiba o que perguntar.</p></div>
  <nav class="es-abas" aria-label="Tipo de escola">${abas.map(([h, r, t, s]) => `<a href="#/prefeitura/escolas${h}" class="${r === "municipal" ? "princ" : ""}${r === rede ? " on" : ""}"${r === rede ? ' aria-current="page"' : ""}><b>${t}</b><small>${s}</small></a>`).join("")}</nav>
  ${rede === "municipal" ? `
  <div class="faixa-nums">
    <div><b>${esNota(D.rede_municipal.ai[1])}</b><span>Ideb da rede municipal do 1º ao 5º ano. Era ${esNota(D.rede_municipal.ai[0])} em 2023. Rede pública do Brasil: ${esNota(D.publica_brasil.ai)}</span></div>
    <div><b>${esNota(D.rede_municipal.af[1])}</b><span>Ideb da rede municipal do 6º ao 9º ano. Era ${esNota(D.rede_municipal.af[0])} em 2023. Rede pública do Brasil: ${esNota(D.publica_brasil.af)}</span></div>
    <div><b>${acima("ai")} de ${mAi.length}</b><span>escolas municipais com nota alcançaram a média pública do país no 1º ao 5º ano. No 6º ao 9º, foram ${acima("af")} de ${mAf.length}</span></div>
  </div>
  <div class="info"><b>O que é o Ideb?</b> É a nota oficial do Governo Federal para as escolas, de 0 a 10. Junta duas coisas: a prova de português e matemática e quantos alunos passaram de ano.</div>` : rede === "particular" ? `
  <div class="aviso"><b>Aqui a nota é outra.</b> Nenhuma escola particular da cidade tem Ideb próprio divulgado, porque a prova federal só é aplicada em uma amostra delas. Por isso usamos a média do Enem, que só vale para o ensino médio. Não dá para comparar com o Ideb das municipais.</div>
  <p class="sub">Das ${D.particulares_medio} particulares com ensino médio em 2025, ${daRede.filter(x => x.en).length} tiveram pelo menos 10 alunos com nota nas cinco provas. As outras não entram na lista. Para o ensino fundamental particular, não encontramos nota oficial por escola.</p>` : `
  <p class="sub">Escolas do Governo de Minas e do Governo Federal. A Prefeitura não administra estas escolas. Algumas selecionam alunos por prova, sorteio ou regra própria, o que influencia a nota.</p>`}
  <div class="es-et" role="group" aria-label="Etapa">${etapas.length > 1 ? etapas.map(k => `<button type="button" data-k="${k}">${ES_ETAPA[k].t}</button>`).join("") : ""}</div>
  <div class="es-filtros"><label>Procurar escola${rede === "municipal" ? " ou bairro" : ""}<input type="search" id="es-q" autocomplete="off"></label>${rede === "particular" ? "" : `<label>Comparar só escolas com alunos de realidade parecida<select id="es-nv"></select></label>`}</div>
  <div id="es-lista" aria-live="polite"></div>
  ${rede === "municipal" ? `
  <h2>Quem mais subiu do 1º ao 5º ano</h2>
  <p class="sub">Diferença entre o Ideb de 2023 e o de 2025, nas ${sAi.length} escolas municipais que têm as duas notas.</p>
  ${top.map(([d, x]) => `<div class="es-sobe"><span><b>${esc(x.n)}</b><br><small>de ${esNota(x.ai.i23)} para ${esNota(x.ai.i25)}</small></span><b>+${esNota(d)}</b></div>`).join("")}
  <h2>Por que tantas escolas estão sem nota?</h2>
  <p>Em 2025, <b>${nd("af")} escolas municipais do 6º ao 9º ano</b> e ${nd("ai")} do 1º ao 5º ficaram sem Ideb porque poucos alunos fizeram a prova. É o que diz a planilha do Inep: número de participantes insuficiente. As outras sem nota têm turmas muito pequenas ou não aparecem com resultado.</p>
  <p><b>A pergunta que fica:</b> por que faltou aluno no dia da prova, e o que a Prefeitura vai fazer para a próxima, em 2027? Sem nota, a família fica sem saber como a escola está.</p>
  <h2>O que perguntar na escola</h2>
  <ul><li>Qual foi o resultado em português e em matemática, e o que mudou desde então?</li><li>Há reforço para quem está com dificuldade? Em que dia e horário?</li><li>Faltam professores, material ou reforma? O que já foi pedido à Prefeitura?</li></ul>
  <div class="info"><b>Nota baixa não é culpa do professor nem do aluno.</b> Mostra onde é preciso mais apoio. Quem cuida da rede municipal é a Secretaria de Educação. Veja também <a href="#/prefeitura/educacao">a educação da cidade em números</a>.</div>` : ""}
  <details class="mais"><summary>Como o Radar fez esta lista</summary>
    <p><b>Municipais, estaduais e federais:</b> a ordem é a do Ideb 2025, publicado pelo Inep em agosto de 2026. Uma lista para cada etapa. Escolas com a mesma nota ficam na mesma posição.</p>
    <p><b>Enem 2025:</b> esta conta é do Radar, não do Inep. Usamos os dados abertos do exame. Entram só os alunos com nota nas cinco provas. Somamos as cinco notas, dividimos por cinco e tiramos a média da escola. Só aparecem escolas com 10 alunos ou mais e com 3º ano do ensino médio regular.</p>
    <p><b>Cuidado com o Enem:</b> o Inep parou de divulgar o Enem por Escola em 2015, por entender que ele não serve para medir sozinho a qualidade do ensino. Um colégio pode ter mais de uma unidade registrada, e os alunos de nota mais alta podem estar em uma delas. Por isso mostramos quantos alunos entraram na conta.</p>
    <p><b>Realidade parecida:</b> é o Indicador de Nível Socioeconômico (Inse) de 2023, do Inep, que vai de I a VIII. Considera a escolaridade dos pais e o que a família tem em casa. Quanto maior, melhor a condição das famílias. O de 2025 ainda não foi encontrado.</p>
    <p><b>Não existe nota inventada aqui.</b> Não misturamos Ideb com Enem nem demos peso a nada. Escola sem nota não vai para o fim da fila: aparece separada.</p>
    <p><b>O que a nota não mostra:</b> inclusão, acolhimento, estrutura, projetos e segurança. Visite a escola antes de decidir.</p>
    <p><b>Bairros:</b> vieram da lista de escolas do projeto Aprender em Rede, da UFJF. Quando não encontramos, o bairro não aparece.</p>
  </details>
  <p class="sub fonte-linha">Fontes: <a href="https://download.inep.gov.br/ideb/resultados/divulgacao_anos_iniciais_escolas_2025.zip">Ideb 2025, 1º ao 5º ano</a> · <a href="https://download.inep.gov.br/ideb/resultados/divulgacao_anos_finais_escolas_2025.zip">6º ao 9º ano</a> · <a href="https://download.inep.gov.br/ideb/resultados/divulgacao_ensino_medio_escolas_2025.zip">ensino médio</a> · <a href="https://download.inep.gov.br/microdados/microdados_enem_2025.zip">Enem 2025 (1 GB)</a> · <a href="https://download.inep.gov.br/informacoes_estatisticas/indicadores_educacionais/2023/nivel_socioeconomico/INSE_2023_escolas.xlsx">Nível socioeconômico 2023</a> · <a href="https://download.inep.gov.br/dados_abertos/microdados_censo_escolar_2025_.zip">Censo Escolar 2025</a> · <a href="https://folhaestado.com.br/confira-como-acessar-os-resultados-do-ideb-por-escola/" target="_blank" rel="noopener">média pública do Brasil (imprensa)</a> · <a href="https://www2.ufjf.br/projetoaprenderemrede/escolas-participantes/" target="_blank" rel="noopener">bairros (UFJF)</a>. Apuração de ${esc(D.apurado_em)}. Achou um erro? <a href="mailto:radarjflandia@gmail.com?subject=Ranking%20das%20escolas">Avise aqui</a>.</p>`;

  const q = document.getElementById("es-q"), nv = document.getElementById("es-nv"), alvo = document.getElementById("es-lista");
  const bots = [...app.querySelectorAll(".es-et button")];
  const linha = ([p, x]) => {
    const k = ES_ETAPA[ES_VER.etapa] && ES_VER.etapa, d = x[k], enem = k === "en", v = enem ? d.m : d.i25;
    const dif = !enem && d.i23 != null ? Math.round((d.i25 - d.i23) * 10) / 10 : null;
    const lado = enem ? `${fmt(d.q)} alunos` : dif == null ? "sem nota em 2023" : dif > 0 ? `subiu ${esNota(dif)}` : dif < 0 ? `caiu ${esNota(-dif)}` : "igual a 2023";
    const tags = [x.b, x.r === "federal" ? "federal" : ""].filter(Boolean).join(" · ");
    const det = enem
      ? `<p><b>Média por prova:</b> redação ${esNota(d.p[4])}, matemática ${esNota(d.p[3])}, linguagens ${esNota(d.p[2])}, ciências humanas ${esNota(d.p[1])}, ciências da natureza ${esNota(d.p[0])}.</p><p><b>Quem entrou na conta:</b> ${fmt(d.q)} alunos. A escola tinha ${fmt(d.al)} matriculados no 3º ano em 2025.</p>`
      : `<p><b>Prova de português:</b> ${esNota(d.lp)}. <b>Matemática:</b> ${esNota(d.mt)}. (Pontos do Saeb, escala do Inep.)</p><p><b>Passaram de ano:</b> ${esNota(d.ap)}% dos alunos em 2025.</p>${d.i23 != null ? `<p><b>Ideb em 2023:</b> ${esNota(d.i23)}.</p>` : ""}<p><b>Alunos no ${ES_ETAPA[k].s}:</b> ${fmt(d.al)}.${d.al < 20 ? " Turma pequena: a nota pode variar muito de um ano para outro." : ""}</p>`;
    return `<details class="es-l"><summary><span class="es-p">${p}º</span><span class="es-n"><b>${esc(x.n)}</b><small>${tags ? esc(tags) + " · " : ""}</small><span class="es-abre">ver detalhes</span></span><span class="es-v">${esNota(v)}<small>${lado}</small></span><span class="es-b"><i style="width:${Math.round(enem ? v / 10 : v * 10)}%"></i></span></summary><div class="es-d">${det}${x.ns ? `<p><b>Nível socioeconômico dos alunos:</b> ${esc(x.ns)}, em uma escala de I a VIII (2023).</p>` : ""}</div></details>`;
  };
  const desenha = () => {
    const k = ES_VER.etapa, tem = x => x[k] && (k === "en" || x[k].st === "ok");
    bots.forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
    const base = daRede.filter(tem), todas = esPosicoes(base.filter(x => !ES_VER.nivel || x.ns === ES_VER.nivel), x => k === "en" ? x[k].m : x[k].i25);
    const casa = x => !ES_VER.busca || norm(x.n + " " + (x.b || "")).includes(norm(ES_VER.busca).trim());
    const vis = todas.filter(([, x]) => casa(x));
    const sem = k === "en" ? [] : daRede.filter(x => x[k] && x[k].st !== "ok" && casa(x) && (!ES_VER.nivel || x.ns === ES_VER.nivel));
    const NOME = {municipal: "escolas municipais", publica: "escolas estaduais e federais", particular: "escolas particulares"}[rede];
    alvo.innerHTML = `<h2>${k === "en" ? "Média no Enem 2025" : `${ES_ETAPA[k].t}: Ideb 2025`}</h2>
      <p class="sub">${todas.length} ${NOME} com nota${ES_VER.nivel ? `, todas de nível socioeconômico ${esc(ES_VER.nivel)}` : ""}. ${k === "en" ? "Vai de 0 a 1.000." : "Vai de 0 a 10."} Toque na escola para ver mais.</p>
      ${vis.map(linha).join("")}
      ${sem.length ? `<h3>Sem nota divulgada (${sem.length})</h3><p class="sub">Não quer dizer que a escola é ruim. O Inep não publicou o resultado de 2025.</p>${sem.map(x => `<div class="es-sobe" style="background:var(--calcada)"><span><b>${esc(x.n)}</b>${x.b ? `<br><small>${esc(x.b)}</small>` : ""}</span><small style="text-align:right;color:var(--apoio)">${x[k].st === "nd" ? "poucos alunos fizeram a prova" : "sem resultado na planilha"}<br>${fmt(x[k].al)} no ${ES_ETAPA[k].s}</small></div>`).join("")}` : ""}
      ${!vis.length && !sem.length ? "<p>Nenhuma escola encontrada. Tente só uma parte do nome.</p>" : ""}`;
  };
  const niveis = () => {
    if (!nv) return;
    const k = ES_VER.etapa, ns = {};
    daRede.forEach(x => { if (x.ns && x[k] && (k === "en" || x[k].st === "ok")) ns[x.ns] = (ns[x.ns] || 0) + 1; });
    if (ES_VER.nivel && !ns[ES_VER.nivel]) ES_VER.nivel = "";
    nv.innerHTML = `<option value="">Todas</option>` + ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"].filter(n => ns[n]).map(n => `<option value="${n}"${n === ES_VER.nivel ? " selected" : ""}>Nível ${n} (${ns[n]} escola${ns[n] > 1 ? "s" : ""})</option>`).join("");
  };
  bots.forEach(b => b.onclick = () => { ES_VER.etapa = b.dataset.k; niveis(); desenha(); });
  q.oninput = () => { ES_VER.busca = q.value; desenha(); };
  if (nv) nv.onchange = () => { ES_VER.nivel = nv.value; desenha(); };
  niveis(); desenha();
}
