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
const esPt = x => (x > 0 ? "+" : "") + x.toLocaleString("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
// as duas partes da mudança do Ideb: prova e aprovação (max = valor que enche a barra)
const esPartes = (da, dp, max) => `<div class="es-pt">${[["prova", dp], ["aprovação", da]].map(([t, v]) => `<div class="${v < 0 ? "neg" : t === "prova" ? "prova" : "aprov"}"><small>${t}</small><span><i style="width:${Math.max(1.5, Math.min(100, Math.abs(v) / max * 100)).toFixed(1)}%"></i></span><b>${esPt(v)}</b></div>`).join("")}</div>`;
// notas iguais ficam na mesma posição
function esPosicoes(lista, valor) {
  const o = [...lista].sort((a, b) => valor(b) - valor(a) || a.n.localeCompare(b.n, "pt-BR"));
  let p = 0;
  return o.map((x, i) => { if (!i || valor(x) !== valor(o[i - 1])) p = i + 1; return [p, x]; });
}
// ilustração própria: escola, morros e crianças a caminho da aula
const ES_CENA = (() => {
  const jan = (x, y) => `<rect x="${x}" y="${y}" width="26" height="24" rx="3" fill="#bfe3ff"/><path d="M${x + 13} ${y}v24M${x} ${y + 12}h26" stroke="#fff" stroke-width="2.5"/>`;
  const gente = (x, camisa, pele, mochila, cab) => `<g transform="translate(${x} 158)"><rect x="-10" y="15" width="7" height="17" rx="3" fill="${mochila}"/><path d="M-3 31v15M4 31v15" stroke="#0b2545" stroke-width="5" stroke-linecap="round"/><rect x="-6" y="13" width="13" height="21" rx="6" fill="${camisa}"/><circle cx="1" cy="5" r="7.5" fill="${pele}"/><path d="M-7 5a8 8 0 0 1 16-2q-8 1-11-2-1 4-5 4z" fill="${cab}"/></g>`;
  const arv = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0v30" stroke="#7a4b2a" stroke-width="6"/><circle cy="-8" r="20" fill="#1fa372"/><circle cx="-12" cy="4" r="13" fill="#178a60"/><circle cx="13" cy="3" r="14" fill="#27b581"/></g>`;
  return `<svg class="es-cena" viewBox="0 0 760 212" aria-hidden="true"><circle class="es-sol" cx="628" cy="66" r="36" fill="#f5c518"/><path d="M0 128Q110 50 235 112T480 88T760 122V212H0z" fill="#17457a"/><path d="M0 156Q150 98 330 142T760 134V212H0z" fill="#0f6b4b"/><path d="M0 200Q380 180 760 200V212H0z" fill="#f2e6c8"/>${arv(70, 168, 1)}${arv(704, 166, 1.1)}${arv(212, 172, .75)}
    <rect x="262" y="104" width="240" height="94" fill="#fff"/><rect x="262" y="104" width="240" height="12" fill="#ff5a5f"/><rect x="338" y="74" width="88" height="124" fill="#ffe08a"/><path d="M328 78l54-38 54 38z" fill="#ff5a5f"/><circle cx="382" cy="92" r="11" fill="#fff" stroke="#0b2545" stroke-width="3"/><path d="M382 86v6h5" stroke="#0b2545" stroke-width="2.5" fill="none"/><path d="M364 198v-44a18 18 0 0 1 36 0v44z" fill="#0b2545"/><path d="M382 40V14" stroke="#fff" stroke-width="3"/><path d="M382 14l28 7-28 8z" fill="#f5c518"/>
    ${[276, 306, 432, 464].map(x => jan(x, 130) ).join("")}<rect x="276" y="168" width="56" height="6" rx="3" fill="#d9e3ec"/><rect x="432" y="168" width="58" height="6" rx="3" fill="#d9e3ec"/>${gente(128, "#ff5a5f", "#8d5a3b", "#f5c518", "#2b1a12")}${gente(166, "#fff", "#f0c19a", "#2f6fae", "#5b3a1e")}${gente(566, "#f5c518", "#c68a5e", "#ff5a5f", "#1d1310")}${gente(604, "#bfe3ff", "#6b4229", "#fff", "#1d1310")}</svg>`;
})();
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
  const subiuAi = nota(M, "ai").map(x => x.ai).filter(e => e.i23 != null && e.i25 > e.i23), pelaProva = subiuAi.filter(e => e.dp > e.da).length, provaCaiu = subiuAi.filter(e => e.dp < 0).length;
  const abas = [["", "municipal", "Escolas municipais", "da Prefeitura"], ["/estaduais", "publica", "Estaduais e federais", "públicas"], ["/particulares", "particular", "Particulares", "só ensino médio"]];

  app.innerHTML = `<div class="es">
  <style>
    .es{--es-noite:#0b2545;--es-verde:#0f6b4b;--es-sol:#f5c518;--es-coral:#ff5a5f;--es-ceu:#eaf3fb}
    .es-hero{position:relative;overflow:hidden;background:var(--es-noite);color:#fff;border-radius:22px;padding:24px 22px 0;margin:6px 0 16px}
    .es-hero h1{color:#fff;margin:0;font-size:clamp(36px,8.5vw,54px);line-height:.98;font-weight:800;max-width:11em;position:relative}
    .es-hero>p{margin:10px 0 16px;font-size:17px;max-width:30em;position:relative;color:#dfe9f5}
    .es-hero label{display:block;position:relative;font-weight:700;font-size:15px;max-width:460px}
    .es-hero input{display:block;width:100%;margin-top:6px;font:inherit;font-size:17px;font-weight:500;color:#1c2430;background:#fff;border:0;border-radius:14px;padding:14px 16px 14px 46px;min-height:54px;box-shadow:0 8px 24px rgba(0,0,0,.28)}
    .es-hero label svg{position:absolute;left:14px;bottom:15px;width:24px;height:24px;color:var(--es-verde)}
    .es-cena{display:block;width:calc(100% + 44px);margin:12px -22px 0;height:auto}
    .es-abas{display:grid;grid-template-columns:1.5fr 1.1fr 1fr;gap:6px;background:var(--calcada);border-radius:18px;padding:6px;margin:0 0 20px}
    .es-abas a{display:flex;flex-direction:column;justify-content:center;text-decoration:none;color:var(--tinta);border-radius:13px;padding:10px 14px;line-height:1.2;font-size:15px;min-height:56px}
    .es-abas a small{color:var(--apoio);font-size:13px}.es-abas a.princ b{font-size:18px}.es-abas a:hover{background:#fff}
    .es-abas a.on{background:var(--es-verde);color:#fff;box-shadow:0 4px 14px rgba(15,107,75,.32)}.es-abas a.on small{color:#e3f3ec}
    .es h2{font-size:29px;font-weight:800;color:var(--es-noite);margin:34px 0 6px;line-height:1.05}
    .es-duo{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .es-cmp{background:var(--es-ceu);border-radius:18px;padding:16px}.es-cmp h3{margin:0 0 12px;font-size:17px}
    .es-cmp div{display:grid;grid-template-columns:88px 1fr 34px;gap:8px;align-items:center;font-size:14px;margin:8px 0}
    .es-cmp span{height:16px;border-radius:8px;background:#fff;overflow:hidden}.es-cmp i{display:block;height:100%;border-radius:8px;background:#9db4cc}.es-cmp .jf i{background:var(--es-verde)}.es-cmp .br i{background:var(--es-sol)}
    .es-cmp b{text-align:right;font-family:"Barlow Condensed",sans-serif;font-size:21px;line-height:1;color:var(--es-noite)}
    .es-oque{display:flex;gap:12px;align-items:center;font-size:15px;margin:14px 0 0;color:var(--tinta)}.es-oque strong{flex:none;font-family:"Barlow Condensed",sans-serif;font-size:21px;background:var(--es-sol);color:var(--es-noite);border-radius:10px;padding:4px 12px;transform:rotate(-3deg)}
    .es-et{display:flex;flex-wrap:wrap;gap:8px;margin:26px 0 0}.es-et:empty{display:none}
    .es-et button{font:inherit;font-weight:700;border:2px solid var(--es-noite);background:#fff;color:var(--es-noite);border-radius:999px;padding:9px 18px;cursor:pointer;min-height:46px}.es-et button[aria-pressed=true]{background:var(--es-noite);color:#fff}
    .es-et+div h2{margin-top:18px}
    .es-graf{background:linear-gradient(#fff,var(--es-ceu));border:1px solid #d9e6f2;border-radius:18px;padding:14px 10px 8px;margin:12px 0 4px}.es-graf svg{display:block;width:100%;height:auto}
    .es-graf p{margin:0 8px 6px;font-size:15px}.es-graf circle{cursor:pointer}.es-graf circle:hover{stroke:var(--es-noite);stroke-width:2}
    .es-leg{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13.5px;color:var(--apoio);padding:4px 8px 6px}.es-leg i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:6px}
    .es-pod{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:16px 0 8px}
    .es-pod button{font:inherit;text-align:left;cursor:pointer;border:0;border-radius:18px;padding:14px 16px 16px;background:var(--es-verde);color:#fff;display:flex;flex-direction:column;gap:2px;min-height:150px}
    .es-pod button.p1{background:var(--es-sol);color:var(--es-noite)}.es-pod button.p2{background:var(--es-noite)}.es-pod button:hover{filter:brightness(1.07)}
    .es-pod span{font-weight:700;font-size:15px}.es-pod strong{font-family:"Barlow Condensed",sans-serif;font-size:52px;line-height:.95}.es-pod b{line-height:1.2;margin-top:auto;padding-top:8px}.es-pod small{font-size:14px}
    .es-nivel{display:block;font-size:14px;color:var(--apoio);margin:12px 0}.es-nivel select{display:block;width:100%;max-width:340px;margin-top:4px;font:inherit;font-size:16px;padding:10px 12px;border:1px solid #b8c0ca;border-radius:12px;background:#fff;color:var(--tinta);min-height:46px}
    .es-l{background:#fff;border:1px solid var(--linha);border-radius:16px;margin:8px 0;overflow:hidden;transition:box-shadow .15s,border-color .15s;scroll-margin-top:250px}.es-l:hover,.es-l[open]{border-color:#a9c4dc;box-shadow:0 6px 18px rgba(11,37,69,.1)}
    .es-l summary{display:grid;grid-template-columns:42px minmax(0,1fr) auto;gap:10px;align-items:center;padding:11px 14px;cursor:pointer;list-style:none}.es-l summary::-webkit-details-marker{display:none}
    .es-p{font-family:"Barlow Condensed",sans-serif;font-weight:700;font-size:24px;color:var(--apoio)}.es-n b{display:block;line-height:1.25;font-size:17px}.es-n small{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;color:var(--apoio);font-size:14px;margin-top:3px}
    .es-dif{font-weight:700;font-size:13px;border-radius:999px;padding:1px 9px;background:var(--calcada);color:#4a5361}.es-dif.up{background:#dcf2e7;color:#0b5a3e}.es-dif.dn{background:#ffe7e6;color:#a32227}
    .es-anel{--c:#2f6fae;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(closest-side,#fff 78%,transparent 80%),conic-gradient(var(--c) calc(var(--v)*1%),#e4e9ef 0);font-family:"Barlow Condensed",sans-serif;font-weight:700;font-size:23px;color:var(--es-noite)}.es-anel.ok{--c:#14895f}.es-anel.enem{font-size:18px}
    .es-d{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;padding:4px 14px 14px}.es-d div{background:var(--es-ceu);border-radius:12px;padding:9px 12px;font-size:13.5px;line-height:1.3;color:#465262}.es-d div b{display:block;font-family:"Barlow Condensed",sans-serif;font-size:25px;line-height:1.1;color:var(--es-noite)}.es-d p{grid-column:1/-1;margin:0;font-size:14px;color:var(--apoio)}
    .es-mais{display:block;width:100%;font:inherit;font-weight:700;color:var(--es-noite);background:var(--es-sol);border:0;border-radius:14px;padding:14px;margin:14px 0;cursor:pointer;min-height:50px}
    .es-sem{background:var(--calcada);border-radius:16px;padding:12px 16px;margin:14px 0}.es-sem summary{font-weight:700;cursor:pointer;min-height:32px}.es-sem li{margin:8px 0;line-height:1.3}.es-sem li small{display:block;color:var(--apoio);font-size:14px}.es-sem ul{list-style:none;padding:0;margin:8px 0 0}
    .es-sobe{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;margin:14px 0}.es-sobe em{font-style:normal;font-family:"Barlow Condensed",sans-serif;font-weight:700;font-size:22px;color:#0b5a3e;line-height:1.1}
    .es-sobe>small{grid-column:1/-1;color:var(--apoio);font-size:14px}
    .es-pt div{display:grid;grid-template-columns:76px minmax(0,1fr) 46px;gap:8px;align-items:center;margin:5px 0}.es-pt small{font-size:14px;color:var(--tinta)}.es-pt span{height:12px;border-radius:6px;background:rgba(11,37,69,.09);overflow:hidden}.es-pt i{display:block;height:100%;border-radius:6px;background:#14895f}.es-pt .aprov i{background:#e9b400}.es-pt .neg i{background:#c9353b}.es-pt b{font-family:"Barlow Condensed",sans-serif;font-size:19px;text-align:right;color:var(--es-noite)}.es-pt .neg b{color:#a32227}
    .es-pq{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}.es-pq>div{background:#fff;border:1px solid #d9e6f2;border-radius:18px;padding:16px}.es-pq h3{margin:0 0 4px;font-size:18px}.es-pq h4{margin:14px 0 4px;font-size:15px;font-weight:700}.es-pq h4 em{font-style:normal;font-weight:500;color:var(--apoio)}.es-pq p{margin:8px 0 0;font-size:15px;line-height:1.4}
    .es-placar{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0}.es-placar div{background:var(--es-ceu);border-radius:14px;padding:12px 14px;font-size:14.5px;line-height:1.3}.es-placar b{display:block;font-family:"Barlow Condensed",sans-serif;font-size:36px;line-height:1;color:var(--es-noite)}
    .es-d .es-pt{grid-column:1/-1}.es-d .es-pt div{background:none;padding:0;border-radius:0;font-size:inherit}.es-d .es-pt div b{display:block;font-size:19px}.es-sobe .es-pt{grid-column:1/-1}
    .es-falta{background:#fff1f0;border-radius:20px;padding:20px;margin:30px 0}.es-falta h2{margin:0 0 6px}.es-falta .g{display:flex;gap:14px;align-items:center}.es-falta .g strong{font-family:"Barlow Condensed",sans-serif;font-size:76px;line-height:.85;color:#c9353b}.es-falta p{margin:10px 0 0}
    .es-perg{counter-reset:q;list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.es-perg li{background:var(--es-noite);color:#fff;border-radius:18px 18px 18px 4px;padding:16px;font-size:16px;line-height:1.35}
    .es-cuida{border-radius:18px;background:var(--verde-claro);padding:16px 18px;margin:18px 0}
    @media (max-width:600px){.es-duo,.es-perg,.es-pq{grid-template-columns:1fr}.es-placar{grid-template-columns:1fr}.es-placar div{display:flex;gap:12px;align-items:center}.es-placar b{min-width:42px}.es-abas{grid-template-columns:1fr 1fr}.es-abas a.princ{grid-column:1/-1}.es-pod{grid-template-columns:1fr 1fr}.es-pod button.p1:first-child{grid-column:1/-1;min-height:0}}
    @media (prefers-reduced-motion:no-preference){.es-sol{animation:es-sobe 1s ease-out both}@keyframes es-sobe{from{transform:translateY(26px);opacity:0}}}
  </style>
  <div class="es-hero"><h1>Ranking das escolas de Juiz de Fora</h1>
    <p>${rede === "municipal" ? "Como está a escola municipal do seu bairro? Veja a nota oficial e saiba o que perguntar." : rede === "particular" ? "A média das escolas particulares no Enem 2025, com os dados oficiais do exame." : "As escolas do Governo de Minas e do Governo Federal na cidade, pela nota oficial."}</p>
    <label>Procurar escola${rede === "municipal" ? " ou bairro" : ""}<input type="search" id="es-q" autocomplete="off" placeholder="${rede === "municipal" ? "Ex.: Santa Cecília" : "Digite o nome"}">${ic("lupa")}</label>
    ${ES_CENA}</div>
  <nav class="es-abas" aria-label="Tipo de escola">${abas.map(([h, r, t, s]) => `<a href="#/prefeitura/escolas${h}" class="${r === "municipal" ? "princ" : ""}${r === rede ? " on" : ""}"${r === rede ? ' aria-current="page"' : ""}><b>${t}</b><small>${s}</small></a>`).join("")}</nav>
  ${rede === "municipal" ? `
  <h2>A rede melhorou, mas segue abaixo do país</h2>
  <div class="es-duo">${["ai", "af"].map(k => `<div class="es-cmp"><h3>${ES_ETAPA[k].t}</h3>${[["", "JF em 2023", D.rede_municipal[k][0]], ["jf", "JF em 2025", D.rede_municipal[k][1]], ["br", "Brasil 2025", D.publica_brasil[k]]].map(([c, t, v]) => `<div class="${c}">${t}<span><i style="width:${v * 10}%"></i></span><b>${esNota(v)}</b></div>`).join("")}</div>`).join("")}</div>
  <p class="sub" style="margin-top:8px">JF é a rede municipal. Brasil é a média de todas as escolas públicas do país.</p>
  <div class="es-oque"><strong>Ideb</strong><span>É a nota oficial do Governo Federal, de 0 a 10. Junta a prova de português e matemática com quantos alunos passaram de ano.</span></div>
  <h2>O que fez a nota subir?</h2>
  <p>O Ideb sobe de dois jeitos: quando os alunos <b>vão melhor na prova</b> ou quando <b>mais alunos passam de ano</b>. O Radar separou quanto veio de cada um.</p>
  <div class="es-pq">${[["ai", "Desde 2023, a melhora veio principalmente da prova. Mas, em relação a 2019, a prova só voltou ao nível de antes da pandemia: o ganho veio quase todo da aprovação."], ["af", "Desde 2023, metade veio da prova e metade da aprovação. Em relação a 2019, a nota da prova ainda está menor. O Ideb só ficou maior porque mais alunos passam de ano."]].map(([k, t]) => `<div><h3>${ES_ETAPA[k].t}</h3>${["2023", "2019"].map(a => { const e = D.partes_rede[k][a]; return `<h4>Desde ${a} <em>aprovação: de ${esNota(e.ap[0])}% para ${esNota(e.ap[1])}%</em></h4>${esPartes(e.da, e.dp, .4)}`; }).join("")}<p>${t}</p></div>`).join("")}</div>
  <div class="info"><b>Passar mais alunos é ruim?</b> Não necessariamente. Pode ser reforço, recuperação ou menos abandono. O dado mostra de onde veio o ponto, não o motivo. Por isso vale perguntar: os alunos que passaram estão aprendendo?</div>
` : rede === "particular" ? `
  <div class="aviso"><b>Aqui a nota é outra.</b> Nenhuma escola particular da cidade tem Ideb próprio divulgado, porque a prova federal só é aplicada em uma amostra delas. Por isso usamos a média do Enem, que só vale para o ensino médio. Não dá para comparar com o Ideb das municipais.</div>
  <p class="sub">Das ${D.particulares_medio} particulares com ensino médio em 2025, ${daRede.filter(x => x.en).length} tiveram pelo menos 10 alunos com nota nas cinco provas. As outras não entram na lista. Para o ensino fundamental particular, não encontramos nota oficial por escola.</p>` : `
  <p class="sub">Escolas do Governo de Minas e do Governo Federal. A Prefeitura não administra estas escolas. Algumas selecionam alunos por prova, sorteio ou regra própria, o que influencia a nota.</p>`}
  <div class="es-et" role="group" aria-label="Etapa">${etapas.length > 1 ? etapas.map(k => `<button type="button" data-k="${k}">${ES_ETAPA[k].t}</button>`).join("") : ""}</div>
  <div id="es-lista" style="scroll-margin-top:240px"></div>
  ${rede === "municipal" ? `
  <h2>Quem mais subiu do 1º ao 5º ano, e por quê</h2>
  <p class="sub">Compara o Ideb de 2023 e o de 2025, nas ${sAi.length} escolas municipais que têm as duas notas.</p>
  <div class="es-placar"><div><b>${pelaProva}</b><span>escolas subiram mais pela prova</span></div><div><b>${subiuAi.length - pelaProva}</b><span>subiram mais pela aprovação</span></div><div><b>${provaCaiu}</b><span>delas subiram mesmo com a prova pior que em 2023</span></div></div>
  ${top.map(([d, x]) => `<div class="es-sobe"><b>${esc(x.n)}</b><em>+${esNota(d)}</em><small>${x.b ? esc(x.b) + ". " : ""}De ${esNota(x.ai.i23)} para ${esNota(x.ai.i25)}</small>${esPartes(x.ai.da, x.ai.dp, 1.5)}</div>`).join("")}
  <div class="es-falta"><h2>Por que tantas escolas estão sem nota?</h2>
    <div class="g"><strong>${nd("af")}</strong><span>escolas municipais do 6º ao 9º ano, e mais ${nd("ai")} do 1º ao 5º, ficaram sem Ideb em 2025 porque <b>poucos alunos fizeram a prova</b>.</span></div>
    <p>É o que diz a planilha do Inep: número de participantes insuficiente. As outras sem nota têm turmas muito pequenas ou não aparecem com resultado.</p>
    <p><b>A pergunta que fica:</b> por que faltou aluno no dia da prova, e o que a Prefeitura vai fazer para a próxima, em 2027?</p></div>
  <h2>O que perguntar na escola</h2>
  <ul class="es-perg"><li>Qual foi o resultado em português e em matemática, e o que mudou desde então?</li><li>Há reforço para quem está com dificuldade? Em que dia e horário?</li><li>Faltam professores, material ou reforma? O que já foi pedido à Prefeitura?</li></ul>
  <div class="es-cuida"><b>Nota baixa não é culpa do professor nem do aluno.</b> Mostra onde é preciso mais apoio. Quem cuida da rede municipal é a Secretaria de Educação. Veja também <a href="#/prefeitura/educacao">a educação da cidade em números</a>.</div>` : ""}
  <details class="mais"><summary>Como o Radar fez esta lista</summary>
    <p><b>Municipais, estaduais e federais:</b> a ordem é a do Ideb 2025, publicado pelo Inep em agosto de 2026. Uma lista para cada etapa. Escolas com a mesma nota ficam na mesma posição.</p>
    <p><b>Prova e aprovação:</b> o Ideb é a multiplicação da nota da prova (Saeb) pelo indicador de aprovação. Esta divisão é conta do Radar, com os números do Inep. Para cada parte, calculamos a mudança dela e multiplicamos pela média da outra. As duas partes somadas dão a mudança do Ideb antes do arredondamento, por isso pode haver diferença pequena em relação à nota publicada.</p>
    <p><b>Enem 2025:</b> esta conta é do Radar, não do Inep. Usamos os dados abertos do exame. Entram só os alunos com nota nas cinco provas. Somamos as cinco notas, dividimos por cinco e tiramos a média da escola. Só aparecem escolas com 10 alunos ou mais e com 3º ano do ensino médio regular.</p>
    <p><b>Cuidado com o Enem:</b> o Inep parou de divulgar o Enem por Escola em 2015, por entender que ele não serve para medir sozinho a qualidade do ensino. Um colégio pode ter mais de uma unidade registrada, e os alunos de nota mais alta podem estar em uma delas. Por isso mostramos quantos alunos entraram na conta.</p>
    <p><b>Realidade parecida:</b> é o Indicador de Nível Socioeconômico (Inse) de 2023, do Inep, que vai de I a VIII. Considera a escolaridade dos pais e o que a família tem em casa. Quanto maior, melhor a condição das famílias. O de 2025 ainda não foi encontrado.</p>
    <p><b>Não existe nota inventada aqui.</b> Não misturamos Ideb com Enem nem demos peso a nada. Escola sem nota não vai para o fim da fila: aparece separada.</p>
    <p><b>O que a nota não mostra:</b> inclusão, acolhimento, estrutura, projetos e segurança. Visite a escola antes de decidir.</p>
    <p><b>Bairros:</b> vieram da lista de escolas do projeto Aprender em Rede, da UFJF. Quando não encontramos, o bairro não aparece.</p>
  </details>
  <p class="sub fonte-linha">Fontes: <a href="https://download.inep.gov.br/ideb/resultados/divulgacao_anos_iniciais_escolas_2025.zip">Ideb 2025, 1º ao 5º ano</a> · <a href="https://download.inep.gov.br/ideb/resultados/divulgacao_anos_finais_escolas_2025.zip">6º ao 9º ano</a> · <a href="https://download.inep.gov.br/ideb/resultados/divulgacao_anos_iniciais_municipios_2025.zip">Ideb da rede, 1º ao 5º</a> · <a href="https://download.inep.gov.br/ideb/resultados/divulgacao_anos_finais_municipios_2025.zip">e 6º ao 9º</a> · <a href="https://download.inep.gov.br/ideb/resultados/divulgacao_ensino_medio_escolas_2025.zip">ensino médio</a> · <a href="https://download.inep.gov.br/microdados/microdados_enem_2025.zip">Enem 2025 (1 GB)</a> · <a href="https://download.inep.gov.br/informacoes_estatisticas/indicadores_educacionais/2023/nivel_socioeconomico/INSE_2023_escolas.xlsx">Nível socioeconômico 2023</a> · <a href="https://download.inep.gov.br/dados_abertos/microdados_censo_escolar_2025_.zip">Censo Escolar 2025</a> · <a href="https://folhaestado.com.br/confira-como-acessar-os-resultados-do-ideb-por-escola/" target="_blank" rel="noopener">média pública do Brasil (imprensa)</a> · <a href="https://www2.ufjf.br/projetoaprenderemrede/escolas-participantes/" target="_blank" rel="noopener">bairros (UFJF)</a>. Apuração de ${esc(D.apurado_em)}. Achou um erro? <a href="mailto:radarjflandia@gmail.com?subject=Ranking%20das%20escolas">Avise aqui</a>.</p></div>`;

  const q = document.getElementById("es-q"), alvo = document.getElementById("es-lista");
  const bots = [...app.querySelectorAll(".es-et button")];
  let todasAbertas = false;
  const valor = x => ES_VER.etapa === "en" ? x.en.m : x[ES_VER.etapa].i25;
  const linha = ([p, x]) => {
    const k = ES_VER.etapa, d = x[k], enem = k === "en", v = valor(x);
    const dif = !enem && d.i23 != null ? Math.round((d.i25 - d.i23) * 10) / 10 : null;
    const selo = enem ? `<span class="es-dif">${fmt(d.q)} alunos</span>` : dif == null ? "" : dif > 0 ? `<span class="es-dif up">▲ subiu ${esNota(dif)}</span>` : dif < 0 ? `<span class="es-dif dn">▼ caiu ${esNota(-dif)}</span>` : `<span class="es-dif">igual a 2023</span>`;
    const onde = [x.b, x.r === "federal" ? "Federal" : ""].filter(Boolean).join(", ");
    const cx = (t, n) => `<div><b>${n}</b>${t}</div>`;
    const det = enem
      ? cx("redação", esNota(d.p[4])) + cx("matemática", esNota(d.p[3])) + cx("linguagens", esNota(d.p[2])) + cx("ciências humanas", esNota(d.p[1])) + cx("ciências da natureza", esNota(d.p[0])) + `<p>Entraram na conta ${fmt(d.q)} alunos. A escola tinha ${fmt(d.al)} matriculados no 3º ano em 2025.</p>`
      : cx("em português (Saeb)", esNota(d.lp)) + cx("em matemática (Saeb)", esNota(d.mt)) + cx("passaram de ano", esNota(d.ap) + "%") + cx("Ideb em 2023", d.i23 != null ? esNota(d.i23) : "sem nota") + cx(`alunos no ${ES_ETAPA[k].s}`, fmt(d.al)) + (d.da != null ? `<p><b>O que mudou a nota desde 2023</b> (aprovação: de ${esNota(d.ap23)}% para ${esNota(d.ap)}%)</p>${esPartes(d.da, d.dp, 1.5)}` : "") + (d.al < 20 ? "<p>Turma pequena: a nota pode variar muito de um ano para outro.</p>" : "");
    const bom = !enem && D.publica_brasil[k] && v >= D.publica_brasil[k];
    return `<details class="es-l" id="es-${x.c}"><summary><span class="es-p">${p}º</span><span class="es-n"><b>${esc(x.n)}</b><small>${onde ? `<span>${esc(onde)}</span>` : ""}${selo}</small></span><span class="es-anel${bom ? " ok" : ""}${enem ? " enem" : ""}" style="--v:${enem ? v / 10 : v * 10}">${esNota(v)}</span></summary><div class="es-d">${det}${x.ns ? `<p>Nível socioeconômico dos alunos: ${esc(x.ns)}, em uma escala de I a VIII (2023).</p>` : ""}</div></details>`;
  };
  // cada escola é uma bolinha: a posição na horizontal é a nota
  const grafico = todas => {
    const k = ES_VER.etapa, enem = k === "en", passo = enem ? 10 : 0.1, br = D.publica_brasil[k];
    const W = window.innerWidth < 600 ? 340 : 680, vs = todas.map(([, x]) => valor(x));
    const min = enem ? 440 : Math.floor(Math.min(...vs)), max = enem ? 720 : Math.ceil(Math.max(...vs, br || 0) + 0.05);
    const X = v => 16 + (v - min) / (max - min) * (W - 32), r = Math.min((X(min + passo) - X(min)) / 2 - 0.4, 8), pilha = {};
    const pts = todas.map(([, x]) => { const c = Math.round(valor(x) / passo); pilha[c] = (pilha[c] || 0) + 1; return [x, c * passo, pilha[c]]; });
    const alto = Math.max(...Object.values(pilha)), H = 34 + alto * (2 * r + 1.5), base = H, marcas = [];
    for (let m = min; m <= max; m += enem ? 40 : 1) marcas.push(m);
    const bx = br ? X(br) : 0, dir = bx > W * 0.6;
    return `<div class="es-graf"><p><b>Cada bolinha é uma escola.</b> Quanto mais à direita, maior a nota. Toque em uma para abrir.</p><svg viewBox="0 0 ${W} ${H + 26}" role="img" aria-label="Distribuição das notas de ${todas.length} escolas, de ${esNota(Math.min(...vs))} a ${esNota(Math.max(...vs))}">
      <line x1="8" x2="${W - 8}" y1="${base + 2}" y2="${base + 2}" stroke="#9db4cc"/>
      ${marcas.map(m => `<text x="${X(m)}" y="${base + 20}" text-anchor="middle" font-size="13" fill="#5b6573">${m}</text>`).join("")}
      ${br ? `<line x1="${bx}" x2="${bx}" y1="4" y2="${base + 2}" stroke="#0b2545" stroke-width="2" stroke-dasharray="4 4"/><text x="${bx + (dir ? -7 : 7)}" y="15" text-anchor="${dir ? "end" : "start"}" font-size="13" font-weight="700" fill="#0b2545">média pública do Brasil: ${esNota(br)}</text>` : ""}
      ${pts.map(([x, v, n]) => `<circle data-c="${x.c}" cx="${X(v).toFixed(1)}" cy="${(base - r - (n - 1) * (2 * r + 1.5)).toFixed(1)}" r="${r.toFixed(1)}" fill="${br && valor(x) >= br ? "#14895f" : "#2f6fae"}"><title>${esc(x.n)}: ${esNota(valor(x))}</title></circle>`).join("")}
    </svg>${br ? `<div class="es-leg"><span><i style="background:#14895f"></i>alcançou a média do Brasil: ${pts.filter(([x]) => valor(x) >= br).length} de ${todas.length}</span><span><i style="background:#2f6fae"></i>ainda não alcançou</span></div>` : ""}</div>`;
  };
  const abrir = c => {
    let el = document.getElementById("es-" + c);
    if (!el) { todasAbertas = true; ES_VER.busca = q.value = ""; desenha(); el = document.getElementById("es-" + c); }
    if (el) { el.open = true; el.scrollIntoView({block: "start"}); el.querySelector("summary").focus({preventScroll: true}); }
  };
  const desenha = () => {
    const k = ES_VER.etapa, tem = x => x[k] && (k === "en" || x[k].st === "ok");
    bots.forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
    const ns = {};
    daRede.filter(tem).forEach(x => { if (x.ns) ns[x.ns] = (ns[x.ns] || 0) + 1; });
    if (ES_VER.nivel && !ns[ES_VER.nivel]) ES_VER.nivel = "";
    const noNivel = x => !ES_VER.nivel || x.ns === ES_VER.nivel, buscando = !!ES_VER.busca.trim();
    const casa = x => !buscando || norm(x.n + " " + (x.b || "")).includes(norm(ES_VER.busca).trim());
    const todas = esPosicoes(daRede.filter(x => tem(x) && noNivel(x)), valor), vis = todas.filter(([, x]) => casa(x));
    const corta = !buscando && !todasAbertas && vis.length > 15, mostra = corta ? vis.slice(0, 10) : vis;
    const sem = k === "en" ? [] : daRede.filter(x => x[k] && x[k].st !== "ok" && casa(x) && noNivel(x));
    const NOME = {municipal: "escolas municipais", publica: "escolas estaduais e federais", particular: "escolas particulares"}[rede];
    const podio = todas.filter(([p]) => p <= 3);
    alvo.innerHTML = `<h2>${buscando ? `Resultado da busca: ${vis.length + sem.length}` : k === "en" ? "Média no Enem 2025" : `${ES_ETAPA[k].t}: Ideb 2025`}</h2>
      <p class="sub">${todas.length} ${NOME} com nota${ES_VER.nivel ? `, todas de nível socioeconômico ${esc(ES_VER.nivel)}` : ""}. ${k === "en" ? "A média vai de 0 a 1.000." : "A nota vai de 0 a 10."}</p>
      ${buscando ? "" : `${todas.length > 5 ? grafico(todas) : ""}<div class="es-pod">${podio.map(([p, x]) => `<button type="button" class="p${p}" data-c="${x.c}"><span>${p}º lugar</span><strong>${esNota(valor(x))}</strong><b>${esc(x.n)}</b>${k === "en" ? `<small>${fmt(x.en.q)} alunos na conta</small>` : x.b ? `<small>${esc(x.b)}</small>` : ""}</button>`).join("")}</div>`}
      ${rede === "particular" ? "" : `<label class="es-nivel">Comparar só escolas com alunos de realidade parecida<select id="es-nv"><option value="">Todas as escolas</option>${["I", "II", "III", "IV", "V", "VI", "VII", "VIII"].filter(n => ns[n]).map(n => `<option value="${n}"${n === ES_VER.nivel ? " selected" : ""}>Nível ${n} (${ns[n]} escola${ns[n] > 1 ? "s" : ""})</option>`).join("")}</select></label>`}
      ${mostra.map(linha).join("")}
      ${corta ? `<button type="button" class="es-mais">Ver as ${vis.length} escolas</button>` : ""}
      ${sem.length ? `<details class="es-sem"${buscando ? " open" : ""}><summary>Sem nota divulgada: ${sem.length} escola${sem.length > 1 ? "s" : ""}</summary><p>Não quer dizer que a escola é ruim. O Inep não publicou o resultado de 2025.</p><ul>${sem.map(x => `<li><b>${esc(x.n)}</b>${x.b ? `, ${esc(x.b)}` : ""}<small>${x[k].st === "nd" ? "Poucos alunos fizeram a prova" : "Sem resultado na planilha"}. ${fmt(x[k].al)} no ${ES_ETAPA[k].s}.</small></li>`).join("")}</ul></details>` : ""}
      ${!vis.length && !sem.length ? "<p>Nenhuma escola encontrada nesta etapa. Tente só uma parte do nome ou troque a etapa acima.</p>" : ""}`;
    alvo.querySelectorAll("[data-c]").forEach(b => b.onclick = () => abrir(b.dataset.c));
    const mais = alvo.querySelector(".es-mais"), nv = document.getElementById("es-nv");
    if (mais) mais.onclick = () => { todasAbertas = true; desenha(); };
    if (nv) nv.onchange = () => { ES_VER.nivel = nv.value; desenha(); document.getElementById("es-nv").focus(); };
  };
  bots.forEach(b => b.onclick = () => { ES_VER.etapa = b.dataset.k; todasAbertas = false; desenha(); });
  q.oninput = () => { ES_VER.busca = q.value; desenha(); };
  q.onkeydown = e => { if (e.key === "Enter") { q.blur(); alvo.scrollIntoView({block: "start"}); } };
  desenha();
}
