// ===== Retrospectiva 2026 (#/retrospectiva): vídeo e fonte de cada número. Números fixos, conferidos em 25/12/2026 =====
function pgRetrospectiva() {
  const lk = (u, t) => u[0] === "#" ? `<a href="${u}">${t}</a>` : `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const ofi = `<span class="rt-selo of">documento oficial</span>`, imp = `<span class="rt-selo">imprensa</span>`;
  const DESP = "https://www.pjf.mg.gov.br/transparencia/dados_abertos/arquivos/despesas_26.json";
  const it = (n, t, f) => `<li><b>${n}</b><p>${t}</p><small>${f}</small></li>`;
  const pref = [
    ["R$ 3,75 para R$ 6,00", "Passagem de ônibus, 60% a mais, em vigor desde 21/12/2026. A Prefeitura diz que o reajuste corresponde à inflação (IPCA) desde 2019.", `${imp} ${lk("https://tribunademinas.com.br/noticias/cidade/21-12-2026/tarifa-de-onibus-ja-e-de-r-6-em-juiz-de-fora.html", "Tribuna de Minas")} · ${lk("#/prefeitura/passagem6", "a conta completa no Radar")}`],
    ["R$ 104,5 milhões", "Subsídio pago às empresas de ônibus em 2026, com pagamentos registrados até 18/12.", `${ofi} ${lk(DESP, "arquivo de despesas da Prefeitura")} (processo 08575) · ${lk("#/prefeitura/subsidio", "ver no Radar")}`],
    ["R$ 43,4 milhões", "Pendências com hospitais do SUS que, segundo o Ministério Público, a Prefeitura reconheceu em outubro. Em 23/11 o MP entrou com ação na Justiça. A Prefeitura contesta os valores da ação.", `${ofi} ${lk("https://www.mpmg.mp.br/portal/menu/comunicacao/noticias/mpmg-ajuiza-acao-para-garantir-repasses-a-hospitais-do-sus-em-juiz-de-fora.shtml", "Ministério Público de Minas Gerais")} · ${lk("#/prefeitura/caos-saude", "ver no Radar")}`],
    ["R$ 1,93 milhão", "Pagos em 2026 pelo carro do Boniteza (parte por serviços de 2025). O contrato foi rescindido em agosto.", `${ofi} ${lk(DESP, "arquivo de despesas da Prefeitura")} · ${lk("#/prefeitura/polemicos", "ver no Radar")}`],
    ["R$ 13,98 milhões", "Reservados em fevereiro para tablets e telas das escolas. Nenhum pagamento até 18/12. O Ministério Público abriu inquérito em abril. Inquérito é investigação, não é condenação.", `${ofi} ${lk(DESP, "arquivo de despesas da Prefeitura")} · ${lk("#/prefeitura/tablets", "ver no Radar")}`],
    ["320 decretos, R$ 1,01 bilhão", "Decretos que remanejaram ou acrescentaram dinheiro no orçamento de 2026, até 24/12. A lei do orçamento permite créditos por decreto, dentro de limites. <b style=\"font-size:inherit\">Correção em 26/12:</b> o vídeo traz a conta anterior (324 decretos, R$ 1,03 bilhão), que incluía um decreto cancelado e erratas repetidas.", `${ofi} ${lk("#/prefeitura/creditos/2026", "lista dos decretos, com link de cada um")}`],
    ["Mais de 60 mortes", "Vítimas da chuva de fevereiro de 2026 na cidade. As fontes falam em 65 ou 66, por isso o vídeo diz “mais de 60”.", `${ofi} ${lk("https://www.camarajf.mg.gov.br/sal/mostrapfj.php?n=301324", "justificativa de proposta na Câmara")} · ${imp} ${lk("https://www.bemparana.com.br/noticias/brasil/numero-de-mortos-com-as-chuvas-em-minas-gerais-sobe-para-72/", "Bem Paraná")}`],
    ["R$ 161,7 milhões", "Contrato da macrodrenagem do Santa Luzia, assinado em abril e rescindido em 22/12, com a obra física não iniciada. O Radar não diz que a obra teria evitado as mortes: o contrato é posterior à tragédia.", `${ofi} ${lk("https://pncp.gov.br/app/contratos/18338178000102/2026/99", "Portal Nacional de Contratações Públicas")} · ${lk("https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=149298", "Diário Oficial")} · ${lk("#/prefeitura/pac", "ver no Radar")}`],
  ];
  const cam = [
    ["29 de 40 vetos", "Vetos da prefeita derrubados pela Câmara, nas atas de 2026 publicadas até agora.", `${ofi} ${lk("#/prefeita", "votação por votação")}`],
    ["10 de 10 projetos", "Projetos da prefeita com votação registrada nas atas de 2026 (até a reunião de 27/10). Todos foram aprovados.", `${ofi} ${lk("#/prefeita", "votação por votação")}`],
    ["670 x 240", "Homenagens e propostas de lei apresentadas em 2026. A separação é do Radar: “homenagens” inclui moções, títulos, votos de pesar e nomes de ruas.", `${ofi} ${lk("https://www.camarajf.mg.gov.br/sal/buscapropos.php", "sistema da Câmara")} · ${lk("#/camara", "ver no Radar")}`],
    ["13 a 5", "Votos contra e a favor de abrir o processo de impeachment da prefeita, em 16/12, com 4 ausentes. A ata oficial ainda não saiu.", `${imp} ${lk("https://tribunademinas.com.br/noticias/cidade/16-12-2026/impeachment-de-margarida.html", "Tribuna de Minas")} · ${lk("#/impeachment", "quem votou como")}`],
    ["27 de outubro", "Reunião da ata mais recente no site da Câmara, conferido em 25/12: 59 dias antes.", `${ofi} ${lk("https://www.camarajf.mg.gov.br/sal/buscaratas.php", "busca de atas da Câmara")} · ${lk("#/atas", "ver no Radar")}`],
  ];
  const URL_ = "https://jflandia.com.br/retrospectiva/";
  const zap = "https://wa.me/?text=" + encodeURIComponent("Retrospectiva 2026 de Juiz de Fora, só com os números. Prefeitura e Câmara em 1min51: " + URL_);
  app.innerHTML = `
  <style>
    .rt-topo{background:linear-gradient(135deg,#0b2545,#13315c);color:#fff;border-radius:16px;padding:18px;margin:6px 0 14px}.rt-topo h1{color:#fff;margin:0 0 6px}.rt-topo p{margin:0}
    .rt-video{display:block;width:100%;max-width:400px;aspect-ratio:9/16;margin:0 auto;border-radius:16px;background:#0b2545}
    .rt-bt{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0 6px}.rt-bt a{background:#13315c;color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:12px 18px}.rt-bt a.z{background:#1a7f4b}
    .rt-l{list-style:none;padding:0;margin:10px 0;display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}.rt-l li{background:#fff;border-radius:12px;padding:14px;box-shadow:0 1px 2px rgba(11,37,69,.1)}.rt-l b{font-size:21px;color:#13315c}.rt-l p{margin:4px 0 8px}.rt-l small{line-height:1.7}
    .rt-selo{font-size:11px;font-weight:700;border-radius:20px;padding:2px 8px;background:#eee;color:#555;white-space:nowrap}.rt-selo.of{background:var(--verde-claro);color:var(--verde)}
  </style>
  <div class="rt-topo"><h1>Retrospectiva 2026: Prefeitura e Câmara em números</h1><p>Vídeo de 1min51. Abaixo dele está a fonte de cada número, para você conferir.</p></div>
  <video class="rt-video" controls playsinline preload="none" poster="videos/retrospectiva-2026.jpg" src="videos/retrospectiva-2026.mp4">Seu navegador não abre o vídeo. <a href="videos/retrospectiva-2026.mp4">Baixe aqui</a>.</video>
  <div class="rt-bt"><a class="z" href="${zap}" target="_blank" rel="noopener">Compartilhar no WhatsApp</a><a href="videos/retrospectiva-2026.mp4" download="retrospectiva-2026-jflandia.mp4">Baixar o vídeo (15 MB)</a></div>
  <p class="sub" style="text-align:center">Voz e ilustrações feitas com inteligência artificial. Os desenhos são sátira; os números são reais.</p>
  <h2>Prefeitura</h2><ul class="rt-l">${pref.map(x => it(...x)).join("")}</ul>
  <h2>Câmara</h2><ul class="rt-l">${cam.map(x => it(...x)).join("")}</ul>
  <h2>Como ler</h2>
  <p>Os números foram conferidos em 25/12/2026 e valem até as datas indicadas. O dos decretos foi corrigido depois do vídeo. Se a Câmara publicar atas novas ou a Prefeitura fizer novos pagamentos, eles podem mudar. As páginas do Radar ligadas aqui são atualizadas; o vídeo não.</p>
  <p>O vídeo traz a leitura crítica do Radar sobre dados públicos. Ele não acusa ninguém de crime. Achou um erro? <a href="mailto:radarjflandia@gmail.com?subject=Retrospectiva%202026">Avise aqui</a> que a gente corrige.</p>`;
}
