"""Créditos adicionais: o dinheiro que muda de lugar no orçamento da Prefeitura durante o ano.

A prefeita pode, por decreto, colocar mais dinheiro numa área do orçamento (crédito suplementar,
dentro do limite que a Lei Orçamentária já autoriza, ou crédito extraordinário, em calamidade).
O dinheiro sai de outra área (cancelamento de dotação), do saldo do ano anterior (superávit
financeiro), de arrecadação acima do previsto (excesso de arrecadação) ou de empréstimos.

Fontes:
  - data/cache/atos/ (lista dos atos do Diário Oficial, de prefeitura_atos.py), para achar os decretos;
  - texto completo de cada decreto em https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id=N
    (lido uma vez e guardado em data/cache/creditos.json);
  - Siconfi (Tesouro Nacional), RREO Anexo 02: orçamento inicial x atualizado por área (função).

Cuidados para não contar dinheiro duas vezes:
  - errata não é decreto novo: ela troca o valor, o tipo ou as linhas do decreto que corrige;
  - decreto revogado sai da conta (o decreto que revoga diz isso no próprio texto).
As erratas lidas ficam em data/cache/creditos_erratas.json.

Saída: site/dados/prefeitura/creditos.json
"""
import argparse
import datetime as dt
import html
import json
import re
import sys
import time
import unicodedata
from collections import defaultdict
from pathlib import Path

import requests

RAIZ = Path(__file__).resolve().parent.parent
ATOS = RAIZ / "data" / "cache" / "atos"
CACHE = RAIZ / "data" / "cache" / "creditos.json"
CACHE_ERR = RAIZ / "data" / "cache" / "creditos_erratas.json"
SAIDA = RAIZ / "site" / "dados" / "prefeitura" / "creditos.json"
LINK = "https://www.pjf.mg.gov.br/e_atos/e_atos_vis.php?id="
SICONFI = "https://apidatalake.tesouro.gov.br/ords/siconfi/tt/rreo"
UA = "RadarJF/1.0 (robo de transparencia, coleta lenta; https://jflandia.com.br; contato radarjflandia@gmail.com)"
PAUSA = 1.0

FUNCOES = ["Legislativa", "Judiciária", "Essencial à Justiça", "Administração", "Defesa Nacional", "Segurança Pública",
           "Relações Exteriores", "Assistência Social", "Previdência Social", "Saúde", "Trabalho", "Educação", "Cultura",
           "Direitos da Cidadania", "Urbanismo", "Habitação", "Saneamento", "Gestão Ambiental", "Ciência e Tecnologia",
           "Agricultura", "Organização Agrária", "Indústria", "Comércio e Serviços", "Comunicações", "Energia",
           "Transporte", "Desporto e Lazer", "Encargos Especiais"]


def sa(s):
    return "".join(c for c in unicodedata.normalize("NFD", str(s or "")) if unicodedata.category(c) != "Mn").lower()


def num(s):
    return float(s.replace(".", "").replace(",", "."))


def bonito(s):
    s = re.sub(r"\s+", " ", s).strip(" -–")
    pequenas = {"de", "da", "do", "das", "dos", "e", "a", "o", "para", "com", "em"}
    siglas = {"jf", "ctr", "sus", "amac", "emcasa", "demlurb", "funalfa", "procon", "settra", "cesama", "jfprev", "pjf", "ug", "rh"}
    out = []
    for i, w in enumerate(s.lower().split()):
        out.append(w.upper() if w.strip("()-/") in siglas else w if (i and w in pequenas) else w[:1].upper() + w[1:])
    return " ".join(out)


# ---------------- leitura de um decreto ----------------
def texto_do_ato(sessao, ato_id):
    r = sessao.get(LINK + str(ato_id), headers={"User-Agent": UA}, timeout=60)
    r.raise_for_status()
    t = r.content.decode("utf-8", "replace")
    t = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", t)
    t = re.sub(r"<[^>]+>", " ", t)
    t = html.unescape(t).replace("\xa0", " ")
    t = re.sub(r"\s+", " ", t)
    i = t.find("DECRETO")
    return t[i:] if i >= 0 else t


UG = re.compile(r"((?:[A-ZÀ-Ú][A-ZÀ-Ú0-9ºª/\-\.,()]*\s){1,16}?)R\$\s(.*?)Total da UG\s([\d\.]+,\d{2})")
LINHA = re.compile(r"(\d{2})\.\d{3}\.\d{4}\.\d{4}\s.*?\s([\d\.]+,\d{2})(?=\s|$)")


def blocos(trecho):
    """[(órgão, total, {função: valor})] de um trecho com 'NOME DO ÓRGÃO R$ ... Total da UG x'."""
    out = []
    for m in UG.finditer(trecho):
        nome = re.sub(r"^(?:Art\. \d+º?|.*?Orçamento (?:vigente )?(?:no |do )?Município:)\s*", "", m.group(1).strip())
        nome = re.sub(r"^.*?\b(?:dotação\(ões\)|seguinte\(s\))[^A-ZÀ-Ú]*", "", nome)
        por_funcao = defaultdict(float)
        for l in LINHA.finditer(m.group(2)):
            por_funcao[l.group(1)] += num(l.group(2))
        out.append([bonito(nome), num(m.group(3)), {k: round(v, 2) for k, v in por_funcao.items()}])
    return out


def interpretar(texto):
    t = texto
    m_valor = re.search(r"no valor de R\$\s?([\d\.]+,\d{2})", t)
    tipo = "extraordinario" if re.search(r"(?i)cr[eé]dito extraordin", t[:400]) else \
        "especial" if re.search(r"(?i)cr[eé]dito especial", t[:400]) else "suplementar"
    a1 = re.search(r"Art\. 1", t)
    a2 = re.search(r"Art\. 2", t)
    a3 = re.search(r"Art\. 3", t)
    destino = blocos(t[a1.start():a2.start()]) if a1 and a2 else []
    art2 = t[a2.start():a3.start() if a3 else a2.start() + 6000] if a2 else ""
    s2 = sa(art2)
    fontes = []
    origem = []
    if "cancelamento" in s2 or "anulacao" in s2:
        fontes.append("Cancelamento de outras dotações")
        origem = blocos(art2)
    if "superavit" in s2:
        fontes.append("Saldo do ano anterior (superávit financeiro)")
    if "excesso de arrecadacao" in s2:
        fontes.append("Arrecadação acima do previsto")
    if "operac" in s2 and "credito" in s2:
        fontes.append("Empréstimo (operação de crédito)")
    if not fontes and art2:
        fontes.append("Outra fonte")
    d = {"tipo": tipo, "valor": num(m_valor.group(1)) if m_valor else None,
         "para": destino, "de": origem, "fontes": fontes}
    revoga = re.findall(r"(?i)(?:revogad[oa]s?|sem efeito)\s+(?:integralmente\s+)?o\s+Decreto\s+n[º°o.]*\s*([\d\.]*\d)", t)
    if revoga:
        d["revoga"] = revoga
    return d


ERRATA = re.compile(r"\W*ERRATA D[OE] DECRETO N[º°o.]*\s*([\d\.]*\d)")


def interpretar_errata(texto):
    """O que a errata muda no decreto: só vale o que vem depois de 'Leia-se'."""
    i = texto.find("Leia-se")
    novo = texto[i:] if i >= 0 else ""
    s = sa(novo[:400])
    d = {}
    m = re.search(r"no valor de R\$\s?([\d\.]+,\d{2})", novo)
    abre = re.search(r"abre credito (suplementar|especial|extraordinario)", s)
    if abre:
        d["tipo"] = abre.group(1)
        if m:
            d["valor"] = num(m.group(1))
    elif re.search(r"insere no (o )?orcamento", s):
        d["tipo"] = "nenhum"  # deixou de ser abertura de crédito
    a1, a2 = re.search(r"Art\. 1", novo), re.search(r"Art\. 2", novo)
    if "valor" in d and a1 and a2:
        d["para"], d["de"] = blocos(novo[a1.start():a2.start()]), blocos(novo[a2.start():])
    return d


def valer(cache, lista, erratas):
    """Decretos que valem hoje: aplica as erratas e tira os revogados. Devolve (lista, cache corrigido, revogados)."""
    corr = {}
    for e in sorted(erratas.values(), key=lambda e: (e["data"], e["id"])):
        if "tipo" in e:
            corr.setdefault(e["num"], {}).update({k: e[k] for k in ("tipo", "valor", "para", "de") if e.get(k) is not None})
    revogados = {n for d in cache.values() for n in d.get("revoga", [])}
    fica, novo = [], {}
    for a in lista:
        k = str(a["id"])
        n = (cache.get(k) or {}).get("num") or (re.search(r"DECRETO N[º°o]\s*([\d\.]+)", a.get("texto") or "") or [None, ""])[1]
        c = corr.get(n)
        if n in revogados or (c and c.get("tipo") == "nenhum"):
            continue
        fica.append(a)
        if k in cache:
            novo[k] = {**cache[k], **c} if c else cache[k]
            if c and not cache[k].get("de"):
                novo[k]["de"] = []
    return fica, novo, revogados


# ---------------- coleta ----------------
def decretos_de_credito():
    atos = []
    for f in sorted(ATOS.glob("20*.json")):
        for a in json.loads(f.read_text(encoding="utf-8")).values():
            t = sa(a.get("texto"))
            if ERRATA.match(a.get("texto") or ""):
                continue  # errata corrige um decreto, não é dinheiro novo (ver valer)
            if a.get("tipo") == "Decreto" and re.search(r"(abre|insere|abertura de) credito (suplementar|especial|extraordinario)", t):
                atos.append(a)
    return sorted(atos, key=lambda a: (a["data"], a["id"]))


def coletar(minutos, amostra=None):
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    lista = decretos_de_credito()
    faltam = [a for a in lista if str(a["id"]) not in cache]
    if amostra:
        faltam = faltam[-amostra:]
    print(f"Créditos: {len(lista)} decretos no Diário Oficial, {len(cache)} já lidos, {len(faltam)} a ler")
    sessao, ini, erros = requests.Session(), time.time(), 0
    for a in faltam:
        if (time.time() - ini) / 60 > minutos:
            print("Créditos: tempo desta rodada acabou; o resto fica para a próxima")
            break
        try:
            texto = texto_do_ato(sessao, a["id"])
        except Exception as e:
            erros += 1
            print("  erro", a["id"], e, file=sys.stderr)
            if "403" in str(e):
                print("Créditos: o site da Prefeitura recusou o acesso (403); tento de novo na próxima rodada")
                break
            if erros >= 10:
                break
            time.sleep(10)
            continue
        erros = 0
        d = interpretar(texto)
        d.update({"id": a["id"], "data": a["data"], "num": (re.search(r"DECRETO N[º°o]\s*([\d\.]+)", texto) or [None, ""])[1]})
        if d["valor"] is None:
            d["valor"] = (lambda m: num(m.group(1)) if m else None)(re.search(r"R\$\s?([\d\.]+,\d{2})", a.get("texto") or ""))
        cache[str(a["id"])] = d
        time.sleep(PAUSA)
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=0), encoding="utf-8")
    return cache, lista


def coletar_erratas(minutos, cache):
    erratas = json.loads(CACHE_ERR.read_text(encoding="utf-8")) if CACHE_ERR.exists() else {}
    nums = {d.get("num") for d in cache.values()}
    faltam = []
    for f in sorted(ATOS.glob("20*.json")):
        for a in json.loads(f.read_text(encoding="utf-8")).values():
            m = ERRATA.match(a.get("texto") or "")
            if m and m.group(1) in nums and not erratas.get(str(a["id"]), {}).get("lida"):
                faltam.append((a, m.group(1)))
    print(f"Erratas de crédito: {len(erratas)} guardadas, {len(faltam)} a ler")
    sessao, ini = requests.Session(), time.time()
    for a, n in faltam:
        if (time.time() - ini) / 60 > minutos:
            break
        try:
            texto = texto_do_ato(sessao, a["id"])
        except Exception as e:
            print("  erro", a["id"], e, file=sys.stderr)
            break
        if "Leia-se" not in texto:
            continue
        erratas[str(a["id"])] = {"id": a["id"], "data": a["data"], "num": n, "lida": True, **interpretar_errata(texto)}
        time.sleep(PAUSA)
    CACHE_ERR.write_text(json.dumps(erratas, ensure_ascii=False, indent=0), encoding="utf-8")
    return erratas


# ---------------- realocações por portaria da Secretaria da Fazenda ----------------
# O art. 23 da LDO diz que algumas mudanças no orçamento "não serão consideradas créditos adicionais":
# são feitas por portaria do secretário da Fazenda, sem decreto da prefeita e fora do limite de
# suplementação. Na LDO 2026 o artigo cita só a modalidade de aplicação; a Mensagem 4742/2026, aprovada
# em 01/12/2026, mudou esse artigo. O Radar lê as portarias para mostrar esse dinheiro também.
CACHE_REAL = RAIZ / "data" / "cache" / "realocacoes.json"
ELEMENTOS = {
    "01": "Aposentadorias e reformas", "03": "Pensões", "04": "Contratação por tempo determinado", "08": "Benefícios assistenciais e previdenciários",
    "11": "Salários dos servidores (vencimentos)", "13": "Encargos patronais", "14": "Diárias", "16": "Outras despesas variáveis de pessoal",
    "21": "Juros da dívida", "22": "Outros encargos da dívida", "30": "Material de consumo", "31": "Premiações e prêmios",
    "32": "Material para distribuição gratuita", "33": "Passagens e locomoção", "35": "Serviços de consultoria",
    "36": "Serviços de pessoas físicas", "37": "Terceirização de mão de obra", "39": "Serviços de empresas (terceiros)",
    "40": "Serviços de tecnologia da informação", "41": "Contribuições", "42": "Auxílios", "43": "Subvenções sociais",
    "45": "Subvenções econômicas", "46": "Auxílio-alimentação", "47": "Tributos e contribuições", "48": "Auxílio financeiro a pessoas",
    "51": "Obras e instalações", "52": "Equipamentos e material permanente", "61": "Compra de imóveis",
    "91": "Sentenças judiciais", "92": "Contas de anos anteriores (despesas de exercícios anteriores)", "93": "Indenizações e restituições",
    "94": "Indenizações trabalhistas", "96": "Ressarcimento de pessoal requisitado", "97": "Aporte para o regime de previdência", "99": "Outras",
}
MODALIDADES = {"90": "aplicação direta", "91": "entre órgãos da própria Prefeitura", "50": "repasse a entidades sem fins lucrativos",
               "60": "repasse a empresas privadas", "71": "consórcios públicos", "94": "aplicação direta (entre órgãos)", "30": "repasse ao Estado"}
UGR = re.compile(r"((?:[A-ZÀ-Ú][A-ZÀ-Ú0-9ºª/\-\.,()?]*\s){1,16}?)R\$\s(.*?)Total Unidade\s([\d\.]+,\d{2})")
LINHA_R = re.compile(r"(\d{6})\s(\d{2}\.\d{3}\.\d{4}\.\d{4})\s(.*?)\s(\d{7})\s(\d\.\d\.\d{2}\.\d{2})\s([\d\.]+,\d{2})")


def linhas_realoc(trecho):
    """[[órgão, ação, natureza, valor]] de um artigo da portaria."""
    out = []
    for m in UGR.finditer(trecho):
        nome = re.sub(r"^(?:Art\. \d+º?|.*?(?:Município|dotação\(ões\)):)\s*", "", m.group(1).strip())
        for l in LINHA_R.finditer(m.group(2)):
            out.append([bonito(nome), l.group(3).strip(), l.group(5), num(l.group(6))])
    return out


def interpretar_portaria(texto):
    t = texto[texto.find("PORTARIA"):] if "PORTARIA" in texto else texto
    m_valor = re.search(r"no valor de R\$\s?([\d\.]+,\d{2})", t)
    a1, a2, a3 = (re.search(r"Art\. %d" % i, t) for i in (1, 2, 3))
    para = linhas_realoc(t[a1.start():a2.start()]) if a1 and a2 else []
    de = linhas_realoc(t[a2.start():a3.start() if a3 else a2.start() + 8000]) if a2 else []
    n = re.search(r"PORTARIA N[º°o]\s*([\d\.]+)\s*-\s*SF", t)
    return {"num": n.group(1) if n else "", "valor": num(m_valor.group(1)) if m_valor else None, "para": para, "de": de}


def portarias_de_realocacao():
    atos = []
    for f in sorted(ATOS.glob("20*.json")):
        for a in json.loads(f.read_text(encoding="utf-8")).values():
            t = sa(a.get("texto"))
            if str(a.get("tipo", "")).startswith("Portaria") and "realocac" in t and "art. 23" in t and "diretrizes orcamentarias" in t:
                atos.append(a)
    return sorted(atos, key=lambda a: (a["data"], a["id"]))


def coletar_realocacoes(minutos):
    cache = json.loads(CACHE_REAL.read_text(encoding="utf-8")) if CACHE_REAL.exists() else {}
    lista = portarias_de_realocacao()
    faltam = [a for a in lista if str(a["id"]) not in cache]
    print(f"Realocações: {len(lista)} portarias no Diário Oficial, {len(cache)} já lidas, {len(faltam)} a ler")
    sessao, ini, erros = requests.Session(), time.time(), 0
    for a in faltam:
        if (time.time() - ini) / 60 > minutos:
            print("Realocações: tempo desta rodada acabou; o resto fica para a próxima")
            break
        try:
            texto = texto_do_ato(sessao, a["id"])
        except Exception as e:
            erros += 1
            print("  erro", a["id"], e, file=sys.stderr)
            if "403" in str(e) or erros >= 10:
                break
            time.sleep(10)
            continue
        erros = 0
        d = interpretar_portaria(texto)
        d.update({"id": a["id"], "data": a["data"]})
        cache[str(a["id"])] = d
        time.sleep(PAUSA)
    CACHE_REAL.parent.mkdir(parents=True, exist_ok=True)
    CACHE_REAL.write_text(json.dumps(cache, ensure_ascii=False, indent=0), encoding="utf-8")
    return cache, lista


def resumo_realocacoes(cache, lista):
    anos = defaultdict(lambda: {"n": 0, "lidas": 0, "conferidas": 0, "valor": 0.0, "por_tipo": defaultdict(lambda: [0, 0.0]),
                                "meses": defaultdict(float), "elem": defaultdict(lambda: [0.0, 0.0]), "orgaos": defaultdict(lambda: [0.0, 0.0])})
    itens = []
    for a in lista:
        d = cache.get(str(a["id"]))
        if not d or not d.get("valor"):
            continue
        A = anos[a["data"][:4]]
        A["n"] += 1
        A["lidas"] += 1
        A["valor"] += d["valor"]
        A["meses"][a["data"][5:7]] += d["valor"]
        ok = d["para"] and d["de"] and abs(sum(x[3] for x in d["para"]) - d["valor"]) < 1 and abs(sum(x[3] for x in d["de"]) - d["valor"]) < 1
        if not ok:
            itens.append({"id": a["id"], "d": a["data"], "num": d["num"], "v": round(d["valor"], 2), "tipo": "nao_conferida", "mov": []})
            continue
        A["conferidas"] += 1

        def soma(ls, chave):
            r = defaultdict(float)
            for x in ls:
                r[chave(x)] += x[3]
            return {k: round(v, 2) for k, v in r.items()}
        muda_elem = soma(d["para"], lambda x: x[2][:4] + x[2][7:]) != soma(d["de"], lambda x: x[2][:4] + x[2][7:])
        muda_mod = soma(d["para"], lambda x: x[2][4:6]) != soma(d["de"], lambda x: x[2][4:6])
        tipo = "elemento" if muda_elem else "modalidade" if muda_mod else "outro"
        A["por_tipo"][tipo][0] += 1
        A["por_tipo"][tipo][1] += d["valor"]
        for x in d["para"]:
            A["elem"][x[2][7:]][0] += x[3]
            A["orgaos"][x[0]][0] += x[3]
        for x in d["de"]:
            A["elem"][x[2][7:]][1] += x[3]
            A["orgaos"][x[0]][1] += x[3]
        # o que mudou, em linguagem simples: "de" e "para" pelo elemento (ou modalidade) de despesa
        def rotulo(x):
            e = ELEMENTOS.get(x[2][7:], "elemento " + x[2][7:])
            return e if tipo != "modalidade" else f"{e} ({MODALIDADES.get(x[2][4:6], 'modalidade ' + x[2][4:6])})"
        mov_de, mov_para = soma(d["de"], rotulo), soma(d["para"], rotulo)
        itens.append({"id": a["id"], "d": a["data"], "num": d["num"], "v": round(d["valor"], 2), "tipo": tipo,
                      "orgaos": sorted({x[0] for x in d["para"] + d["de"]})[:4],
                      "acoes": sorted({x[1] for x in d["para"]})[:3],
                      "de": sorted(([k, v] for k, v in mov_de.items() if mov_para.get(k, 0) < v - 0.5), key=lambda x: -x[1])[:4],
                      "para": sorted(([k, v] for k, v in mov_para.items() if mov_de.get(k, 0) < v - 0.5), key=lambda x: -x[1])[:4]})
    saida = {}
    for ano, A in sorted(anos.items()):
        elem = [{"cod": k, "nome": ELEMENTOS.get(k, "Elemento " + k), "ganhou": round(g, 2), "perdeu": round(p, 2)}
                for k, (g, p) in A["elem"].items() if abs(g - p) > 1]
        elem.sort(key=lambda e: -abs(e["ganhou"] - e["perdeu"]))
        org = [{"orgao": k, "ganhou": round(g, 2), "perdeu": round(p, 2)} for k, (g, p) in A["orgaos"].items() if abs(g - p) > 1]
        org.sort(key=lambda e: -abs(e["ganhou"] - e["perdeu"]))
        saida[ano] = {"n": A["n"], "conferidas": A["conferidas"], "valor": round(A["valor"], 2),
                      "por_tipo": {k: [v[0], round(v[1], 2)] for k, v in A["por_tipo"].items()},
                      "meses": [[m, round(v, 2)] for m, v in sorted(A["meses"].items())],
                      "elementos": elem[:16], "orgaos": org[:16]}
    return {"total": len(lista), "lidas": sum(1 for a in lista if str(a["id"]) in cache), "anos": saida,
            "maiores": sorted(itens, key=lambda x: -x["v"])[:60], "recentes": sorted(itens, key=lambda x: (x["d"], x["id"]), reverse=True)[:30]}


# ---------------- orçamento por área (Siconfi) ----------------
def orcamento_por_funcao(ano):
    for bim in range(6, 0, -1):
        try:
            r = requests.get(SICONFI, params={"an_exercicio": ano, "nr_periodo": bim, "co_tipo_demonstrativo": "RREO",
                                              "no_anexo": "RREO-Anexo 02", "id_ente": 3136702},
                             headers={"User-Agent": UA}, timeout=120)
            it = r.json().get("items", []) if r.status_code == 200 else []
        except (requests.RequestException, ValueError):
            it = []
        if it:
            break
        time.sleep(1)
    else:
        return None
    f = {}
    total = {}
    for x in it:
        conta, col = (x.get("conta") or "").strip(), sa(x.get("coluna"))
        if col.startswith("dotacao inicial"):
            k = "ini"
        elif col.startswith("dotacao atualizada"):
            k = "atu"
        else:
            continue
        if conta in FUNCOES:
            f.setdefault(conta, {})[k] = x.get("valor")  # a primeira ocorrência é a do orçamento fiscal
        elif conta.startswith("DESPESAS (EXCETO INTRA") and k not in total:
            total[k] = x.get("valor")
    areas = [{"area": n, "ini": v.get("ini") or 0, "atu": v.get("atu") or 0} for n, v in f.items() if (v.get("ini") or v.get("atu"))]
    areas.sort(key=lambda a: -abs(a["atu"] - a["ini"]))
    return {"ano": ano, "ate_mes": bim * 2, "total": total, "areas": areas}


# ---------------- resumo para o site ----------------
def gerar(cache, lista, realoc=None):
    anos = defaultdict(lambda: {"n": 0, "lidos": 0, "conferidos": 0, "valor": 0.0, "por_tipo": defaultdict(lambda: [0, 0.0]), "fontes": defaultdict(float),
                                "ganhou": defaultdict(float), "perdeu": defaultdict(float), "meses": defaultdict(float)})
    decretos = []
    for a in lista:
        d = cache.get(str(a["id"]))
        if not d:  # ainda não lido: usa o valor que aparece no resumo do ato
            m = re.search(r"R\$\s?([\d\.]+,\d{2})", a.get("texto") or "")
            t = sa(a.get("texto"))
            n = re.search(r"DECRETO N[º°o]\s*([\d\.]+)", a.get("texto") or "")
            d = {"valor": num(m.group(1)) if m else None, "para": [], "de": [], "fontes": None, "num": n.group(1) if n else "",
                 "tipo": "extraordinario" if "extraordinario" in t else "especial" if "credito especial" in t else "suplementar"}
        if not d.get("valor"):
            continue
        ano = a["data"][:4]
        A = anos[ano]
        A["n"] += 1
        A["valor"] += d["valor"]
        A["por_tipo"][d["tipo"]][0] += 1
        A["por_tipo"][d["tipo"]][1] += d["valor"]
        A["meses"][a["data"][5:7]] += d["valor"]
        if d["fontes"] is not None:  # só decretos já lidos por inteiro
            A["lidos"] += 1
            for f in d["fontes"] or ["Não identificada no texto"]:
                A["fontes"][f] += d["valor"] / max(1, len(d["fontes"]))
        # só usa o "de onde" e o "para onde" quando a soma das linhas bate com o valor do decreto
        ok_para = abs(sum(v for _, v, _ in d["para"]) - d["valor"]) < 1
        ok_de = not d["de"] or abs(sum(v for _, v, _ in d["de"]) - d["valor"]) < 1
        if ok_para and ok_de:
            A["conferidos"] += 1
            for nome, v, _ in d["para"]:
                A["ganhou"][nome] += v
            for nome, v, _ in d["de"]:
                A["perdeu"][nome] += v
        else:
            d = {**d, "para": [], "de": []}
        decretos.append({"id": a["id"], "d": a["data"], "num": d.get("num"), "tipo": d["tipo"], "v": round(d["valor"], 2),
                         "para": [[n, round(v, 2)] for n, v, _ in d["para"]][:6], "de": [[n, round(v, 2)] for n, v, _ in d["de"]][:6],
                         "fontes": d["fontes"] or []})
    saida_anos = {}
    for ano, A in sorted(anos.items()):
        orgaos = set(A["ganhou"]) | set(A["perdeu"])
        saldo = sorted(({"orgao": o, "ganhou": round(A["ganhou"].get(o, 0), 2), "perdeu": round(A["perdeu"].get(o, 0), 2)} for o in orgaos),
                       key=lambda x: -(x["ganhou"] - x["perdeu"]))
        saida_anos[ano] = {"n": A["n"], "lidos": A["lidos"], "conferidos": A["conferidos"], "valor": round(A["valor"], 2),
                           "por_tipo": {k: [v[0], round(v[1], 2)] for k, v in A["por_tipo"].items()},
                           "fontes": sorted(([k, round(v, 2)] for k, v in A["fontes"].items()), key=lambda x: -x[1]),
                           "meses": [[m, round(v, 2)] for m, v in sorted(A["meses"].items())],
                           "orgaos": saldo}
    hoje = dt.date.today()
    orc = [o for o in (orcamento_por_funcao(hoje.year), orcamento_por_funcao(hoje.year - 1)) if o]
    lidos = sum(1 for a in lista if str(a["id"]) in cache)
    saida = {"atualizado": dt.datetime.now(dt.timezone(dt.timedelta(hours=-3))).strftime("%d/%m/%Y %H:%M"),
             "link_ato": LINK, "decretos_total": len(lista), "decretos_lidos": lidos,
             "anos": saida_anos, "orcamento": orc,
             "maiores": sorted(decretos, key=lambda x: -x["v"])[:60],
             "recentes": sorted(decretos, key=lambda x: x["d"], reverse=True)[:30]}
    if realoc:
        saida["realocacoes"] = resumo_realocacoes(*realoc)
        for ano, R in saida["realocacoes"]["anos"].items():
            print(f"Realocações {ano}: {R['n']} portarias, R$ {R['valor'] / 1e6:.1f} mi; por tipo {R['por_tipo']}")
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for ano, A in saida_anos.items():
        print(f"Créditos {ano}: {A['n']} decretos, R$ {A['valor'] / 1e6:.1f} mi; fontes {A['fontes'][:3]}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--minutos", type=float, default=12)
    ap.add_argument("--amostra", type=int)
    args = ap.parse_args()
    ini = time.time()
    cache, lista = coletar(args.minutos, args.amostra)
    erratas = coletar_erratas(max(3.0, args.minutos - (time.time() - ini) / 60), cache)
    lista, cache, revogados = valer(cache, lista, erratas)
    print(f"Créditos que valem hoje: {len(lista)} decretos (fora os revogados: {', '.join(sorted(revogados)) or 'nenhum'})")
    try:
        realoc = coletar_realocacoes(max(1.0, args.minutos - (time.time() - ini) / 60))
    except Exception as e:  # as portarias são um extra: se falharem, os decretos saem do mesmo jeito
        print("Realocações: erro", e, file=sys.stderr)
        realoc = None
    gerar(cache, lista, realoc)


if __name__ == "__main__":
    main()
