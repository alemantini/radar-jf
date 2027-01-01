// Prazo vencido: leis que deram prazo para a Prefeitura publicar as regras (#/prazos). Conferido em 31/12/2026.
// Quando sair o decreto de uma lei, preencher "regra" com [data "AAAA-MM-DD", nome do decreto, número do ato]: o contador para nesse dia.
const PRAZOS_CONFERIDO = "31/12/2026";
const ATO = id => `https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=${id}`;
const PRAZOS = [
  {lei: "Lei Complementar 269/2025", pub: "2025-06-27", dias: 180, t: "Gente treinada para usar o desfibrilador", d: "Locais obrigados a ter desfibrilador precisam de pelo menos uma pessoa treinada por turno.", autor: "Dr. Marcelo Condé", art: "art. 2º", url: ATO(131425)},
  {lei: "Lei 15.171/2025", pub: "2025-08-05", dias: 90, t: "Onde descartar pilhas, remédios, óleo e eletrônicos", d: "Cria programa de educação ambiental e pontos de coleta para o lixo que não pode ir na lixeira comum.", autor: "Dr. Marcelo Condé", art: "art. 7º", url: ATO(132776)},
  {lei: "Lei 15.244/2025", pub: "2025-11-19", dias: 90, t: "Pagar guia atrasada sem pedir 2ª via", d: "A guia da Prefeitura calcularia juros e multa sozinha, como um boleto de banco.", autor: "Pardal", art: "art. 9º", url: ATO(136679)},
  {lei: "Lei 15.304/2026", pub: "2026-01-07", dias: 120, t: "Cuidado com os animais de quem vive na rua", d: "Prevê veterinário gratuito, comida, água e abrigo que aceite a pessoa junto com o animal.", autor: "Kátia Franco", art: "art. 8º", url: ATO(138194)},
  {lei: "Lei 15.382/2026", pub: "2026-04-18", dias: 60, t: "Segurança na vacinação de cães e gatos", d: "Cria normas para as campanhas públicas, com plantão do Canil Municipal por 48 horas depois.", autor: "Kátia Franco", art: "art. 8º", url: ATO(141293)},
  {lei: "Lei 15.373/2026", pub: "2026-04-14", dias: 90, t: "Ensinar gestantes a agir quando o bebê engasga", d: "Inclui primeiros socorros no pré-natal do SUS na cidade.", autor: "Cido Reis", art: "art. 5º", url: ATO(141085)},
  {lei: "Lei 15.384/2026", pub: "2026-04-24", dias: 90, t: "Retirada da espirradeira, planta tóxica", d: "Proíbe plantar e vender a espécie. Faltam os critérios para trocar as plantas e fiscalizar.", autor: "Kátia Franco", art: "art. 7º", url: ATO(141382)},
  {lei: "Lei 15.385/2026", pub: "2026-04-24", dias: 90, t: "Cadastro na hora em que o animal recebe o microchip", d: "O registro do animal e do tutor é feito no momento da aplicação. A lei pede regras \"no que couber\".", autor: "Kátia Franco", art: "art. 5º", url: ATO(141383)},
  {lei: "Lei 15.411/2026", pub: "2026-05-26", dias: 90, t: "Garantia de salário para os terceirizados", d: "A empresa contratada deixa uma garantia para cobrir salários e direitos se não pagar.", autor: "Pardal e Maurício Delgado", art: "art. 8º", url: ATO(142515)},
  {lei: "Lei 15.438/2026", pub: "2026-07-09", dias: 60, t: "Uso do espaço público e pessoas em situação de rua", d: "Define como a Prefeitura deve agir, com avisos, relatórios e ligação com a assistência social e a saúde.", autor: "Sargento Mello Casal", art: "art. 10", url: "https://www.camarajf.mg.gov.br/sal/norma.php?njt=LEI&njn=15438&njc=", veto: true},
  {lei: "Lei Complementar 277/2025", pub: "2025-10-27", dias: 90, t: "Alvará de obras pela internet", d: "O responsável declara os dados e o alvará sai por um processo simplificado.", autor: "Pardal", art: "art. 15", url: ATO(135890), regra: ["2026-01-24", "Decreto 17.656", 138767]},
  {lei: "Lei Complementar 310/2026", pub: "2026-12-19", dias: 120, t: "Ajuste nas regras do alvará pela internet", d: "A Prefeitura precisa atualizar o decreto do alvará com as mudanças de dezembro.", autor: "Prefeitura", art: "art. 8º", url: ATO(149218)},
];
function prazoConta(p) {
  const hoje = new Intl.DateTimeFormat("en-CA", {timeZone: "America/Sao_Paulo"}).format(new Date());
  const fim = Date.parse(p.pub) + p.dias * 864e5;
  const ate = p.regra ? Date.parse(p.regra[0]) : Date.parse(hoje);
  return {...p, vence: new Date(fim).toISOString().slice(0, 10), atraso: Math.round((ate - fim) / 864e5)};
}
function pgPrazos() {
  const P = PRAZOS.map(prazoConta);
  const venc = P.filter(p => !p.regra && p.atraso > 0).sort((a, b) => b.atraso - a.atraso);
  const feitas = P.filter(p => p.regra), corre = P.filter(p => !p.regra && p.atraso <= 0);
  const top = venc[0], dd = n => `${fmt(n)} ${n === 1 ? "dia" : "dias"}`;
  const assinadas = venc.filter(p => !p.veto).length;
  const item = (p, n, rot, cls) => `<li class="${cls}"><span class="pz-n"><b>${fmt(n)}</b><small>${rot}</small></span>
      <div><b class="pz-t">${p.t}</b><p>${p.d}</p>
      <p class="pz-m">${p.regra ? `Prazo até ${dataBR(p.vence)}. <a href="${ATO(p.regra[2])}" target="_blank" rel="noopener">${p.regra[1]}</a> publicado em ${dataBR(p.regra[0])}.` : `${p.atraso > 0 ? "Venceu" : "Vence"} em ${dataBR(p.vence)} (${p.dias} dias).`} <a href="${p.url}" target="_blank" rel="noopener">${p.lei}</a>, ${p.art}. Autoria: ${p.autor}.${p.veto ? " A prefeita vetou e a Câmara derrubou o veto." : ""}</p></div></li>`;
  app.innerHTML = `
    <style>
    .pz-l{list-style:none;padding:0;margin:10px 0}
    .pz-l li{display:grid;grid-template-columns:84px 1fr;gap:16px;padding:16px 0;border-bottom:1px solid var(--linha)}
    .pz-n{text-align:center;align-self:start;background:#1c2430;color:#fff;border-radius:10px;padding:8px 4px 9px}
    .pz-n b{display:block;font:700 40px/1 "Barlow Condensed",sans-serif;font-variant-numeric:tabular-nums}
    .pz-n small{display:block;font-size:13px;line-height:1.2;margin-top:3px}
    .pz-l .ok .pz-n{background:var(--verde)}
    .pz-l .corre .pz-n{background:var(--amarelo);color:#1c2430}
    .pz-autor{border:2px solid #0b2545;border-radius:10px;padding:11px 14px;margin:12px 0;font-size:15px;line-height:1.4}.pz-autor b{display:block;font-size:17px;color:#0b2545}
    .gf-placar>.pz-marca{margin:14px -16px -18px;padding:10px 12px;background:#1c2430;color:#fff;font-weight:700;font-size:15px}
    .pz-t{font-size:18px;line-height:1.25}.pz-l p{margin:4px 0 0}.pz-l .pz-m{color:var(--apoio);font-size:14px}
    </style>
    <h1>Prazo vencido: a lei saiu, e as regras?</h1>
    <p class="sub">Algumas leis da cidade dão um número de dias para a Prefeitura publicar as regras de como cumprir. O Radar conta os dias.</p>
    <p class="pz-autor"><b>Levantamento próprio do Radar JFlândia</b>Pesquisa, conferência e contagem feitas por nós, lei por lei. Publicado em ${PRAZOS_CONFERIDO}.</p>
    <section class="gf-placar" aria-label="Contador do prazo mais antigo">
      <span class="gf-k">O prazo mais antigo venceu há</span>
      <span class="gf-n" role="text" aria-label="${dd(top.atraso)}">${String(top.atraso).split("").map(c => `<i aria-hidden="true">${c}</i>`).join("")}</span>
      <b>dias</b>
      <small>${top.t} (${top.lei}). Este número sobe sozinho todo dia</small>
      <span class="pz-marca">Levantamento: Radar JFlândia · jflandia.com.br</span>
    </section>
    <div class="faixa-nums">
      <div><b>${venc.length}</b><span>prazos vencidos, sem as regras encontradas</span></div>
      <div><b>${feitas.length}</b><span>cumprido dentro do prazo</span></div>
      <div><b>${corre.length}</b><span>ainda correndo</span></div>
    </div>
    <div class="aviso-forte"><b>O outro lado: esse prazo pode não valer.</b> O Supremo Tribunal Federal já decidiu, em leis de outros lugares, que os parlamentares não podem dar prazo para o governo regulamentar uma lei (<a href="https://juris.damasio.com.br/jurisprudencia/julgado/1037/lei-estadual-poder-executivo-e-prazo-para-regulamentacao" target="_blank" rel="noopener">ADI 4728, de 2021</a>). Não encontramos decisão sobre estas leis de Juiz de Fora.</div>
    <p>Por isso, a pergunta vai para os dois lados. <b>Para a Câmara:</b> por que escrever um prazo que a Justiça pode derrubar? <b>Para a Prefeitura:</b> ${assinadas} destas ${venc.length} leis foram assinadas pela prefeita, com o prazo no texto. Quando saem as regras?</p>
    <h2>Vencidos</h2>
    <ol class="pz-l">${venc.map(p => item(p, p.atraso, p.atraso === 1 ? "dia depois" : "dias depois", "")).join("")}</ol>
    <h2>Cumprido no prazo</h2>
    <ol class="pz-l">${feitas.map(p => item(p, -p.atraso, p.atraso === -1 ? "dia antes" : "dias antes", "ok")).join("")}</ol>
    ${corre.length ? `<h2>Ainda no prazo</h2><ol class="pz-l">${corre.map(p => item(p, -p.atraso, "dias restantes", "corre")).join("")}</ol>` : ""}
    <h2>Sem as regras, a lei não vale?</h2>
    <p>Vale. As dez leis com prazo vencido já estão em vigor, e parte delas pode estar sendo cumprida mesmo sem decreto. O que falta é o detalhe: quem fiscaliza, como pedir, qual o passo a passo. Só a Prefeitura pode dizer o que já faz.</p>
    <h2>Vai usar este levantamento?</h2>
    <p>As leis e os decretos são públicos. A seleção, os textos e a contagem desta página são trabalho do Radar JFlândia. Pode compartilhar e citar, com o crédito: <b>"Fonte: Radar JFlândia, jflandia.com.br"</b>.</p>
    <h2>Como conferimos</h2>
    <p>Conferido em ${PRAZOS_CONFERIDO}.</p>
    <ul>
      <li>Lemos o texto completo das 417 leis que estão na nossa cópia do Diário Oficial da Prefeitura, de janeiro de 2025 a 31/12/2026, e separamos as que dão prazo obrigatório para regulamentar.</li>
      <li>Procuramos o número de cada lei no texto completo dos decretos publicados depois dela (menos os de crédito do orçamento) e no começo dos outros atos. Também procuramos por assunto.</li>
      <li>"Não encontrado" quer dizer que não achamos. A regra pode ter saído em outro tipo de ato, sem citar a lei no começo.</li>
      <li>Ficaram de fora as leis que dizem "poderá" ou "preferencialmente", porque não obrigam.</li>
      <li>Cerca de 130 leis desse período não estão nessa cópia, porque saem no Diário da Câmara. Delas, só a Lei 15.438 entrou aqui. Pode haver outras com prazo.</li>
      <li>Os dias são corridos, contados da publicação. A Lei 15.411 e a Lei Complementar 277 não dizem de quando contar: usamos a mesma regra.</li>
    </ul>
    <p>Achou a regra de alguma destas leis? <a href="mailto:radarjflandia@gmail.com?subject=Prazo%20vencido">Avise aqui</a> que a gente corrige: radarjflandia@gmail.com. Veja também: <a href="#/leis">Lei que não manda em nada</a>.</p>`;
}
