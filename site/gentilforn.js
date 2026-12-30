// Gentil Forn: contador de dias da interdição e o andamento da obra (#/prefeitura/gentil-forn), conferido em 29/12/2026.
// Quando a via reabrir, mesmo em meia pista, preencher GF_REABERTA com a data ("AAAA-MM-DD"): o contador para nesse dia.
const GF_INTERDITADA = "2026-02-24";
const GF_REABERTA = "";
function gfDias() {
  const hoje = new Intl.DateTimeFormat("en-CA", {timeZone: "America/Sao_Paulo"}).format(new Date());
  return Math.round((Date.parse(GF_REABERTA || hoje) - Date.parse(GF_INTERDITADA)) / 864e5);
}
function pgGentilForn() {
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const ato = (n, t) => lk("https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=" + n, t);
  const TM = "https://tribunademinas.com.br/noticias/cidade/";
  const NOTA = "https://www.pjf.mg.gov.br/noticias/view.php?modo=link2&idnoticia2=88472";
  const DOU = "https://www.in.gov.br/web/dou/-/portaria-mcid-n-1.850-de-28-de-dezembro-de-2026-753079599";
  const AUD = "https://www.camarajf.mg.gov.br/www/noticias/exibir/15076/Audiencia-Publica---Camara-debate-proposta-da-PJF-de-financiamento-para-obra-na-Estrada-Engenheiro-Gentil-Forn.html";
  const APR = "https://www.camarajf.mg.gov.br/www/noticias/exibir/15080/Camara-JF-aprova---Financiamento-de-R-864-milhoes-para-recuperacao-da-Estrada-Engenheiro-Gentil-Forn.html";
  const ACN = "https://www.acessa.com/cidade/2026/11/344053-obras-de-rs-90-milhoes-na-gentil-forn-devem-ser-licitadas-nas-proximas-semanas-afirma-prefeitura-de-jf.html";
  const ACJ = "https://www.acessa.com/cidade/2026/07/333701-juiz-de-fora-preve-investimento-de-rs91-milhoes-para-recuperar-a-estrada-gentil-forn.html";
  const ETAPAS = [
    ["ok", "Câmara autorizou o empréstimo", "14/07/2026"],
    ["ok", "Governo Federal selecionou a proposta", "29/12/2026"],
    ["meio", "Projetos básico e executivo", "Contratados em set/2026, por seis meses"],
    ["nao", "Contrato do empréstimo com a Caixa", "Assinatura não encontrada"],
    ["nao", "Licitação da obra", "Edital não encontrado"],
    ["nao", "Início da obra", "Previsto pela Prefeitura para 2027"],
  ];
  const ROT = {ok: "Feito", meio: "Em andamento", nao: "Falta"};
  const TEMPO = [
    ["24/02/2026", `A Prefeitura interdita a estrada de manhã, depois de deslizamentos (${lk(TM + "24-02-2026/engenheiro-gentil-forn-interditada.html", "Tribuna de Minas")}). No dia seguinte, a ${lk(NOTA, "nota oficial")} confirma o fechamento por risco geológico.`],
    ["28/04/2026", `Anteprojeto contratado sem licitação: Inexigibilidade 022/2026 (${ato(141477, "Diário Oficial")}).`],
    ["14/07/2026", `A Câmara ${lk(APR, "aprova o empréstimo")} de até R$ 86,42 milhões (Mensagem 4.734/2026).`],
    ["17/07/2026", `Publicada a Lei 15.446, que autoriza o empréstimo (${ato(144106, "Diário Oficial")}).`],
    ["30/09/2026", `Publicado o contrato dos projetos básico e executivo, com a Geophi Engenharia Ltda., por R$ 550.065,00 (${ato(146408, "Diário Oficial")}). Também sem licitação: Inexigibilidade 105/2026 (${ato(146330, "ato")}).`],
    ["11/11/2026", `A Prefeitura diz que pretende abrir a licitação “nas próximas semanas” (${lk(ACN, "Acessa.com")}).`],
    ["29/12/2026", `O Diário Oficial da União publica a ${lk(DOU, "Portaria MCID nº 1.850")}: proposta de Juiz de Fora selecionada, R$ 86.422.942,59, com a Caixa como agente financeiro.`],
  ];
  const n = gfDias();
  app.innerHTML = `
    <h1>Gentil Forn: o que já saiu do papel?</h1>
    <p class="sub">A estrada que liga a Cidade Alta ao Centro foi fechada depois das chuvas de fevereiro de 2026. Aqui está o que foi feito, o que falta e quanto custa. Conferido em 29/12/2026.</p>
    <section class="gf-placar" aria-label="Contador da interdição">
      <span class="gf-k">Estrada Engenheiro Gentil Forn</span>
      <span class="gf-n" role="text" aria-label="${n} dias">${String(n).split("").map(c => `<i aria-hidden="true">${c}</i>`).join("")}</span>
      <b>${GF_REABERTA ? "dias ficou interditada" : "dias interditada"}</b>
      <small>Desde 24 de fevereiro de 2026${GF_REABERTA ? "" : ". Este número sobe sozinho todo dia"}</small>
    </section>
    <div class="aviso-forte"><b>Selecionada não quer dizer paga.</b> A portaria de 29/12 é um passo oficial, mas não libera o dinheiro nem começa a obra. E o valor é um empréstimo com recursos do FGTS: o Município terá de pagar de volta.</div>
    <h2>Em que pé está</h2>
    <ol class="gf-et">${ETAPAS.map(([s, t, d]) => `<li class="${s}"><span class="gf-s">${ROT[s]}</span><span><b>${t}</b><small>${d}</small></span></li>`).join("")}</ol>
    <p class="sub">“Não encontrado” quer dizer que não achamos o ato no Diário Oficial do Município até 28/12/2026. A busca do Radar lê o começo de cada ato, então pode haver publicação que não cite o nome da estrada nesse trecho.</p>
    <h2>Quanto custa</h2>
    <div class="faixa-nums">
      <div><b>R$ 90,97 mi</b><span>custo total estimado da obra</span></div>
      <div><b>R$ 86,42 mi</b><span>empréstimo, 95% do total</span></div>
      <div><b>R$ 4,55 mi</b><span>contrapartida da Prefeitura</span></div>
    </div>
    <p>Na ${lk(AUD, "audiência pública de 13/07/2026")}, na Câmara, falou-se em juros de 6%, prazo de carência e pagamento em 20 anos. A notícia da Câmara não diz se os 6% são ao ano nem quanto a cidade vai pagar no total. Por isso, o Radar não calcula o valor final da dívida.</p>
    <p>Para fazer este empréstimo, a Prefeitura suspendeu dois projetos que teriam dinheiro do BNDES: a quinta adutora da Cesama (R$ 160 milhões) e as margens do Rio Paraibuna (R$ 150 milhões), segundo o ${lk(ACJ, "Acessa.com")}.</p>
    <h2>Linha do tempo</h2>
    <ul class="gf-lt">${TEMPO.map(([d, t]) => `<li><b>${d}</b><span>${t}</span></li>`).join("")}</ul>
    <h2>O que diz a Prefeitura</h2>
    <p>Em novembro, a Prefeitura estimou contratar a obra no início de 2027 e então liberar pelo menos uma das pistas, se os prazos da licitação e a segurança do terreno permitirem. A secretária de Obras disse que a encosta continua se movimentando, e que a via segue bloqueada para veículos e pedestres até os serviços começarem (${lk(ACN, "Acessa.com, 11/11/2026")}).</p>
    <h2>Perguntas em aberto</h2>
    <ul>
      <li>Quando será assinado o contrato com a Caixa?</li>
      <li>Quando sai o edital da obra?</li>
      <li>Quais são os juros, a carência e o custo total do empréstimo?</li>
      <li>Quando a estrada reabre, em meia pista e por completo?</li>
    </ul>
    <p class="sub fonte-linha">Como foi feito: o contador soma os dias corridos desde 24/02/2026, no horário de Brasília. Valores e datas vêm do Diário Oficial da União, do Diário Oficial do Município e da Câmara. Onde a fonte é a imprensa, o nome do veículo aparece no link. Sobre a contratação sem licitação: a lei permite a inexigibilidade para serviços técnicos especializados (Lei 14.133/2021, art. 74, III).</p>`;
}
