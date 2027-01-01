// ===== Lei que não manda em nada (#/leis), conferido em 25/12/2026 =====
// Textos lidos no site da Câmara (norma.php) e decretos lidos no Diário Oficial (e_atos_vis.php).
// Página feita à mão: rever os números quando saírem novas leis, decretos ou resposta da Prefeitura.
function pgLeis() {
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const lei = (n, t) => lk(`https://www.camarajf.mg.gov.br/sal/norma.php?njt=LEI&njn=${n}&njc=`, t || `Lei ${String(n).replace(/(\d{2})(\d{3})/, "$1.$2")}`);
  const ato = (id, t) => lk(`https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=${id}`, t);
  // [lei, assunto, frase exata, artigo, autor, como virou lei, em português claro]
  const frases = [
    [15432, "Parque Girassol, para pessoas com autismo", "não gera direito subjetivo, não impõe obrigação de fazer", "art. 5º", "Fiote", "Assinada pela prefeita em 25/06/2026", "a Prefeitura faz o parque se quiser. Se não fizer, ninguém pode exigir com base nesta lei."],
    [15141, "Divulgação do atendimento a distância do Samu", "não implicam obrigação ao Poder Executivo", "art. 3º", "Dr. Marcelo Condé", "Assinada pela prefeita em 16/07/2025", "divulgar o serviço é só uma recomendação. A Prefeitura faz se achar conveniente e tiver dinheiro."],
    [15470, "Selo Escola sem Bullying", "caráter educativo, preventivo e simbólico", "art. 2º", "Fiote", "Virou lei em 04/08/2026 sem a assinatura da prefeita, que não respondeu no prazo", "a Prefeitura cria o selo se quiser, e a escola participa se quiser. O selo não traz verba."],
  ];
  const semObrigacao = [15141, 15246, 15316, 15423, 15432, 15455, 15469, 15470, 15471, 15474, 15481, 15482, 15486, 15512, 15520, 15525, 15552];
  const autoriza = [15110, 15157, 15188, 15199, 15204, 15225, 15256, 15260, 15284, 15285, 15292, 15310, 15316, 15354, 15357, 15365, 15374, 15383, 15393, 15410, 15412, 15419, 15420, 15427, 15428, 15432, 15469, 15470, 15481, 15482, 15483, 15485, 15521, 15539];
  // [assunto, [antiga: nº, ano, o que diz], [nova: nº, ano, o que diz], o que muda]
  const pares = [
    ["Curso para cuidador de idoso", [14309, 2021, "Autoriza a Prefeitura a criar um curso de, no mínimo, 120 horas."], [15520, 2026, "Diz que a cidade vai garantir cursos gratuitos de, no mínimo, 20 horas. Mas avisa que isso não cria despesa obrigatória."], "A nova explica melhor quem pode participar, o que será ensinado e o certificado. Só que agora há duas leis com cargas horárias diferentes."],
    ["Veterinário oferecido pela cidade", [12943, 2014, "Cria atendimento para cães e gatos sem dono ou de famílias de baixa renda: consulta, exame, vacina, cirurgia e castração."], [15388, 2026, "Cria o Atende Meu Pet: atendimento gratuito para cães e gatos, de preferência em unidades móveis."], "A nova diz com todas as letras que é de graça e não limita à baixa renda."],
    ["Proteção de crianças na internet", [15355, "março de 2026", "Cria a política Infância Conectada. Quase tudo é \"poderá\": a Prefeitura faz se quiser."], [15471, "agosto de 2026", "Cria outra política de proteção na internet. A Prefeitura \"fica autorizada\" a agir, sem ser obrigada."], "Os objetivos são parecidos. As duas saíram com menos de cinco meses de diferença, e nenhuma tem prazo ou multa."],
    ["Artista de rua", [13350, 2016, "Diz que a arte de rua é livre e lista as condições."], [15518, 2026, "Repete que é livre e diz que não precisa de alvará."], "A nova traz regras úteis: cadastro voluntário, medição do som antes de interromper e multa para o agente público que impedir a apresentação sem motivo legal."],
    ["Título para empresa amiga do idoso", [12310, 2011, "Cria o título \"Empresa Amiga da Terceira Idade\"."], [13736, 2018, "Cria o título \"Empresa Amiga do Idoso\"."], "O jeito de se inscrever e de avaliar as empresas."],
  ];
  const prazos = [
    [15171, "Descarte de pilhas, remédios, óleo e eletrônicos", "90 dias", "03/11/2025", "assinada pela prefeita"],
    [15382, "Segurança na vacinação de cães e gatos", "60 dias", "17/06/2026", "assinada pela prefeita"],
    [15438, "Uso do espaço público e população em situação de rua", "60 dias", "07/09/2026", "a prefeita vetou e a Câmara derrubou o veto"],
  ];
  // Projetos ainda em tramitação sobre assunto que já tem lei: textos lidos em 25/12/2026. Rever quando forem votados.
  const proj = (id, t) => lk(`https://www.camarajf.mg.gov.br/sal/proposicaon.php?num=${id}`, t);
  const verea = (id, n) => `<a href="#/v/${id}">${n}</a>`;
  // [assunto, leis que já existem, projetos, o que acrescenta, situação]
  const tempo = [
    ["Veterinário: seria a terceira lei", `${lei(12943)} (2014) e ${lei(15388)} (abril de 2026)`, `${proj(154708, "PL 456/2025")}, de ${verea(30, "Protetora Kátia Franco")}`, "distribuição de ração, atendimento em casa e uso do Cadastro Único para escolher as famílias.", "Pronto para votação desde 12/03/2026"],
    ["Selo para empresa inclusiva: já há um, e há mais dois na fila", `${lei(15515)} (novembro de 2026), que criou o Selo Empresa Inclusiva`, `${proj(163714, "PL 261/2026")}, de ${verea(40, "Letícia Delgado")}, e ${proj(163829, "PL 266/2026")}, de ${verea(10, "Zé Márcio-Garotinho")}`, "o primeiro avalia se o prédio é acessível. No segundo, quem entrega o selo é a própria Câmara.", "PL 261: passou na 1ª votação em 11/12/2026. Em 14/12, houve pedido de vista (mais tempo para analisar). PL 266: ainda no começo"],
    ["Cão comunitário, aquele que vive na rua e é cuidado pelos moradores", `${lei(15492)} (setembro de 2026), que protege esses animais e prevê multa de R$ 1 mil por maus-tratos`, `${proj(157696, "PL 105/2026")}, de ${verea(4, "Cido Reis")}`, "ações que a Prefeitura \"poderá\" fazer, como cadastro e vacinação, e prazo de 90 dias para detalhar as regras.", "Pronto para votação desde 20/05/2026"],
    ["Descarte de remédio vencido nas farmácias", `${lei(13442)} (2016), que já obriga as farmácias a ter ponto de coleta e prevê multa de R$ 2 mil`, `${proj(159454, "PL 147/2026")}, de ${verea(40, "Letícia Delgado")}`, `a farmácia também receberia embalagens, seringas e agulhas usadas em casa. A ${lei(15171)} (2025) já trata de embalagens e seringas, mas em pontos de coleta da Prefeitura.`, "Em análise. Em 21/05/2026, a comissão pediu que a autora se manifestasse"],
    ["Primeiros socorros nas escolas", `${lei(15358)} (março de 2026), que já obriga as escolas a treinar professores e funcionários`, `${proj(146643, "PL 110/2025")}, de ${verea(43, "Vitinho")}`, "aulas de primeiros socorros também para os alunos.", "Pronto para votação desde 20/05/2025"],
    ["Saúde mental nas escolas", `${lei(15469)} (agosto de 2026), que autoriza ações e cria um selo para as escolas`, `${proj(148816, "PL 209/2025")}, de ${verea(43, "Vitinho")}`, "aconselhamento psicológico para alunos e funcionários.", "Pronto para votação desde 08/07/2025"],
  ];
  const lista = v => v.map(n => lei(n, String(n).replace(/(\d{2})(\d{3})/, "$1.$2"))).join(", ");
  app.innerHTML = `
  <style>
    .le-hero{background:linear-gradient(135deg,#0b2545,#13315c);color:#fff;border-radius:16px;padding:18px;margin:6px 0 14px}.le-hero h1{color:#fff;margin:0 0 6px}.le-hero p{margin:0;opacity:.95}
    .le-cap{display:flex;gap:10px;align-items:center;margin-top:28px}.le-cap span{background:#13315c;color:#fff;border-radius:50%;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;font-size:16px}
    .le-frase{background:#fff;border-left:6px solid #f5c518;border-radius:12px;padding:14px 16px;margin:10px 0;box-shadow:0 1px 3px rgba(11,37,69,.1)}
    .le-frase q{display:block;font-family:"Barlow Condensed",sans-serif;font-weight:700;font-size:25px;line-height:1.15;color:#0b2545;margin:4px 0 8px}.le-frase small{color:var(--apoio);font-size:14px}.le-frase p{margin:0 0 8px}.le-pal dt{font-weight:700;margin-top:8px}.le-pal dd{margin:0}.mais p,.mais dd{font-weight:400}
    .le-par{background:#fff;border-radius:14px;padding:14px;margin:12px 0;box-shadow:0 1px 3px rgba(11,37,69,.1)}.le-par h3{margin:0 0 10px}
    .le-dois{display:grid;grid-template-columns:1fr 1fr;gap:10px}.le-dois div{background:var(--calcada);border-radius:10px;padding:10px 12px;font-size:15px;line-height:1.35}.le-dois div+div{background:#fff6d6}.le-dois b{display:block;font-size:17px}.le-dois p{margin:4px 0 0}
    .le-par>p{margin:10px 0 0;font-size:15px}
    .le-placar{background:#0b2545;color:#fff;border-radius:16px;padding:18px;margin:12px 0;text-align:center}.le-placar b{display:block;font-family:"Barlow Condensed",sans-serif;font-size:52px;line-height:1;color:#f5c518}.le-placar span{display:block;margin-top:6px}.le-placar small{display:block;margin-top:8px;opacity:.9}
    .le-prazo{display:grid;grid-template-columns:1fr auto;gap:4px 12px;background:#fff;border-radius:12px;padding:12px 14px;margin:8px 0;box-shadow:0 1px 3px rgba(11,37,69,.1)}.le-prazo small{color:var(--apoio)}.le-prazo div:last-child{text-align:right}.le-prazo em{font-style:normal;font-weight:700;color:#b42318;display:block}
    .le-bom{background:var(--verde-claro);border-left:6px solid var(--verde);border-radius:12px;padding:14px 16px;margin:12px 0}
    .le-tempo{border-top:4px solid #f5c518}.le-tempo>p{margin:6px 0 0}.le-sit{display:inline-block;background:#13315c;color:#fff;border-radius:8px;padding:5px 10px;font-size:14px!important;margin-top:10px!important}
    @media (max-width:560px){.le-dois{grid-template-columns:1fr}}
  </style>
  <div class="le-hero">
    <h1>Lei que não manda em nada</h1>
    <p>Juiz de Fora aprova muita lei. Mas quantas obrigam alguém a fazer alguma coisa? O Radar foi ler. Aqui a gente avalia a lei, não o vereador.</p>
  </div>
  <p class="sub">Conferido em 26/12/2026, nos textos publicados pela Câmara e no Diário Oficial da Prefeitura.</p>

  <div class="faixa-nums">
    <div><b>451 leis</b><span>nasceram de projetos apresentados em 2025 e 2026</span></div>
    <div><b>Quase metade</b><span>é homenagem, nome de rua, data comemorativa, patrimônio cultural ou título para entidade (cerca de 216)</span></div>
    <div><b>89 pesquisadas</b><span>são as que criam programa, política ou campanha, ou "autorizam" a Prefeitura a fazer algo</span></div>
  </div>
  <p><b>O que achamos nessas 89:</b></p>
  <div class="faixa-nums">
    <div><b>35</b><span>já começam só "autorizando". Autorizar é dizer "pode fazer", não "tem que fazer"</span></div>
    <div><b>17</b><span>avisam, em algum trecho, que não criam gasto ou obrigação</span></div>
    <div><b>Nenhuma</b><span>tem decreto da Prefeitura, que a gente tenha encontrado, explicando como cumprir</span></div>
  </div>
  <div class="info"><b>Atenção:</b> não ter decreto não prova que a lei está parada. Muitas leis não precisam dele. Quem pode dizer o que saiu do papel é a Prefeitura.</div>
  <details class="mais le-pal"><summary>Palavras difíceis, explicadas</summary><dl>
    <dt>Projeto de lei (PL)</dt><dd>É a proposta. Só vira lei depois de votada na Câmara e de passar pela prefeita.</dd>
    <dt>Veto</dt><dd>É o "não" da prefeita. A Câmara pode derrubar o veto, e aí o projeto vira lei mesmo assim.</dd>
    <dt>Decreto</dt><dd>É a ordem que a prefeita assina sozinha. Um dos usos é explicar, na prática, como uma lei será cumprida. Isso se chama regulamentar.</dd>
    <dt>Revogar</dt><dd>É cancelar uma lei antiga.</dd>
  </dl></details>

  <h2 class="le-cap"><span>1</span>É a própria lei que diz</h2>
  <p>As frases grandes foram copiadas do texto oficial. Embaixo, o que elas querem dizer.</p>
  ${frases.map(([n, a, f, art, au, c, claro]) => `<div class="le-frase"><small>${a}</small><q>${f}</q><p><b>Em português claro:</b> ${claro}</p><small>${lei(n)}, ${art}. Autor: ${au}. ${c}.</small></div>`).join("")}
  <details class="mais"><summary>Ver as 17 que avisam não criar gasto ou obrigação</summary><p>${lista(semObrigacao)}.</p><p><b>Nem todas são vazias.</b> A ${lei(15455)}, por exemplo, diz que não cria gasto para a Prefeitura, mas obriga que os ônibus novos sejam acessíveis.</p></details>
  <details class="mais"><summary>Ver as 35 que começam autorizando</summary><p>${lista(autoriza)} e ${lk("https://www.camarajf.mg.gov.br/sal/proposicaon.php?num=151726", "Lei Complementar 284")}.</p></details>
  <h3>Por que fazem lei assim?</h3>
  <p>O vereador tem limite para criar tarefa ou gasto para a Prefeitura. Se passar do limite, a lei pode ser vetada ou derrubada na Justiça. Escrever "fica autorizado" costuma ser um jeito de fugir desse problema.</p>
  <p>Às vezes, autorizar é mesmo necessário. Para perdoar ou reduzir imposto, por exemplo, precisa de lei.</p>
  <p><b>A pergunta que fica:</b> se a lei não obriga ninguém, não bastava o vereador fazer um pedido oficial à Prefeitura e cobrar a resposta?</p>

  <h2 class="le-cap"><span>2</span>Já tinha lei</h2>
  <p>Nestes casos, já havia lei sobre o mesmo assunto. A nova não cita nem cancela a antiga. No site da Câmara, nenhuma das antigas aparece como cancelada.</p>
  ${pares.map(([t, a, b, m]) => `<div class="le-par"><h3>${t}</h3><div class="le-dois"><div><b>${lei(a[0])} (${a[1]})</b><p>${a[2]}</p></div><div><b>${lei(b[0])} (${b[1]})</b><p>${b[2]}</p></div></div><p><b>O que muda:</b> ${m}</p></div>`).join("")}
  <div class="le-par"><h3>Bullying nas escolas: quatro leis</h3>
    <p>${lei(12238)} (2011): manda as escolas municipais e as de educação infantil particulares combater o bullying, anotar os casos e enviar relatórios à Secretaria de Educação.</p>
    <p>${lei(13936)} (2019): cria o mês Março Laranja.</p>
    <p>${lei(14048)} (2020): cria uma semana em outubro.</p>
    <p>${lei(15470)} (2026): autoriza um selo voluntário para as escolas.</p>
    <p><b>A pergunta:</b> a lei de 2011 é a que mais exige. Ela está sendo cumprida?</p></div>

  <h2 class="le-cap" id="ainda-da-tempo"><span>3</span>Ainda dá tempo</h2>
  <p>Estes projetos <b>ainda não viraram lei</b>. Todos tratam de assunto que já tem lei em Juiz de Fora. Em vez de criar mais uma, a Câmara pode melhorar a que já existe.</p>
  ${tempo.map(([t, j, p, m, s]) => `<div class="le-par le-tempo"><h3>${t}</h3><p><b>Já existe:</b> ${j}.</p><p><b>Projeto na Câmara:</b> ${p}.</p><p><b>O que ele traz de novo:</b> ${m}</p><p class="le-sit">${s}.</p></div>`).join("")}
  <div class="info"><b>Para ser justo:</b> quase todos esses projetos são mais antigos que a lei parecida, então o autor não tinha como citá-la. As exceções são o das farmácias (a lei é de 2016) e o do veterinário (a primeira lei é de 2014). Mas agora as leis existem, e dá para ajustar.</div>
  <div class="le-bom"><b>Um bom exemplo:</b> o ${proj(167521, "PL 308/2026")}, do Dr. Marcelo Condé, trata do uso consciente da mídia e da inteligência artificial nas escolas. Ele avisa logo no começo que completa a ${lei(15190)}, que já existe.</div>
  <p><b>Como cobrar:</b> toque no nome do vereador, veja os contatos e pergunte: por que não melhorar a lei que já existe?</p>

  <h2 class="le-cap"><span>4</span>A lei mandou. E aí?</h2>
  <p>Aqui é o contrário: leis que dão uma ordem clara à Prefeitura.</p>
  <h3>Mudou o orçamento? Tem que explicar</h3>
  <p>Durante o ano, a prefeita pode reforçar o dinheiro de uma área por decreto. O nome disso é crédito suplementar. Muitas vezes, o dinheiro sai de outra área.</p>
  <p><b>O que a lei pede:</b> desde 23/10/2026, junto com o decreto, o Diário Oficial tem que explicar o motivo, o que acontece com a área que perdeu dinheiro e quanto do limite do ano já foi usado.</p>
  <div class="le-placar"><b>0 de 72</b><span>decretos trazem a explicação que a ${lei(15507).replace("<a ", '<a style="color:#fff" ')} manda publicar</span><small>Publicados de 24/10 a 24/12/2026. Somam R$ 288,8 milhões.</small></div>
  <p><b>Como conferimos:</b> lemos os 72 decretos inteiros. Outro, o 18.093, foi publicado e cancelado no mesmo dia, e ficou fora da conta. Para ver se a explicação saiu em separado, lemos também tudo o que foi publicado em seis edições do Diário (24 e 29/10, 11/11, 2, 17 e 24/12), 311 publicações. Não encontramos. Os três maiores: ${ato(147433, "decreto 18.054, R$ 36,5 milhões")}, ${ato(147820, "decreto 18.074, R$ 24,9 milhões")} e ${ato(147431, "decreto 18.053, R$ 20,3 milhões")}.</p>
  <p><b>O que a Prefeitura diz:</b> a prefeita vetou o projeto. Nas ${ato(146391, "razões do veto")}, ela afirma que a regra é inconstitucional, porque o orçamento é tarefa da Prefeitura, e que cumprir exigiria mudanças caras nos sistemas. A Câmara derrubou o veto e a lei passou a valer. Até 25/12/2026, a página da lei não mostrava ação na Justiça contra ela.</p>
  <div class="info">Mudar o orçamento por decreto é permitido e comum. O ponto aqui é só a explicação. Outros 7 decretos do período, de crédito extraordinário (usado em urgências), ficaram fora da conta, porque a lei não fala deles. Veja também <a href="#/prefeitura/creditos">o dinheiro que muda de lugar</a>.</div>
  <h3>Três prazos que venceram</h3>
  <p>Das 89 leis, só três mandam a Prefeitura publicar as regras de como cumprir dentro de um prazo. Os três prazos já passaram. Não encontramos essas regras no Diário Oficial até 31/12/2026.</p>
  <p><b>O outro lado:</b> o Supremo Tribunal Federal já decidiu, em leis de outros lugares, que os parlamentares não podem dar prazo para o governo regulamentar uma lei (<a href="https://juris.damasio.com.br/jurisprudencia/julgado/1037/lei-estadual-poder-executivo-e-prazo-para-regulamentacao" target="_blank" rel="noopener">ADI 4728, de 2021</a>). Não encontramos decisão sobre estas três leis.</p>
  <p>Olhando também as leis de fora deste grupo de 89, achamos dez prazos vencidos: <a href="#/prazos">veja todos em Prazo vencido</a>.</p>
  ${prazos.map(([n, a, p, v, c]) => `<div class="le-prazo"><div><b>${a}</b><br><small>${lei(n)}, ${c}</small></div><div><small>prazo de ${p}</small><em>venceu em ${v}</em></div></div>`).join("")}

  <h2 class="le-cap"><span>5</span>O jeito certo</h2>
  <div class="le-bom"><b>${lei(15130)}, contra o furto de cabos e fios (2025).</b> Diz o que os compradores de sucata têm que fazer, prevê multa de R$ 5 mil, que sobe para R$ 10 mil se repetir, e <b>cancela quatro leis antigas</b> sobre o assunto. Autores: Letícia Delgado, Julinho Rossignoli e Marlon Siqueira. Falta uma parte: a lei manda a Prefeitura detalhar as regras, sem dar prazo, e não encontramos esse decreto.</div>
  <p>Em Belo Horizonte, a Câmara criou uma comissão para fazer uma faxina nas leis. O trabalho virou a Lei 11.520/2023, que cancelou centenas de leis que já não tinham efeito (${lk("https://cmbh.mg.gov.br/print/comunica%C3%A7%C3%A3o/not%C3%ADcias/2023/06/nova-norma-revoga-quase-900-leis-que-n%C3%A3o-mais-produzem-efeitos", "Câmara de BH")}). Juiz de Fora pode fazer o mesmo.</p>

  <h2 class="le-cap"><span>6</span>Três perguntas para toda lei nova</h2>
  <ul>
    <li>Já existe lei sobre isso? Se existe, por que não melhorar a antiga?</li>
    <li>Ela muda alguma coisa de verdade: cria dever, prazo, multa ou dinheiro?</li>
    <li>Quem vai cumprir, e quem vai conferir?</li>
  </ul>
  <details class="mais"><summary>Como o Radar fez esta conta</summary>
    <p><b>As 451 leis:</b> são os projetos de lei de 2025 e 2026 que aparecem no site da Câmara como "Transformado em Norma Jurídica".</p>
    <p><b>A divisão por tipo:</b> foi feita por computador, pelo resumo oficial de cada lei. Pode variar um pouco.</p>
    <p><b>As 89 leis:</b> o texto completo de cada uma foi baixado do site da Câmara e pesquisado por palavras. As leis citadas nesta página foram lidas. Das 89, 41 foram assinadas pela prefeita, 28 viraram lei porque ela não respondeu no prazo (sanção tácita) e 20 porque a Câmara derrubou o veto.</p>
    <p><b>Os decretos:</b> procuramos em todos os numerados de 17.000 a 18.149, pelo título e pelo começo do texto.</p>
    <p><b>Os projetos de "Ainda dá tempo":</b> texto e andamento lidos no site da Câmara em 25/12/2026. "Pronto para votação" é o que a Câmara chama de "concluso para a Ordem do Dia".</p>
  </details>
  <p class="sub fonte-linha">"Não encontramos" quer dizer só isso. Se você souber de algo que faltou, <a href="mailto:radarjflandia@gmail.com?subject=Lei%20que%20n%C3%A3o%20manda%20em%20nada">avise aqui</a> que a gente corrige.</p>`;
}
