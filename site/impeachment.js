// ===== Pedido de impeachment da prefeita (#/impeachment), conferido em 16/12/2026 =====
// Denúncia por infração político-administrativa protocolada em 11/12/2026 pelo vereador Sargento Mello Casal.
// Página de contexto: rito, números oficiais da saúde, votos da Câmara. Atualizar à mão quando a denúncia for lida/votada.
function pgImpeachment() {
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const ofi = `<span class="im-selo of">documento oficial</span>`, imp = `<span class="im-selo im">imprensa</span>`;
  const DL201 = "https://www.planalto.gov.br/ccivil_03/decreto-lei/del0201.htm";
  const LOM = "https://www.camarajf.mg.gov.br/www/LeiOrganicaMunicipal2026.pdf";
  const SV46 = "https://portal.stf.jus.br/jurisprudencia/sumariosumulas.asp?base=26&sumula=2368";
  const MP_MED = "https://www.mpmg.mp.br/portal/menu/comunicacao/noticias/apos-intermediacao-do-mpmg-municipio-de-juiz-de-fora-apresenta-plano-para-regularizar-repasses-financeiros-a-servicos-de-saude-2C9F8AA6A113ED0F01A11D75D8667BF0-00.shtml";
  const MP_ACP = "https://www.mpmg.mp.br/portal/menu/comunicacao/noticias/mpmg-ajuiza-acao-para-garantir-repasses-a-hospitais-do-sus-em-juiz-de-fora.shtml";
  const DESP = "https://www.pjf.mg.gov.br/transparencia/dados_abertos/arquivos/despesas_26.json";
  const CPI = "https://www.camarajf.mg.gov.br/www/noticias/exibir/15365/Comissao-Parlamentar---CPI-das-Emendas-da-Saude-anuncia-convocacao-de-mais-dois-nomes.html";
  const PL305 = "https://www.camarajf.mg.gov.br/www/noticias/exibir/15364/Andre-Mariano-Negro-Bussola-Sargento-Mello-Casal-e-Vitinho---Regras-de-transparencia-e-prazo-para-repasse-de-verbas-da-saude-a-hospitais-particulares-que-atendem-o-SUS.html";
  const ACESSA = "https://www.acessa.com/cidade/2026/12/346000-vereador-protocola-denuncia-que-pode-levar-a-cassacao-de-margarida-salomao-em-juiz-de-fora.html";
  const PLOX = "https://plox.com.br/noticia/11/12/2026/tarifa-onibus-sobe-60-juiz-fora-impeachment-prefeita";
  const FOLHAS = "https://brasilemfolhas.com.br/2026/12/vereador-pede-impeachment-de-prefeita-de-juiz-de-fora/";
  const CAM23 = "https://www.camarajf.mg.gov.br/www/noticias/exibir/13646/Juiz-de-Fora-elege-23-vereadores-para-a-Camara-Municipal.html";
  const MIDIA = "https://www.midiamineira.com.br/2026/12/vereador-mello-casal-pede-impeachment.html";
  const TRIB_ACP = "https://tribunademinas.com.br/noticias/politica/24-11-2026/ministerio-publico-vai-a-justica-por-atrasos-nos-repasses-da-prefeitura-de-juiz-de-fora-a-hospitais-do-sus.html";
  const TRIB_AP = "https://tribunademinas.com.br/noticias/politica/22-10-2026/tjmg-nega-pedido-de-urgencia-contra-a-prefeitura-em-acao-sobre-recursos-da-saude.html";
  const TRIB_PAR = "https://tribunademinas.com.br/noticias/politica/10-11-2026/crise-da-saude.html";
  const LIMINAR = "https://www.acessa.com/cidade/2026/12/346176-justica-suspende-aumento-de-60-e-mantem-passagem-de-onibus-a-rs-375-em-juiz-de-fora.html";
  const tempo = [
    ["maio/2026", "O SindSaúde-JF avisa o Ministério Público que mais de R$ 10 milhões de emendas federais para a saúde estariam parados havia mais de 12 meses, já depositados em conta da Prefeitura.", imp, ACESSA],
    ["26/09/2026", "O vereador Sargento Mello Casal entra com ação popular contra a Prefeitura sobre os recursos da saúde. O pedido de urgência foi negado na 1ª instância e depois no TJMG.", imp, TRIB_AP],
    ["08/10/2026", "Em reunião mediada pelo Ministério Público, a Prefeitura reconhece R$ 43,4 milhões em pendências com os hospitais: R$ 26,2 milhões (mais de 60% do que devia de períodos anteriores) e R$ 17,2 milhões de emendas já liberadas para pagamento.", ofi, MP_MED],
    ["19/10/2026", "A Câmara instala a CPI das Emendas da Saúde, que tem o vereador Mello Casal entre os cinco membros.", ofi, CPI],
    ["10/11/2026", "Hospitais do SUS param parcialmente e atendem só urgência e emergência. A Prefeitura diz que segue em diálogo e cumpre o acordo com o Ministério Público.", imp, TRIB_PAR],
    ["23/11/2026", "O Ministério Público entra com ação civil pública para garantir os repasses aos hospitais. A Prefeitura contesta os valores e diz que vai provar isso na Justiça.", ofi, MP_ACP],
    ["dezembro/2026", "A Prefeitura anuncia reajuste de 60% na passagem de ônibus, de R$ 3,75 para R$ 6,00. Grupos convocam protestos em frente à Câmara pedindo o impeachment.", imp, PLOX],
    ["11/12/2026", "Mello Casal protocola na Câmara a denúncia por infração político-administrativa contra a prefeita, pedindo a abertura do processo de cassação.", imp, ACESSA],
    ["14/12/2026", "A imprensa noticia liminar da 2ª Vara da Fazenda Pública, em ação popular, que suspende o aumento previsto para 15/12. A passagem continua em R$ 3,75 até a decisão final.", imp, LIMINAR],
    ["15/12/2026", "Mello Casal, Vitinho, Negro Bússola e André Mariano apresentam o Projeto de Lei 305/2026, com prazo de 10 dias úteis para a Prefeitura repassar aos hospitais o dinheiro da saúde.", ofi, PL305],
  ];
  // Arquivo oficial de despesas de 2026 (função Saúde), dados até 12/12/2026: liquidado menos pago, por credor
  const devendo = [
    ["EBSERH", 4.99], ["Instituto Brasileiro de Gestão da Saúde (IBG)", 4.96], ["Instituto de Saúde HSVP", 4.51], ["GEDAE", 3.92],
    ["DaVita (nefrologia)", 3.17], ["Ascomcer", 2.98], ["Fundação Hospitalar (HRJP)", 2.50], ["Hospital Evandro Ribeiro", 2.40],
  ];
  const deaMaior = [["Santa Casa", 24.9], ["Hospital e Maternidade Therezinha de Jesus", 16.2], ["Ascomcer", 14.6], ["IBG", 10.4], ["Instituto de Saúde HSVP", 10.2]];
  const mx = 5;
  app.innerHTML = `
  <style>
    .im-hero{background:linear-gradient(135deg,#0b2545,#13315c);color:#fff;border-radius:16px;padding:18px 18px 14px;margin:6px 0 14px}.im-hero h1{color:#fff;margin:0 0 6px}.im-hero p{margin:0;opacity:.95}
    .im-cap{display:flex;gap:10px;align-items:center;margin-top:28px}.im-cap span{background:#13315c;color:#fff;border-radius:50%;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;font-size:16px}
    .im-selo{font-size:11px;font-weight:700;border-radius:20px;padding:2px 8px;margin-left:6px;white-space:nowrap}.im-selo.of{background:var(--verde-claro);color:var(--verde)}.im-selo.im{background:#eee;color:#555}
    .im-tl{border-left:3px solid #13315c;margin:10px 0 10px 8px;padding-left:14px}.im-tl div{position:relative;margin:0 0 12px}.im-tl div::before{content:"";position:absolute;left:-21px;top:5px;width:11px;height:11px;border-radius:50%;background:#13315c}
    .im-tl small{font-weight:700;color:#13315c}.im-tl p{margin:2px 0 0}
    .im-passos{counter-reset:p;list-style:none;padding:0}.im-passos li{counter-increment:p;position:relative;padding:8px 10px 8px 46px;margin:8px 0;background:#fff;border-radius:10px;box-shadow:0 1px 2px rgba(11,37,69,.08)}
    .im-passos li::before{content:counter(p);position:absolute;left:10px;top:8px;width:26px;height:26px;border-radius:50%;background:#f5c518;color:#0b2545;font-weight:700;display:flex;align-items:center;justify-content:center}
    .im-dois{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}.im-dois div{background:#fff;border-radius:12px;padding:12px;box-shadow:0 1px 2px rgba(11,37,69,.1)}.im-dois b{display:block;font-size:16px;margin-bottom:4px}
    @media (max-width:560px){.im-dois{grid-template-columns:1fr}}
    .im-votos{display:flex;flex-wrap:wrap;gap:4px;margin:10px 0}.im-votos i{width:26px;height:26px;border-radius:6px;background:#dfe5ec}.im-votos i.m{background:#13315c}.im-votos i.a{background:#f5c518}
    .im-res{background:#fff;border:3px solid #13315c;border-radius:16px;padding:14px;margin:0 0 16px;box-shadow:0 2px 8px rgba(11,37,69,.12)}
    .im-res-topo{background:#13315c;color:#fff;border-radius:10px;padding:12px;margin-bottom:10px}.im-res-topo span{font-size:12px;font-weight:700;color:#f5c518;letter-spacing:.06em}.im-res-topo b{display:block;font-size:24px;margin:2px 0}.im-res-topo small{opacity:.92}
    .im-res-tit{margin:12px 0 8px;font-size:18px}
    .im-cinco{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.im-cinco div{background:#f5c518;color:#0b2545;border-radius:12px;padding:12px 10px;text-align:center}.im-cinco b{display:block;font-size:18px}.im-cinco small{font-size:12px}
  </style>
  <div class="im-hero">
    <h1>Pedido de impeachment da prefeita: o que está em jogo</h1>
    <p>Em 11/12/2026, o vereador Sargento Mello Casal (PL) protocolou na Câmara uma denúncia que pede a cassação do mandato da prefeita Margarida Salomão (PT), por causa dos atrasos nos pagamentos aos hospitais do SUS. Aqui estão os fatos, os números oficiais e as regras do jogo.</p>
  </div>
  <div class="im-res">
    <div class="im-res-topo"><span>RESULTADO · 16/12/2026</span><b>Denúncia rejeitada: 5 votos a 13</b><small>A Câmara não aceitou a denúncia e o pedido foi arquivado. Não haverá comissão processante.</small></div>
    <h2 class="im-res-tit">Os 5 vereadores que votaram a favor de abrir o processo</h2>
    <div class="im-cinco">${[["André Mariano","PL"],["Negro Bússola","PV"],["Natália Paletta","PL, suplente convocada no lugar do autor"],["Roberta Lopes","PL"],["Vitinho","PSB"]].map(([n,p]) => `<div><b>${n}</b><small>${p}</small></div>`).join("")}</div>
    <details class="mais" open><summary>Votaram contra abrir o processo (13)</summary><p>André Luiz Vieira (Republicanos), Dr. Antônio Aguiar (União Brasil), Cida Oliveira (PT), Cido Reis (PCdoB), Fiote (PDT), João do Joaninho (PSB), Julinho Rossignoli (PP), Juraci Scheffer (PT), Protetora Kátia Franco (PSB), Laiz Perrut (PT), Letícia Delgado (PT), Maurício Delgado (Rede) e Pardal (União Brasil).</p></details>
    <details class="mais" open><summary>Ausentes (4) e quem não votou</summary><p>Ausentes: João Wagner Antoniol (MDB), Dr. Marcelo Condé (Avante), Marlon Siqueira (MDB) e Tiago Bonecão (Democrata). Não votaram: o presidente da Câmara, Zé Márcio Garotinho (PDT), e o autor da denúncia, Sargento Mello Casal (PL), que pela lei não pode votar.</p></details>
    <p class="sub">Votação nominal na 10ª Reunião Extraordinária de 16/12/2026, ${lk("https://www.youtube.com/live/vfgehlY7wzg", "transmitida pela JFTV Câmara")}. Lista de votos divulgada após a sessão; a ata oficial ainda não foi publicada e o Radar confere quando sair.</p>
  </div>
  <p class="sub">Conferido em 16/12/2026. Cada informação traz a etiqueta ${ofi} (lei, ata, Prefeitura, Câmara ou Ministério Público) ou ${imp} (fato noticiado, ainda sem documento oficial público). O texto da denúncia não foi publicado pela Câmara; o que ela diz vem das reportagens.</p>

  <div class="faixa-nums">
    <div><b>R$ 43,4 mi</b><span>em pendências com hospitais reconhecidas pela Prefeitura ao Ministério Público (08/10/2026)</span></div>
    <div><b>Maioria dos presentes</b><span>basta para a Câmara aceitar a denúncia e abrir o processo (lei federal)</span></div>
    <div><b>16 de 23</b><span>votos necessários só no julgamento final, para cassar (dois terços)</span></div>
    <div><b>5 a 13</b><span>denúncia rejeitada pela Câmara em 16/12/2026 e arquivada</span></div>
  </div>

  <div class="aviso-forte"><b>Importante:</b> protocolar uma denúncia não afasta a prefeita, não prova irregularidade e não abre o processo sozinho. Quem decide se a denúncia vira processo, e depois se há cassação, são os vereadores, em votações abertas.</div>

  <h2 class="im-cap"><span>1</span>O que diz a denúncia</h2>
  <p>Segundo a reportagem da ${lk(MIDIA, "Mídia Mineira")} ${imp}, o vereador acusa a prefeita das infrações do artigo 4º, incisos VII e VIII, do ${lk(DL201, "Decreto-Lei 201/1967")}: agir contra a lei ou deixar de fazer o que ela manda, e ser negligente na defesa das receitas e interesses do Município.</p>
  <ul>
    <li><b>83 notas fiscais sem pagamento</b> a hospitais e prestadores, somando R$ 52,96 milhões, segundo o vereador ${imp}.</li>
    <li><b>Dívida reconhecida e não quitada:</b> a Prefeitura reconheceu R$ 43,4 milhões em 08/10, pagou uma parte e, em resposta de 10/11, a Secretaria de Saúde informou R$ 17,16 milhões "em processamento". A própria reportagem ressalva que essa resposta, sozinha, não confirma o saldo na data do protocolo ${imp}.</li>
    <li><b>Mais de R$ 10 milhões em emendas federais</b> parados, alguns há mais de um ano, mesmo com o dinheiro na conta da Prefeitura, segundo comunicação do SindSaúde-JF ao Ministério Público em maio de 2026 ${imp} (${lk(ACESSA, "Acessa.com")}).</li>
    <li><b>Efeito no atendimento:</b> hospitais limitados a urgência e emergência e suspensão de novas internações em 20 leitos de UTI adulto e 10 de UTI pediátrica ${imp} (${lk(FOLHAS, "Brasil em Folhas")}).</li>
    <li><b>Provas citadas:</b> o procedimento do Ministério Público nº 02.16.0145.0389644.2026-68, com mais de mil páginas ${imp}.</li>
    <li><b>Pedido:</b> votação nominal e aberta sobre o recebimento da denúncia ${imp}.</li>
  </ul>
  <p class="sub">Atenção: segundo a Mídia Mineira, os R$ 52,96 milhões, os R$ 43,4 milhões e os R$ 17,16 milhões não devem ser somados como dívidas diferentes.</p>

  <h2 class="im-cap"><span>2</span>O que os documentos oficiais mostram</h2>
  <p><b>O Ministério Público confirma a dívida reconhecida.</b> Em 08/10/2026, com a prefeita, os secretários de Saúde e Fazenda e o procurador-geral presentes, a Prefeitura se comprometeu a pagar R$ 43,4 milhões aos hospitais em 13/10: R$ 26,2 milhões (mais de 60% do que devia de períodos anteriores) e R$ 17,2 milhões de emendas estaduais e federais já aptas para pagamento ${ofi} (${lk(MP_MED, "nota do MPMG")}). Em 23/11, o MP foi à Justiça porque os débitos e os atrasos continuaram ${ofi} (${lk(MP_ACP, "nota do MPMG")}).</p>
  <p><b>O arquivo de despesas da Prefeitura</b> ${ofi} (${lk(DESP, "Portal da Transparência, despesas de 2026")}, dados até 12/12/2026) mostra, na função Saúde:</p>
  <div class="faixa-nums">
    <div><b>R$ 46,1 mi</b><span>em serviços de empresas e hospitais já atestados (liquidados) e ainda não pagos</span></div>
    <div><b>R$ 163,1 mi</b><span>em despesas de anos anteriores pagas com o orçamento de 2026 (eram R$ 44,2 mi em 2023)</span></div>
    <div><b>R$ 1,196 bi</b><span>já pagos pela Saúde em 2026, de R$ 1,243 bi liquidados</span></div>
  </div>
  <p>Maiores valores liquidados e ainda não pagos, em milhões de reais:</p>
  ${devendo.map(([n, v]) => `<div class="tp-linha"><div class="tp-tit"><b>${n}</b><span>R$ ${v.toLocaleString("pt-BR", {minimumFractionDigits: 2})} mi</span></div><span class="tp-barra"><i style="width:${100 * v / mx}%"></i></span></div>`).join("")}
  <p>Maiores "despesas de exercícios anteriores" da Saúde em 2026 (serviço de um ano pago com o orçamento do ano seguinte): ${deaMaior.map(([n, v]) => `${n} R$ ${v.toLocaleString("pt-BR", {minimumFractionDigits: 1})} mi`).join("; ")}.</p>
  <div class="info"><b>Como ler:</b> uma parte do valor "liquidado e não pago" é normal, porque toda conta leva alguns dias entre o atesto e o pagamento. O que chama atenção é o tamanho e a duração: as despesas de anos anteriores quase quadruplicaram desde 2023 (mesma conta feita no arquivo oficial de 2023). Mais detalhes em <a href="#/prefeitura/saude">Saúde: siga o dinheiro</a> e <a href="#/prefeitura/caos-saude">O Caos na Saúde</a>.</div>

  <h2 class="im-cap"><span>3</span>O que a Prefeitura diz</h2>
  <p>Sobre a denúncia de impeachment, a Mídia Mineira informou não ter conseguido manifestação da Prefeitura ${imp}. Sobre a dívida com os hospitais, a Prefeitura contestou os valores do Ministério Público, disse que vai demonstrar na Justiça que os números "não correspondem à realidade" e que mantém negociações individuais com os hospitais para quitar o que falta ${imp} (${lk(TRIB_ACP, "Tribuna de Minas, 24/11/2026")}). Se a Prefeitura publicar nota sobre a denúncia, ela entra aqui.</p>

  <h2 class="im-cap"><span>4</span>Linha do tempo</h2>
  <div class="im-tl">${tempo.map(([d, t, s, u]) => `<div><small>${d}</small>${s}<p>${t} ${u.startsWith("#") ? `<a href="${u}">Ver no Radar</a>` : lk(u, "Fonte")}</p></div>`).join("")}</div>

  <h2 class="im-cap"><span>5</span>Como funciona o processo</h2>
  <p>"Impeachment" de prefeito, no nome técnico, é o processo de <b>cassação por infração político-administrativa</b>. Quem julga é a Câmara, não a Justiça. As regras estão na lei federal (${lk(DL201, "Decreto-Lei 201/1967, art. 5º")}) ${ofi}:</p>
  <ol class="im-passos">
    <li><b>Leitura:</b> o presidente da Câmara manda ler a denúncia na primeira sessão depois do protocolo.</li>
    <li><b>Recebimento:</b> o plenário vota se aceita a denúncia. Basta a <b>maioria dos vereadores presentes</b> (maioria simples), não um número fixo. O vereador que denunciou não vota nem participa da comissão; no lugar dele, a lei manda convocar o suplente para votar. <b>Aceitar a denúncia não afasta a prefeita:</b> ela continua no cargo durante todo o processo.</li>
    <li><b>Comissão processante:</b> se aceita, três vereadores sorteados investigam. A prefeita tem 10 dias para a defesa prévia e pode indicar até 10 testemunhas.</li>
    <li><b>Instrução:</b> depoimentos, documentos e alegações finais por escrito.</li>
    <li><b>Julgamento:</b> uma votação nominal para cada acusação. A cassação exige dois terços de todos os vereadores. Só aí, se cassada, ela deixa o cargo de forma definitiva.</li>
    <li><b>Prazo:</b> se o julgamento não acontecer em 90 dias depois que a prefeita for notificada, o processo é arquivado (e pode ser apresentada nova denúncia).</li>
  </ol>
  <h3>E a Lei Orgânica de Juiz de Fora?</h3>
  <div class="im-dois">
    <div><b>Lei federal (Decreto-Lei 201): é a que vale</b>Recebimento da denúncia pela maioria dos vereadores presentes. Comissão de 3 membros sorteados. Cassação por dois terços. ${ofi}</div>
    <div><b>Lei Orgânica de Juiz de Fora (art. 51, § 2º): não prevalece</b>Admissão da acusação por dois terços dos membros da Câmara. Comissão de 5 vereadores sorteados, de partidos diferentes, com prazos de 15 dias. ${ofi} ${lk(LOM, "Ver a lei")}</div>
  </div>
  <p>A Lei Orgânica do Município pede dois terços já na admissão da denúncia, mas essa regra municipal não prevalece. A ${lk(SV46, "Súmula Vinculante 46")} do Supremo diz que as normas de processo e julgamento dos crimes de responsabilidade são da competência privativa da União ${ofi}. Por isso vale o rito do Decreto-Lei 201: <b>maioria simples dos presentes para abrir o processo</b> e <b>dois terços (16 de 23) só para cassar</b>, no julgamento final. A própria denúncia pede a aplicação da lei federal ${imp}.</p>
  <div class="info"><b>Maioria simples não é "12 votos".</b> 12 é a maioria absoluta dos 23 vereadores. Pela lei federal, a denúncia é recebida pelo voto da maioria dos vereadores presentes na sessão. Se, por exemplo, 20 vereadores estiverem presentes, bastam 11 votos.</div>

  <h2 class="im-cap"><span>6</span>A matemática da Câmara</h2>
  <p>A Câmara de Juiz de Fora tem <b>23 vereadores</b> (${lk(CAM23, "Câmara Municipal")}) ${ofi}. Dois terços de 23 são <b>16 votos</b>. Esses 16 votos só são exigidos no julgamento final. Para abrir o processo basta a maioria dos presentes. O autor da denúncia não vota, mas o suplente dele é convocado, então os 23 votos continuam possíveis.</p>
  <div class="im-votos" aria-label="23 vereadores; 16 votos para dois terços">${Array.from({length: 23}, (_, i) => `<i class="${i < 16 ? "m" : ""}"></i>`).join("")}</div>
  <p class="sub">Quadrados escuros: os 16 votos necessários para a cassação (dois terços de 23).</p>
  <p><b>Como os vereadores têm votado com a prefeita</b> ${ofi}: pelas atas oficiais desta legislatura (até a ata de 27/10/2026), 51 projetos da prefeita foram votados no plenário. Apenas <b>6 vereadores</b> votaram contra pelo menos um deles; os outros 17 nunca votaram contra. Ao mesmo tempo, a Câmara derrubou <b>48 dos 69 vetos</b> da prefeita votados no período. Veja nome por nome em <a href="#/prefeita">Com a prefeita ou contra?</a>.</p>
  <div class="info">Votar contra um projeto da prefeita não é o mesmo que votar pela cassação, e votar a favor também não garante voto contra a denúncia. Os números acima mostram só o histórico registrado nas atas.</div>
  <p><b>Calendário:</b> o autor da denúncia foi eleito deputado federal e toma posse na Câmara dos Deputados em 1º/02/2027; a partir daí, o suplente assume a cadeira na Câmara Municipal. O mandato da prefeita vai até 31/12/2028.</p>

  <h2 class="im-cap"><span>7</span>Onde estamos agora</h2>
  <p><b>A Câmara rejeitou a denúncia em 16/12/2026, por 5 votos a 13, com 4 ausentes.</b> Para abrir o processo bastava a maioria dos presentes, e os votos contrários foram mais que o dobro dos favoráveis. Com a rejeição, a denúncia é arquivada e não há comissão processante. A lei permite que uma nova denúncia seja apresentada no futuro. Veja os nomes no quadro do início da página.</p>
  <p>Dos 6 vereadores que já tinham votado contra projetos da prefeita nas atas, 4 votaram para abrir o processo (Roberta Lopes, André Mariano, Vitinho e Negro Bússola), o autor Mello Casal não votou e Maurício Delgado, autor da 2ª CPI da Saúde, votou contra. Nenhum dos 13 vereadores do centro, sem voto contrário registrado nas atas, votou para abrir o processo.</p>
  <p>Em paralelo, seguem a CPI das Emendas da Saúde, com reunião marcada para 21/12/2026 ${ofi}, a ação civil pública do Ministério Público ${ofi} e a 2ª CPI da Saúde, aprovada em 30/11 ${imp}.</p>

  <h2 class="im-cap"><span>8</span>Perguntas que precisam de resposta</h2>
  <ul>
    <li>A ata da reunião de 16/12/2026 vai registrar a votação nominal exatamente como foi divulgada?</li>
    <li>Quanto exatamente a Prefeitura deve hoje a cada hospital, e quando cada nota vence?</li>
    <li>Por que emendas já liberadas para pagamento, segundo o próprio MP, demoraram a chegar aos hospitais?</li>
    <li>Por que as despesas de anos anteriores da Saúde passaram de R$ 44,2 milhões (2023) para R$ 163,1 milhões (2026)?</li>
    <li>A Câmara vai publicar o texto integral da denúncia e a manifestação da prefeita?</li>
  </ul>
  <p class="sub fonte-linha">Como foi feito: os números da Saúde somam, no arquivo oficial de despesas de 2026 da Prefeitura (dados até 12/12/2026), as linhas da função Saúde; "liquidado e não pago" é a diferença entre liquidado e pago por credor pessoa jurídica; despesas de anos anteriores são o elemento 92. Os votos vêm das atas oficiais lidas pelo Radar. O rito vem do Decreto-Lei 201/1967 e da Lei Orgânica de Juiz de Fora (compilação de 2026 no site da Câmara). O conteúdo da denúncia vem da imprensa, porque o documento não foi publicado. O Radar não faz juízo sobre culpa: apresenta os fatos para o cidadão acompanhar.</p>`;
}
