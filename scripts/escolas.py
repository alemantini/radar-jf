"""Ranking das escolas de Juiz de Fora (data/prefeitura/escolas.json), só com arquivos oficiais do Inep.

Não roda no robô: o Ideb sai a cada dois anos e o Enem uma vez por ano. Uso:

  python scripts/escolas.py --ideb PASTA --enem jf.csv --inse INSE_2023_escolas.xlsx --censo PASTA

--ideb   pasta com divulgacao_<etapa>_escolas_2025.xlsx (três) e divulgacao_<etapa>_municipios_2025.xlsx (duas)
--enem   linhas de Juiz de Fora (CO_MUNICIPIO_ESC = 3136702) do RESULTADOS_2025.csv
--censo  pasta com mg_Escola.json e mg_Matricula.json (linhas de MG do Censo Escolar 2025)
"""
import argparse
import csv
import json
import re
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MUNICIPIO = 3136702
MINIMO_ENEM = 10
REDE = {"1": "federal", "2": "estadual", "3": "municipal", "4": "particular"}
ETAPAS = {"ai": ("anos_iniciais", "QT_MAT_FUND_AI_5"), "af": ("anos_finais", "QT_MAT_FUND_AF_9"), "em": ("ensino_medio", "QT_MAT_MED_3")}
PROVAS = ["NU_NOTA_CN", "NU_NOTA_CH", "NU_NOTA_LC", "NU_NOTA_MT", "NU_NOTA_REDACAO"]

ACENTOS = dict(p.split("=") for p in """COLEGIO=Colégio APLICACAO=Aplicação JOAO=João JESUITAS=Jesuítas EDUCACAO=Educação ANTONIO=Antônio
JOSE=José MANUEL=Manuel EMILIO=Emílio VILACA=Vilaça MAGALHAES=Magalhães PROCOPIO=Procópio CANDIDO=Cândido EUTROPIO=Eutrópio
SEBASTIAO=Sebastião TEODORICO=Teodorico ALVARO=Álvaro ARAUJO=Araújo AMELIA=Amélia ARLLETE=Arllete AUREA=Áurea CECILIA=Cecília
ALENCAR=Alencar CASSIO=Cássio REBOUCAS=Rebouças ANDRE=André FERNAO=Fernão GONCALVES=Gonçalves GUIMARAES=Guimarães BRANDAO=Brandão
MARILIA=Marília PROFª=Profª NUBIA=Núbia CANDIDA=Cândida SAO=São UNIAO=União BETANIA=Betânia INACIO=Inácio FUNDACAO=Fundação
ESTEVAO=Estêvão DOUTOR=Doutor MEDIO=Médio JERONIMO=Jerônimo ALADIA=Aládia PIO=Pio XII=XII XXIII=XXIII PMMG=PMMG CAIC=CAIC SESI=Sesi""".split())
MINUSCULAS = {"DE", "DA", "DO", "DOS", "DAS", "E"}
TROCAS = {  # nomes oficiais longos ou abreviados, só para ficar legível
    31067873: "IF Sudeste MG, Campus Juiz de Fora",
    31317101: "Colégio Apogeu",
    31356816: "Colégio Apogeu, Unidade II",
    31256285: "Colégio Apogeu, Unidade III",
    31306266: "Colégio Conexão Kids",
    31310735: "Colégio Conexão",
    31074292: "Colégio Pio XII",
}
# bairros da lista de escolas participantes do projeto Aprender em Rede (UFJF), só da rede municipal
BAIRROS = dict(p.split("=") for p in """DR ADHEMAR REZENDE DE ANDRADE=São Pedro|ALVARO LINS=São Judas Tadeu|AMELIA MASCARENHAS=São Bernardo|ENG DR ANDRE REBOUCAS=Milho Branco|DR ANTONINO LESSA=Santa Efigênia
ANTONIO CARLOS FAGUNDES=Francisco Bernardino|ANTONIO FAUSTINO DA SILVA=Três Moinhos|ARLLETE BASTOS DE MAGALHAES=Grama|PROF AUGUSTO GOTARDELO=Caiçaras|AUREA BICALHO=Linhares
PROFª AUREA NARDELLI=Vila Esperança II|BELA AURORA=Ipiranga|BELMIRA DUARTE DIAS=JK|CAMILO GUEDES=Rosário de Minas|CARLOS AUGUSTO DE ASSIS=Barreira do Triunfo|CARLOS DRUMMOND DE ANDRADE=Nova Era
CAROLINA DE ASSIS=Floresta|DR CASSIO VIEIRA MARQUES=Vila Montanhesa|CECILIA MEIRELES=Nova Era|CLOTILDE PEIXOTO HARGREAVES=Linhares|COSETTE DE ALENCAR=Santa Catarina|DANTE JAIME BROCHADO=Santo Antônio
PREFEITO DILERMANDO CRUZ FILHO=Vila Ideal|DOM JUSTINO JOSE DE SANT ANNA=Torreões|CORONEL EMILIO ESTEVES DOS REIS=Humaitá|FERNAO DIAS PAES=Bandeirantes|GABRIEL GONCALVES DA SILVA=Ipiranga|GEORG RODENBACH=Grama
GILBERTO DE ALENCAR=Náutico|PROFª HELENA ANTIPOFF=Centro|HENRIQUE JOSE DE SOUZA=Cidade do Sol|JOAO GUIMARAES ROSA=Bosque do Imperador|JOSE CALIL AHOUAGI=Marilândia|LIONS CENTRO=Graminha|MANUEL BANDEIRA=Nossa Senhora Aparecida
VEREADOR MARCOS FREESZ=Eldorado|MARIA CATARINA BARBOSA=Ponte Preta|MARILIA DE DIRCEU=Filgueiras|PROFª MARLENE BARROS=Linhares|MENELICK DE CARVALHO=Retiro|MURILO MENDES=Grajaú
PROFª NUBIA PEREIRA DE MAGALHAES GOMES CAIC=Santa Cruz|OLINDA DE PAULA MAGALHAES=Jardim Esperança|PROF OSCAR SCHMIDT=Santa Rita de Cássia|PE CAETANO=Torreões|PE WILSON=Igrejinha|DR PAULO JAPYASSU=Parque Guarani
DR PEDRO MARQUES=Caeté|QUILOMBO DOS PALMARES=Sagrado Coração de Jesus|VEREADOR RAYMUNDO HARGREAVES=Bom Jardim|ROCHA POMBO CAIC=Amazônia|SANTA CANDIDA=Santa Cândida|SANTA CECILIA=Santa Cecília|SANTOS DUMONT=Santos Dumont
PRESIDENTE TANCREDO NEVES=São Pedro|THEODORO FREDERICO MUSSEL=Nossa Senhora das Graças|PROFª THEREZA FALCI=Santa Luzia|UNIAO DA BETANIA=Granjas Betânia""".replace("\n", "|").split("|"))


def nome(codigo, bruto):
    if codigo in TROCAS:
        return TROCAS[codigo]
    s = re.sub(r"^(EM|EE) ", "", bruto.strip())
    s = re.sub(r"^CEM CENTRO DE EDUCACAO DE JOVENS E ADULTOS DR", "CEM DR", s).replace("S V D", "SVD").replace("SANT ANNA", "SANT'ANNA")
    fixos = {"DR": "Dr.", "DRA": "Dra.", "PE": "Padre", "PROF": "Prof.", "PROFª": "Profª", "ENG": "Eng.", "COL": "Colégio", "CEM": "CEM", "SVD": "SVD", "II": "II", "M": "M.", "SANT'ANNA": "Sant'Anna", "CESU": "Cesu", "PES": "PES"}
    out = []
    for i, w in enumerate(s.split()):
        out.append(fixos.get(w) or (w.lower() if i and w in MINUSCULAS else ACENTOS.get(w, w.capitalize())))
    pre = "E. M. " if bruto.startswith("EM ") else "E. E. " if bruto.startswith("EE ") else ""
    return pre + " ".join(out)


def num(x):
    if isinstance(x, (int, float)):
        return x
    try:
        return float(str(x).replace(",", "."))
    except ValueError:
        return None


def ler_ideb(pasta, etapa):
    from python_calamine import CalamineWorkbook
    arq = next(Path(pasta).rglob(f"divulgacao_{etapa}_escolas_2025.xlsx"))
    linhas = CalamineWorkbook.from_path(arq).get_sheet_by_index(0).to_python()
    cab = next(l for l in linhas if "VL_OBSERVADO_2025" in l)
    ix = {c: i for i, c in enumerate(cab) if c}
    for l in linhas:
        if num(l[1]) != MUNICIPIO:
            continue
        g = lambda c: num(l[ix[c]])
        ideb = g("VL_OBSERVADO_2025")
        antes = [g(c) for c in ("VL_INDICADOR_REND_2023", "VL_NOTA_MEDIA_2023", "VL_INDICADOR_REND_2025", "VL_NOTA_MEDIA_2025")]
        da, dp = partes(*antes) if ideb is not None and g("VL_OBSERVADO_2023") is not None else (None, None)
        yield int(num(l[3])), l[4], str(l[5]).lower().replace("privada", "particular"), {
            "i25": ideb, "i23": g("VL_OBSERVADO_2023"), "da": da, "dp": dp, "ap23": g("VL_APROVACAO_2023_SI_4") if da is not None else None,
            "ap": g("VL_APROVACAO_2025_SI_4"), "mt": g("VL_NOTA_MATEMATICA_2025"), "lp": g("VL_NOTA_PORTUGUES_2025"),
            # ND = participação insuficiente para divulgar (nota da planilha); traço = sem resultado
            "st": "ok" if ideb is not None else "nd" if str(l[ix["VL_NOTA_MATEMATICA_2025"]]).startswith("ND") else "sem",
        }


def partes(p0, n0, p1, n1):
    """Divide a mudança do Ideb (aprovação x prova) em duas partes que somam o total: (aprovação, prova)."""
    return round((p1 - p0) * (n0 + n1) / 2, 3), round((n1 - n0) * (p0 + p1) / 2, 3)


def ler_rede(pasta, etapa):
    """Rede municipal na planilha por município: partes da mudança desde 2023 e desde 2019."""
    from python_calamine import CalamineWorkbook
    arq = next(Path(pasta).rglob(f"divulgacao_{etapa}_municipios_2025.xlsx"))
    linhas = CalamineWorkbook.from_path(arq).get_sheet_by_index(0).to_python()
    cab = next(l for l in linhas if "VL_OBSERVADO_2025" in l)
    ix = {c: i for i, c in enumerate(cab) if c}
    l = next(l for l in linhas if num(l[1]) == MUNICIPIO and "Municipal" in l)
    g = lambda c, a: num(l[ix[f"{c}_{a}"]])
    out = {}
    for ano in (2023, 2019):
        da, dp = partes(g("VL_INDICADOR_REND", ano), g("VL_NOTA_MEDIA", ano), g("VL_INDICADOR_REND", 2025), g("VL_NOTA_MEDIA", 2025))
        ap = lambda a: num(l[ix[f"VL_APROVACAO_{a}_SI_4"]])
        out[str(ano)] = {"da": da, "dp": dp, "ap": [ap(ano), ap(2025)], "mt": [g("VL_NOTA_MATEMATICA", ano), g("VL_NOTA_MATEMATICA", 2025)], "lp": [g("VL_NOTA_PORTUGUES", ano), g("VL_NOTA_PORTUGUES", 2025)]}
    return out


def medias_enem(caminho):
    """Média simples das 5 notas de cada aluno, só de quem tem as 5; depois, média da escola."""
    notas = defaultdict(list)
    with open(caminho, encoding="utf-8") as f:
        for l in csv.DictReader(f):
            if all(l[p] not in ("", None) for p in PROVAS):
                notas[int(float(l["CO_ESCOLA"]))].append([float(l[p]) for p in PROVAS])
    out = {}
    for c, v in notas.items():
        m = [sum(x[i] for x in v) / len(v) for i in range(5)]
        out[c] = {"m": round(sum(m) / 5, 1), "q": len(v), "p": [round(x, 1) for x in m]}
    return out


def posicoes(lista, valor):
    """Do maior para o menor; notas iguais ficam na mesma posição (1, 2, 2, 4)."""
    ordem = sorted(lista, key=lambda x: -valor(x))
    pos = []
    for i, x in enumerate(ordem):
        pos.append(pos[-1] if i and valor(x) == valor(ordem[i - 1]) else i + 1)
    return list(zip(pos, ordem))


def main():
    ap = argparse.ArgumentParser()
    for a in ("ideb", "enem", "inse", "censo"):
        ap.add_argument("--" + a, required=True)
    a = ap.parse_args()
    from python_calamine import CalamineWorkbook
    ler = lambda n: {int(r["CO_ENTIDADE"]): r for r in json.loads((Path(a.censo) / n).read_text()) if r["CO_MUNICIPIO"] == str(MUNICIPIO)}
    esc, mat = ler("mg_Escola.json"), ler("mg_Matricula.json")
    linhas = CalamineWorkbook.from_path(a.inse).get_sheet_by_index(0).to_python()
    ix = {c: i for i, c in enumerate(linhas[0])}
    inse = {int(l[ix["ID_ESCOLA"]]): str(l[ix["INSE_CLASSIFICACAO"]]).replace("Nível ", "") for l in linhas[1:] if num(l[ix["CO_MUNICIPIO"]]) == MUNICIPIO}
    E = {}

    def item(c, bruto, rede):
        if c not in E:
            E[c] = {"c": c, "n": nome(c, bruto), "r": rede}
            b = BAIRROS.get(re.sub(r"^EM ", "", bruto.strip()))
            if rede == "municipal" and b:
                E[c]["b"] = b
            if inse.get(c):
                E[c]["ns"] = inse[c]
        return E[c]

    alunos = lambda c, col: int((mat.get(c) or {}).get(col) or 0)
    for k, (etapa, col) in ETAPAS.items():
        vistos = set()
        for c, bruto, rede, d in ler_ideb(a.ideb, etapa):
            vistos.add(c)
            n = alunos(c, col)
            if d["st"] == "ok" or n:  # sem aluno na série avaliada em 2025: fica fora
                item(c, bruto, rede)[k] = {x: y for x, y in {**d, "al": n}.items() if y is not None}
        for c, r in mat.items():  # escola municipal com aluno na série, mas fora da planilha do Ideb
            if c not in vistos and k != "em" and esc[c]["TP_DEPENDENCIA"] == "3" and alunos(c, col):
                item(c, esc[c]["NO_ENTIDADE"], "municipal")[k] = {"st": "sem", "al": alunos(c, col)}
    poucos = 0
    for c, d in medias_enem(a.enem).items():
        if c not in esc:
            continue
        if d["q"] < MINIMO_ENEM:
            poucos += 1
            continue
        if alunos(c, "QT_MAT_MED_3") == 0:  # só EJA (jovens e adultos): não compara com o médio regular
            continue
        item(c, esc[c]["NO_ENTIDADE"], REDE[esc[c]["TP_DEPENDENCIA"]])["en"] = {**d, "al": alunos(c, "QT_MAT_MED_3")}
    particulares = [c for c in mat if esc[c]["TP_DEPENDENCIA"] == "4" and alunos(c, "QT_MAT_MED")]
    saida = {
        "apurado_em": "28/12/2026",
        "rede_municipal": {"ai": [4.9, 5.3], "af": [4.2, 4.4]},
        "partes_rede": {k: ler_rede(a.ideb, ETAPAS[k][0]) for k in ("ai", "af")},
        "publica_brasil": {"ai": 6.1, "af": 5.0},
        "particulares_medio": len(particulares),
        "enem_abaixo_do_minimo": poucos,
        "escolas": sorted(E.values(), key=lambda x: x["n"]),
    }
    dest = RAIZ / "data" / "prefeitura" / "escolas.json"
    dest.write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(E), "escolas,", dest.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
