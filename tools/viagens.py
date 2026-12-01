"""Monta data/prefeitura/viagens.json: quanto a Prefeitura gasta com viagens.

Duas fontes oficiais do Portal da Transparência de Juiz de Fora:
  1. Arquivos de despesas (Dados Abertos, despesas_AA.json): diárias no país e no
     exterior, passagens aéreas e hospedagens pagas, por secretaria e por fornecedor.
  2. Viagens Administrativas (Despesas Públicas > Adiantamentos e Viagens), planilhas
     mensais AAMM.xls: cargo, destino, motivo, período e valor de cada viagem.

O portal bloqueia os robôs do GitHub, então os arquivos são baixados à mão e passados
para este script:

    python3 tools/viagens.py --despesas despesas_25.json despesas_26.json --viagens pasta_com_os_xls

Privacidade: diária é paga a pessoa física, então o site nunca mostra nome, CPF nem o
histórico desses empenhos (o histórico traz número de cartão). Das Viagens
Administrativas saem cargo, unidade, destino, motivo, período e valor; o nome só aparece
para agentes políticos (prefeita, vice e secretários municipais), por decisão da
Alessandra em 30/11/2026. Os demais servidores ficam sem nome.
Câmara Municipal fica de fora (tem página própria). Transporte de pacientes
(locomoção terrestre da Saúde) também fica de fora: não é viagem de servidor.
"""
import argparse
import datetime as dt
import glob
import json
import os
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

SAIDA = Path(__file__).resolve().parent.parent / "data" / "prefeitura" / "viagens.json"

TIPOS = {  # subelemento -> tipo; o histórico confirma (o arquivo oficial já trouxe aluguel lançado como diária)
    "33901401": "diarias_pais",
    "33901402": "diarias_exterior",
    "33903301": "passagens",
    "33903963": "hospedagem",
}
CONFIRMA = {
    "diarias_pais": r"diari|viage",
    "diarias_exterior": r"diari|viage|exterior|internac|pronto pa",
    "passagens": r"passage|aere|viage|agenciamento|locomoc|missao",
    "hospedagem": r"hosped|hotel|viage|agenciamento|missao",
}
NOMES = {  # nomes que o arquivo oficial corta
    "fundo municipal de saude": "Secretaria de Saúde",
    "fundo municipal do consumidor": "Procon (Fundo Municipal do Consumidor)",
    "agencia de protecao e defesa do consumidor": "Procon",
    "sec desenv sustent": "Secretaria de Desenvolvimento Sustentável, Inclusivo, Inovação e Competitividade (SEDIC)",
    "sec de desenvolvi. urbano": "Secretaria de Desenvolvimento Urbano com Participação Popular (SEDUPP)",
    "secretaria de licitacoes e contratos": "Secretaria de Licitações e Contratos",
    "secretaria de transporte e transito": "Secretaria de Transporte e Trânsito",
    "secretaria de comunicacao publica": "Secretaria de Comunicação Pública",
    "fundacao cultural alfredo ferreira lage": "Funalfa",
    "juiz de fora previdencia": "JFPrev",
    "fundo municipal de assistencia social": "Secretaria de Assistência Social",
    "secretaria de educacao": "Secretaria de Educação",
    "secretaria de esporte e lazer": "Secretaria de Esporte e Lazer",
    "departamento municipal de limpeza urbana": "Demlurb",
}
# Agentes políticos (prefeita, vice e secretários municipais) aparecem com nome; os demais servidores, só pelo cargo.
AGENTE_POLITICO = re.compile(r"^(prefeit|vice-?prefeit|secretari[oa]\b)")
MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto",
         "setembro", "outubro", "novembro", "dezembro"]


def chave(t):
    t = str(t or "")
    if "Ã" in t or "Â" in t:
        try:
            t = t.encode("cp1252", "ignore").decode("utf-8", "ignore") or t
        except Exception:
            pass
    return "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn").lower()


def conserta(t):
    t = re.sub(r"\s+", " ", str(t or "")).strip()
    if "Ã" in t or "Â" in t:
        try:
            b = b"".join(ch.encode("cp1252") if ch not in "\x81\x8d\x8f\x90\x9d" else ch.encode("latin-1") for ch in t)
            return b.decode("utf-8")
        except (UnicodeEncodeError, UnicodeDecodeError):
            pass
    return t


def num(x):
    try:
        return float(str(x).replace(",", "").strip() or 0)
    except ValueError:
        return 0.0


def data_iso(s):
    try:
        return dt.datetime.strptime(s.strip(), "%m/%d/%y").date().isoformat()
    except Exception:
        return ""


def secretaria(s):
    s = conserta(s).title()
    s0 = chave(s)
    for a, b in NOMES.items():
        if s0.startswith(a):
            return b
    for a, b in ((" De ", " de "), (" Da ", " da "), (" Do ", " do "), (" E ", " e "), (" Das ", " das "), (" Dos ", " dos ")):
        s = s.replace(a, b)
    for a, b in NOMES.items():
        if s.lower().startswith(a):
            return b
    return s.replace("Jfprev", "JFPrev").replace("Sec ", "Secretaria ").replace("Sec. ", "Secretaria ")


def despesas(arquivos):
    anos = {}
    for arq in arquivos:
        linhas = json.loads(Path(arq).read_text(encoding="utf-8"))
        ano = str(linhas[0]["ano"])[:4]
        tot = defaultdict(float)
        sec = defaultdict(lambda: defaultdict(float))
        forn = defaultdict(lambda: {"nome": "", "cnpj": "", "pago": 0.0, "tipos": defaultdict(float)})
        exterior = defaultdict(lambda: {"pago": 0.0, "datas": set(), "motivo": ""})
        ate = ""
        # agrupa por empenho para confirmar o tipo pelo conjunto dos históricos
        ne = defaultdict(list)
        for r in linhas:
            liq = data_iso(r.get("data da liquidacao") or "")
            ate = max(ate, liq)
            sub = str(r.get("natureza de despesa com subelemento") or "")
            tp = TIPOS.get(sub)
            if not tp or "CAMARA MUNICIPAL" in str(r.get("unidade orcamentaria")):
                continue
            ne[(r["unidade orcamentaria"], r.get("nº do empenho"), r.get("cpf/cnpj"), tp)].append(r)
        for (u, nempenho, doc, tp), rs in ne.items():
            textos = chave(" ".join(str(r.get("historico") or "") for r in rs))
            if not re.search(CONFIRMA[tp], textos):
                continue
            pago = sum(num(r.get("pago")) for r in rs)
            if abs(pago) < 0.005:
                continue
            tot[tp] += pago
            sec[secretaria(u)][tp] += pago
            doc = re.sub(r"\D", "", str(doc or ""))
            if len(doc) == 14:  # empresa
                f = forn[doc]
                f["nome"] = conserta(rs[0].get("nome do credor"))
                f["cnpj"] = doc
                f["pago"] += pago
                f["tipos"][tp] += pago
            if tp == "diarias_exterior":
                motivo = ""
                if re.search(r"hunan|cidade irma|sas ?e sedic|sas / sedic", textos):
                    motivo = "Cidades irmãs de Hunan (China), demanda da SAS e da SEDIC"
                elif "holanda" in textos:
                    motivo = "Holanda, programação da Frente Nacional de Prefeitos"
                elif "china" in textos:
                    motivo = "China"
                elif re.search(r"colombia|bogota", textos):
                    motivo = "Colômbia"
                x = exterior[(secretaria(u), nempenho)]
                x["pago"] += pago
                x["datas"].update(data_iso(r.get("data do empenho") or "") for r in rs)
                x["motivo"] = x["motivo"] or motivo
        total = sum(tot.values())
        anos[ano] = {
            "ate": ate,
            "total": round(total, 2),
            "tipos": {k: round(v, 2) for k, v in tot.items()},
            "secretarias": sorted(([s, round(sum(v.values()), 2), {k: round(x, 2) for k, x in v.items()}] for s, v in sec.items()), key=lambda z: -z[1]),
            "fornecedores": sorted(([f["nome"], f["cnpj"], round(f["pago"], 2), {k: round(x, 2) for k, x in f["tipos"].items()}] for f in forn.values() if f["pago"] > 0.5), key=lambda z: -z[2]),
            "exterior": sorted(([min(d for d in x["datas"] if d) if any(x["datas"]) else "", s, round(x["pago"], 2), x["motivo"]] for (s, _n), x in exterior.items() if x["pago"] > 0.5), key=lambda z: z[0]),
        }
        print(f"Viagens {ano}: R$ {total:,.2f} pagos até {ate}", {k: round(v) for k, v in tot.items()})
    return anos


def viagens_adm(pasta):
    import xlrd
    linhas, meses = [], []
    for f in sorted(glob.glob(os.path.join(pasta, "*.xls"))):
        ym = os.path.basename(f)[:4]
        mes = f"20{ym[:2]}-{ym[2:]}"
        meses.append(mes)
        for s in xlrd.open_workbook(f).sheets():
            hdr, unidade = False, ""
            for r in range(s.nrows):
                v = [str(c.value).strip() for c in s.row(r)]
                if v and v[0] == "Nº" and "Favorecido" in v:
                    hdr = True
                    continue
                if not hdr or len(v) < 13 or not v[2] or v[2].lower().startswith("total"):
                    continue
                unidade = v[1] or unidade
                per = v[6]
                if re.fullmatch(r"\d{5}(\.0)?", per):  # data gravada como número do Excel
                    per = (dt.date(1899, 12, 30) + dt.timedelta(days=int(float(per)))).strftime("%d/%m/%Y")
                destino = re.sub(r"\s+", " ", v[5]).replace("Porto Alegre/RJ", "Porto Alegre/RS")
                cargo = re.sub(r"\s+", " ", v[3])
                nome = re.sub(r"\s+", " ", v[2]).strip()
                linhas.append({"mes": mes, "unidade": unidade, "cargo": cargo,
                               "nome": nome if AGENTE_POLITICO.search(chave(cargo)) else "",
                               "pessoa": chave(re.sub(r"\s+", " ", v[2])).replace("junior", "jr"),
                               "destino": destino, "motivo": re.sub(r"\s+", " ", v[4]), "periodo": per,
                               "diarias": num(v[7]), "total": num(v[12])})
    # quem mais viaja: por pessoa (só para agrupar), mostrado por cargo e unidade, sem nome
    pes = defaultdict(lambda: {"viagens": 0, "diarias": 0.0, "total": 0.0, "cargo": "", "unidade": "", "nome": "", "destinos": defaultdict(int)})
    dest = defaultdict(lambda: [0, 0.0])
    for l in linhas:
        p = pes[l["pessoa"]]
        p["viagens"] += 1; p["diarias"] += l["diarias"]; p["total"] += l["total"]
        p["cargo"] = p["cargo"] or l["cargo"]; p["unidade"] = p["unidade"] or l["unidade"]; p["nome"] = p["nome"] or l["nome"]
        p["destinos"][l["destino"]] += 1
        dest[l["destino"]][0] += 1; dest[l["destino"]][1] += l["total"]
    mais = sorted(pes.values(), key=lambda p: -p["diarias"])[:15]
    ao_aeroporto = sum(1 for l in linhas if l["destino"].startswith("Rio de Janeiro") and re.search(r"conduzir|aeroporto", chave(l["motivo"])))
    por_ano = defaultdict(float)
    for l in linhas:
        por_ano[l["mes"][:4]] += l["total"]
    internacionais = [l for l in linhas if not re.search(r"/[A-Z]{2}\b", l["destino"]) or re.search(r"holanda|colombia|china", chave(l["destino"]))]
    return {
        "meses": [meses[0], meses[-1]] if meses else [],
        "lancamentos": len(linhas),
        "pessoas": len(pes),
        "total": round(sum(l["total"] for l in linhas), 2),
        "por_ano": {k: round(v, 2) for k, v in por_ano.items()},
        "ao_aeroporto_rio": ao_aeroporto,
        "destinos": sorted(([d, n, round(t, 2)] for d, (n, t) in dest.items()), key=lambda z: -z[1])[:20],
        "mais_viajam": [[p["cargo"], p["unidade"], p["viagens"], round(p["diarias"], 2), round(p["total"], 2),
                         ", ".join(d for d, _ in sorted(p["destinos"].items(), key=lambda kv: -kv[1])[:4]), p["nome"]] for p in mais],
        "internacionais": [[l["periodo"], l["cargo"], l["unidade"], l["destino"], l["motivo"], l["diarias"], round(l["total"], 2), l["nome"]] for l in internacionais],
        "maiores": [[l["periodo"], l["cargo"], l["unidade"], l["destino"], l["motivo"], l["diarias"], round(l["total"], 2), l["nome"]]
                    for l in sorted(linhas, key=lambda l: -l["total"])[:12]],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--despesas", nargs="+", required=True)
    ap.add_argument("--viagens", required=True)
    a = ap.parse_args()
    saida = {
        "atualizado": dt.datetime.now(dt.timezone(dt.timedelta(hours=-3))).strftime("%d/%m/%Y"),
        "despesas": despesas(a.despesas),
        "viagens_adm": viagens_adm(a.viagens),
        "casos": json.loads((Path(__file__).resolve().parent.parent / "data" / "manual" / "viagens_casos.json").read_text(encoding="utf-8")),
    }
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(saida, ensure_ascii=False, indent=1), encoding="utf-8")
    print("salvo em", SAIDA)


if __name__ == "__main__":
    main()
