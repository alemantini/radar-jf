// ===== Lei que não manda em nada (#/leis), conferido em 25/12/2026 =====
// Textos lidos no site da Câmara (norma.php) e decretos lidos no Diário Oficial (e_atos_vis.php).
// Página feita à mão: rever os números quando saírem novas leis, decretos ou resposta da Prefeitura.
function pgLeis() {
  const lk = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const lei = (n, t) => lk(`https://www.camarajf.mg.gov.br/sal/norma.php?njt=LEI&njn=${n}&njc=`, t || `Lei ${String(n).replace(/(\d{2})(\d{3})/, "$1.$2")}`);
  const ato = (id, t) => lk(`https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=${id}`, t);
  // [lei, assunto, frase exata, artigo, autor, como virou lei]
  const frases = [
    [15432, "Parque Girassol, para pessoas com autismo", "não gera direito subjetivo, não impõe obrigação de fazer", "art. 5º", "Fiote", "sancionada em 25/06/2026"],
    [15141, "Divulgação da telemedicina do Samu", "não implicam obrigação ao Poder Executivo", "art. 3º", "Dr. Marcelo Condé", "sancionada em 16/07/2025"],
    [15470, "Selo Escola sem Bullying", "caráter educativo, preventivo e simbólico", "art. 2º", "Fiote", "sanção tácita, 04/08/2026"],
  ];
  const semObrigacao = [15141, 15246, 15316, 15423, 15432, 15455, 15469, 15470, 15471, 15474, 15481, 15482, 15486, 15512, 15520, 15525, 15552];
  const autoriza = [15110, 15157, 15188, 15199, 15204, 15225, 15256, 15260, 15284, 15285, 15292, 15310, 15316, 15354, 15357, 15365, 15374, 15383, 15393, 15410, 15412, 15419, 15420, 15427, 15428, 15432, 15469, 15470, 15481, 15482, 15483, 15485, 15521, 15539];
  // [assunto, [antiga: nº, ano, o que diz], [nova: nº, ano, o que diz], o que muda]
  const pares = [
    ["Curso para cuidador de idoso", [14309, 2021, "Autoriza um programa de capacitação de, no mínimo, 120 horas."], [15520, 2026, "Cria uma política de formação com cursos gratuitos de, no mínimo, 20 horas."], "A nova é mais detalhada (público, conteúdo e certificado). Mas ficaram duas cargas horárias diferentes."],
    ["Veterinário gratuito", [12943, 2014, "Cria atendimento para cães e gatos de famílias de baixa renda ou sem dono: consulta, exame, vacina, cirurgia e castração."], [15388, 2026, "Cria o Atende Meu Pet, com atendimento gratuito à população, de preferência em unidades móveis."], "A nova amplia o público e muda o formato."],
    ["Crianças na internet", [15355, "mar/2026", "Cria a política Infância Conectada. Quase tudo é \"poderá\"."], [15471, "ago/2026", "Cria a política de proteção no ambiente digital. O Executivo \"fica autorizado\" a agir."], "Menos de cinco meses de diferença. Nenhuma das duas tem prazo ou multa."],
    ["Artista de rua", [13350, 2016, "Diz que a arte de rua é livre e lista as condições."], [15518, 2026, "Diz de novo que é livre e que dispensa alvará."], "A nova acrescenta regras: cadastro voluntário, medição de som e multa para agente público que impedir a apresentação."],
    ["Título para empresa amiga do idoso", [12310, 2011, "Título \"Empresa Amiga da Terceira Idade\"."], [13736, 2018, "Título \"Empresa Amiga do Idoso\"."], "Muda o jeito de se inscrever e de avaliar as empresas."],
  ];
  const prazos = [
    [15171, "Descarte de pilhas, remédios, óleo e eletrônicos", "90 dias", "03/11/2025", "sancionada pela prefeita"],
    [15382, "Segurança na vacinação de cães e gatos", "60 dias", "17/06/2026", "sancionada pela prefeita"],
    [15438, "Uso do espaço público e população em situação de rua", "60 dias", "07/09/2026", "veto derrubado pela Câmara"],
  ];
  // Projetos ainda em tramitação sobre assunto que já tem lei: textos lidos em 25/12/2026. Rever quando forem votados.
  const proj = (id, t) => lk(`https://www.camarajf.mg.gov.br/sal/proposicaon.php?num=${id}`, t);
  const verea = (id, n) => `<a href="#/v/${id}">${n}</a>`;
  // [assunto, leis que já existem, projetos, o que acrescenta, situação]
  const tempo = [
    ["Veterinário gratuito, pela terceira vez", `${lei(12943)} (2014) e ${lei(15388)} (abril de 2026)`, `${proj(154708, "PL 456/2025")}, de ${verea(30, "Protetora Kátia Franco")}`, "distribuição de ração, atendimento em casa e uso do Cadastro Único.", "Pronto para votação desde 12/03/2026"],
    ["Selo para empresa inclusiva: já há um, e tramitam mais dois", `${lei(15515)} (novembro de 2026)`, `${proj(163714, "PL 261/2026")}, de ${verea(40, "Letícia Delgado")}, e ${proj(163829, "PL 266/2026")}, de ${verea(10, "Zé Márcio-Garotinho")}`, "o primeiro olha a acessibilidade do prédio; o segundo seria entregue pela própria Câmara.", "PL 261 aprovado em 1ª votação em 11/12/2026, com pedido de vista em 14/12. PL 266 no início"],
    ["Cão comunitário", `${lei(15492)} (setembro de 2026)`, `${proj(157696, "PL 105/2026")}, de ${verea(4, "Cido Reis")}`, "ações que o Município \"poderá\" fazer, como cadastro e vacinação, e prazo de 90 dias para regulamentar.", "Pronto para votação desde 20/05/2026"],
    ["Coleta de remédio vencido nas farmácias", `${lei(13442)} (2016), que já obriga a coleta e prevê multa de R$ 2 mil`, `${proj(159454, "PL 147/2026")}, de ${verea(40, "Letícia Delgado")}`, "embalagens, seringas e agulhas usadas em casa.", "Em análise. A autora foi chamada a se manifestar em 21/05/2026"],
    ["Primeiros socorros nas escolas", `${lei(15358)} (março de 2026), que já obriga a treinar professores e funcionários`, `${proj(146643, "PL 110/2025")}, de ${verea(43, "Vitinho")}`, "aulas de primeiros socorros também para os alunos.", "Pronto para votação desde 20/05/2025"],
    ["Saúde mental nas escolas", `${lei(15469)} (agosto de 2026)`, `${proj(148816, "PL 209/2025")}, de ${verea(43, "Vitinho")}`, "aconselhamento psicológico para alunos e funcionários.", "Pronto para votação desde 08/07/2025"],
  ];
  const lista = v => v.map(n => lei(n, String(n).replace(/(\d{2})(\d{3})/, "$1.$2"))).join(", ");
  app.innerHTML = `
  <style>
    .le-hero{background:linear-gradient(135deg,#0b2545,#13315c);color:#fff;border-radius:16px;padding:18px;margin:6px 0 14px}.le-hero h1{color:#fff;margin:0 0 6px}.le-hero p{margin:0;opacity:.95}
    .le-cap{display:flex;gap:10px;align-items:center;margin-top:28px}.le-cap span{background:#13315c;color:#fff;border-radius:50%;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;font-size:16px}
    .le-frase{background:#fff;border-left:6px solid #f5c518;border-radius:12px;padding:14px 16px;margin:10px 0;box-shadow:0 1px 3px rgba(11,37,69,.1)}
    .le-frase q{display:block;font-family:"Barlow Condensed",sans-serif;font-weight:700;font-size:25px;line-height:1.15;color:#0b2545;margin:4px 0 8px}.le-frase small{color:var(--apoio);font-size:14px}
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
    <p>Juiz de Fora aprova muita lei. Mas quantas obrigam alguém a fazer alguma coisa? O Radar foi ler o texto. Aqui a análise é da lei, não do vereador.</p>
  </div>
  <p class="sub">Conferido em 25/12/2026, nos textos publicados pela Câmara e no Diário Oficial da Prefeitura.</p>

  <div class="faixa-nums">
    <div><b>451 leis</b><span>nasceram de projetos apresentados em 2025 e 2026</span></div>
    <div><b>Quase metade</b><span>é homenagem, nome de rua, data, patrimônio cultural ou título de utilidade pública (cerca de 216)</span></div>
    <div><b>89 analisadas</b><span>as que criam programa, política ou campanha, ou "autorizam" algo</span></div>
  </div>
  <div class="faixa-nums">
    <div><b>35 de 89</b><span>começam só "autorizando" alguma coisa, em vez de mandar fazer</span></div>
    <div><b>17 de 89</b><span>avisam no próprio texto que não criam despesa ou obrigação</span></div>
    <div><b>Nenhum decreto</b><span>encontrado regulamentando qualquer uma das 89</span></div>
  </div>
  <div class="info"><b>Atenção:</b> não ter decreto não prova que a lei está parada. Muitas leis não precisam de decreto, e um programa pode funcionar sem ele. Quem pode dizer o que saiu do papel é a Prefeitura.</div>

  <h2 class="le-cap"><span>1</span>É a própria lei que diz</h2>
  <p>Trechos copiados do texto oficial:</p>
  ${frases.map(([n, a, f, art, au, c]) => `<div class="le-frase"><small>${a}</small><q>${f}</q><small>${lei(n)}, ${art}. Autor: ${au}. ${c[0].toUpperCase() + c.slice(1)}.</small></div>`).join("")}
  <details class="mais"><summary>Ver as 17 que dizem não criar despesa ou obrigação</summary><p>${lista(semObrigacao)}.</p></details>
  <details class="mais"><summary>Ver as 35 que começam autorizando</summary><p>${lista(autoriza)} e ${lk("https://www.camarajf.mg.gov.br/sal/proposicaon.php?num=151726", "Lei Complementar 284")}.</p></details>
  <h3>Por que fazem lei assim?</h3>
  <p>O vereador tem limite para criar tarefa ou gasto para a Prefeitura. Quando passa desse limite, a lei pode ser vetada ou derrubada na Justiça. Escrever "fica autorizado" costuma ser um jeito de evitar isso. E há casos em que autorizar é necessário: perdoar ou reduzir imposto, por exemplo, só pode ser feito com lei.</p>
  <p><b>A pergunta que fica:</b> se o texto não obriga ninguém, uma indicação ou uma cobrança direta não resolveria com menos trabalho?</p>

  <h2 class="le-cap"><span>2</span>Já tinha lei</h2>
  <p>Nestes casos já existia lei sobre o mesmo assunto. A nova não cita nem revoga a antiga, e as duas continuam no site da Câmara sem aviso de revogação.</p>
  ${pares.map(([t, a, b, m]) => `<div class="le-par"><h3>${t}</h3><div class="le-dois"><div><b>${lei(a[0])} (${a[1]})</b><p>${a[2]}</p></div><div><b>${lei(b[0])} (${b[1]})</b><p>${b[2]}</p></div></div><p><b>O que muda:</b> ${m}</p></div>`).join("")}
  <div class="le-par"><h3>Bullying nas escolas: quatro leis</h3>
    <p>${lei(12238)} (2011): manda as escolas ter política contra o bullying, registrar os casos e enviar relatórios à Secretaria de Educação.</p>
    <p>${lei(13936)} (2019): cria o mês Março Laranja.</p>
    <p>${lei(14048)} (2020): cria uma semana em outubro.</p>
    <p>${lei(15470)} (2026): autoriza um selo voluntário para as escolas.</p>
    <p><b>A pergunta:</b> a lei de 2011, que é a mais forte, está sendo cumprida?</p></div>

  <h2 class="le-cap" id="ainda-da-tempo"><span>3</span>Ainda dá tempo</h2>
  <p>Estes projetos <b>ainda não viraram lei</b> e tratam de assunto que já tem lei em Juiz de Fora. A Câmara ainda pode juntar, melhorar ou mudar a lei que existe, em vez de criar mais uma.</p>
  ${tempo.map(([t, j, p, m, s]) => `<div class="le-par le-tempo"><h3>${t}</h3><p><b>Já existe:</b> ${j}.</p><p><b>Está tramitando:</b> ${p}.</p><p><b>O que o projeto acrescenta:</b> ${m}</p><p class="le-sit">${s}.</p></div>`).join("")}
  <div class="info"><b>Para ser justo:</b> com exceção do projeto das farmácias e do veterinário, estes foram apresentados antes de a lei parecida ser aprovada. O autor não tinha como citá-la. Mas agora ela existe, e dá para ajustar.</div>
  <div class="le-bom"><b>Um bom exemplo:</b> o ${proj(167521, "PL 308/2026")}, do Dr. Marcelo Condé, sobre uso consciente da mídia e da inteligência artificial nas escolas, diz no art. 1º que complementa a ${lei(15190)} e vale junto com ela.</div>
  <p><b>Como cobrar:</b> toque no nome do vereador, veja os contatos e pergunte: por que não mudar a lei que já existe?</p>

  <h2 class="le-cap"><span>4</span>A lei mandou. E aí?</h2>
  <p>Aqui é o contrário: leis que mandam, com prazo ou dever claro para a Prefeitura.</p>
  <div class="le-placar"><b>0 de 73</b><span>decretos de crédito suplementar trazem a justificativa que a ${lei(15507).replace("<a ", '<a style="color:#fff" ')} manda publicar</span><small>Publicados de 24/10 a 24/12/2026. Somam R$ 302,9 milhões.</small></div>
  <p><b>O que a lei pede:</b> quando a prefeita abre crédito suplementar (coloca mais dinheiro em uma área do orçamento), o Diário Oficial deve trazer, no mesmo dia, os motivos, as consequências dos cortes em outras áreas e quanto do limite já foi usado. Vale desde 23/10/2026.</p>
  <p><b>O que encontramos:</b> lemos os 73 decretos por inteiro e nenhum traz essa explicação. Também abrimos todos os atos de seis edições do Diário (24 e 29/10, 11/11, 2, 17 e 24/12), 311 no total, e a explicação não saiu em separado. Os maiores: ${ato(147433, "decreto 18.054, R$ 36,5 milhões")}, ${ato(147820, "decreto 18.074, R$ 24,9 milhões")} e ${ato(147431, "decreto 18.053, R$ 20,3 milhões")}.</p>
  <p><b>O que a Prefeitura diz:</b> a prefeita vetou o projeto. Nas ${ato(146391, "razões do veto")}, afirma que ele é inconstitucional, por invadir a gestão do Executivo, e que exigiria mudanças caras nos sistemas. A Câmara derrubou o veto. Até 25/12/2026, a página da lei não mostrava ação na Justiça contra ela.</p>
  <div class="info">Mudar o orçamento por decreto é permitido e comum. O ponto aqui é só a explicação que a lei passou a exigir. Os 7 créditos extraordinários do período ficaram fora da conta, porque a lei não fala deles. Veja também <a href="#/prefeitura/creditos">o dinheiro que muda de lugar</a>.</div>
  <h3>Três prazos que venceram</h3>
  <p>Das 89 leis, só três dão prazo obrigatório para a Prefeitura regulamentar. Não encontramos decreto de nenhuma até 24/12/2026.</p>
  ${prazos.map(([n, a, p, v, c]) => `<div class="le-prazo"><div><b>${a}</b><br><small>${lei(n)}, ${c}</small></div><div><small>prazo de ${p}</small><em>venceu em ${v}</em></div></div>`).join("")}

  <h2 class="le-cap"><span>5</span>O jeito certo</h2>
  <div class="le-bom"><b>${lei(15130)}, contra o furto de cabos e fios (2025).</b> Diz quem tem que cumprir, prevê multa de R$ 5 mil a R$ 10 mil e <b>revoga quatro leis antigas</b> sobre o assunto. Autores: Letícia Delgado, Julinho Rossignoli e Marlon Siqueira.</div>
  <p>Em Belo Horizonte, a Câmara criou uma comissão para limpar a legislação. O trabalho virou a Lei 11.520/2023, que revogou centenas de leis que já não tinham efeito (${lk("https://cmbh.mg.gov.br/print/comunica%C3%A7%C3%A3o/not%C3%ADcias/2023/06/nova-norma-revoga-quase-900-leis-que-n%C3%A3o-mais-produzem-efeitos", "Câmara de BH")}). Juiz de Fora pode fazer o mesmo.</p>

  <h2 class="le-cap"><span>6</span>Três perguntas para toda lei nova</h2>
  <ul>
    <li>Já existe lei sobre isso? Se existe, por que não mudar a antiga?</li>
    <li>Ela muda alguma coisa: dever, prazo, multa ou dinheiro?</li>
    <li>Quem vai cumprir, e quem vai conferir?</li>
  </ul>
  <p class="sub fonte-linha">Projetos em "Ainda dá tempo": texto completo e andamento lidos no site da Câmara em 25/12/2026. "Pronto para votação" é o que a Câmara chama de "concluso para a Ordem do Dia". Como foi feito: as 451 leis vêm da base do Radar (projetos de lei de 2025 e 2026 marcados como "Transformado em Norma Jurídica" no site da Câmara). A divisão por tipo foi feita pelo resumo oficial de cada lei, por programa de computador, e pode variar um pouco. O texto das 89 leis de programa, política, campanha ou autorização foi baixado do site da Câmara e pesquisado por palavras; as leis citadas aqui foram lidas. Das 89, 41 foram sancionadas pela prefeita, 28 viraram lei por sanção tácita (sem resposta no prazo) e 20 tiveram o veto total derrubado pela Câmara. A busca de decretos usou todos os decretos numerados de 17.000 a 18.141, pelo título e início do texto. Quando dizemos "não encontramos", é isso mesmo: se existir em outro lugar, <a href="mailto:radarjflandia@gmail.com?subject=Lei%20que%20n%C3%A3o%20manda%20em%20nada">avise aqui</a> que a gente corrige.</p>`;
}
