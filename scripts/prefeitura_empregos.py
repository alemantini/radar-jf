"""Empregos com carteira assinada em Juiz de Fora (Novo CAGED, Ministério do Trabalho).

Fonte: microdados do Novo CAGED organizados pela Base dos Dados no Google BigQuery
(tabela basedosdados.br_me_caged.microdados_movimentacao, município 3136702).

Os microdados da Base dos Dados chegam com atraso de meses. Para os meses recentes, o script lê a
planilha oficial do mês ("3-tabelas_<Mês> de <Ano>.xlsx", pasta pública "Tabelas" do Ministério do
Trabalho no Google Drive, ligada na página do Novo CAGED em gov.br): Tabela 8, série mensal por
município, sem ajustes, que bate com a soma dos microdados.

A consulta ao BigQuery precisa de um projeto do Google Cloud com login. Por isso nada disso roda no
robô diário: roda à mão e grava data/prefeitura/empregos.json, que o robô só copia para o site.

Uso:
  python scripts/prefeitura_empregos.py --projeto ID_DO_PROJETO [--xlsx planilha.xlsx]
  python scripts/prefeitura_empregos.py --csv PASTA [--xlsx planilha.xlsx]
"""
import argparse
import csv
import datetime as dt
import json
import subprocess
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "data" / "prefeitura" / "empregos.json"
TABELA = "`basedosdados.br_me_caged.microdados_movimentacao`"
MUN = "3136702"
SETORES_ATE = None  # último mês com setores nos microdados, ex.: "2026-04" (preenchido em main)
SECOES = {
    "A": "Agropecuária", "B": "Mineração", "C": "Indústria", "D": "Energia elétrica e gás", "E": "Água, esgoto e lixo",
    "F": "Construção", "G": "Comércio", "H": "Transporte e armazenagem", "I": "Hotéis, bares e restaurantes",
    "J": "Informação e comunicação", "K": "Bancos e seguros", "L": "Imobiliárias", "M": "Serviços profissionais e técnicos",
    "N": "Serviços administrativos (terceirização, limpeza, vigilância)", "O": "Administração pública",
    "P": "Educação", "Q": "Saúde e assistência social", "R": "Cultura, esporte e lazer", "S": "Outros serviços",
    "T": "Serviços domésticos", "U": "Organismos internacionais",
}
SQL_MENSAL = f"""SELECT ano, mes, SUM(saldo_movimentacao) saldo, COUNTIF(saldo_movimentacao=1) admissoes,
  COUNTIF(saldo_movimentacao=-1) desligamentos FROM {TABELA} WHERE id_municipio='{MUN}' GROUP BY 1,2 ORDER BY 1,2"""
SQL_SETORES = f"""SELECT ano, cnae_2_secao secao, SUM(saldo_movimentacao) saldo, COUNTIF(saldo_movimentacao=1) adm,
  ROUND(AVG(IF(saldo_movimentacao=1 AND salario_mensal BETWEEN 300 AND 100000, salario_mensal, NULL)),0) sal_adm
  FROM {TABELA} WHERE id_municipio='{MUN}' AND ano>=2024 GROUP BY 1,2 ORDER BY 1,3"""
SQL_SALARIO = f"""SELECT ano, ROUND(AVG(IF(saldo_movimentacao=1 AND salario_mensal BETWEEN 300 AND 100000, salario_mensal, NULL)),0) sal_adm
  FROM {TABELA} WHERE id_municipio='{MUN}' GROUP BY 1 ORDER BY 1"""


def bq(projeto, sql):
    r = subprocess.run(["bq", f"--project_id={projeto}", "query", "--use_legacy_sql=false", "--format=csv", "--max_rows=5000", sql],
                       capture_output=True, text=True, check=True)
    return list(csv.DictReader(r.stdout.strip().splitlines()))


def ler_csv(pasta, nome):
    with open(Path(pasta) / nome, encoding="utf-8") as f:
        return list(csv.DictReader(f))


COMPARAR = {"313670": "Juiz de Fora", "317020": "Uberlândia", "310620": "Belo Horizonte", "311860": "Contagem",
            "310670": "Betim", "314330": "Montes Claros", "317010": "Uberaba", "312770": "Governador Valadares",
            "313130": "Ipatinga", "316720": "Sete Lagoas"}
MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]


def ler_planilha(caminho):
    """Série mensal de JF e acumulado do ano das cidades comparadas (Tabela 8, sem ajustes)."""
    import openpyxl
    ws = openpyxl.load_workbook(caminho, read_only=True, data_only=True)["Tabela 8"]
    hdr = sub = None
    linhas = {}
    for i, r in enumerate(ws.iter_rows(values_only=True)):
        if i == 4:
            hdr = list(r)
        elif i == 5:
            sub = list(r)
        elif i > 5 and r[2] is not None and str(r[2]).strip()[:6] in COMPARAR:
            linhas[str(r[2]).strip()[:6]] = r
    cols, cur = [], None
    for h, s_ in zip(hdr, sub):
        cur = str(h).strip() if h else cur
        cols.append((cur, str(s_).strip() if s_ else None))
    mensal, cidades = {}, []
    for cod, r in linhas.items():
        d = defaultdict(dict)
        acum = {}
        for (h, s_), v in zip(cols, r):
            if not h or not s_:
                continue
            p = h.split("/")
            if len(p) == 2 and p[0] in MESES and p[1].isdigit():
                d[(int(p[1]), MESES.index(p[0]) + 1)][s_] = v
            elif h.startswith("Acumulado do Ano"):
                acum[s_] = v
        ult = max(d)
        if cod == "313670":
            mensal = [{"ano": a, "mes": m, "saldo": int(v["Saldos"]), "adm": int(v["Admissões"]), "desl": int(v["Desligamentos"]),
                       "estoque": int(v["Estoque"]) if isinstance(v.get("Estoque"), (int, float)) else None} for (a, m), v in sorted(d.items())]
        cidades.append({"cod": cod, "nome": COMPARAR[cod], "saldo": int(acum.get("Saldos") or 0),
                        "pct": round(float(acum.get("Variação Relativa (%)") or 0), 2), "estoque": int(d[ult].get("Estoque") or 0)})
    return mensal, sorted(cidades, key=lambda c: -c["pct"])


def montar(mensal, setores, salario, planilha=None):
    if planilha:  # a série oficial substitui a dos microdados (é a mesma conta, com os meses mais novos)
        mensal = [{"ano": m["ano"], "mes": m["mes"], "admissoes": m["adm"], "desligamentos": m["desl"], "saldo": m["saldo"]} for m in planilha[0]]
    mensal = [{"ano": int(m["ano"]), "mes": int(m["mes"]), "saldo": int(m["saldo"]), "adm": int(m["admissoes"]), "desl": int(m["desligamentos"])} for m in mensal]
    ult = max((m["ano"], m["mes"]) for m in mensal)
    anos = {}
    for m in mensal:
        A = anos.setdefault(m["ano"], {"ano": m["ano"], "saldo": 0, "adm": 0, "desl": 0, "meses": 0})
        A["saldo"] += m["saldo"]
        A["adm"] += m["adm"]
        A["desl"] += m["desl"]
        A["meses"] += 1
    sal = {int(s["ano"]): float(s["sal_adm"]) for s in salario if s.get("sal_adm")}
    for a in anos.values():
        a["sal_adm"] = sal.get(a["ano"])
    # mesmo período do ano mais recente (jan até o último mês com dado), ano a ano
    mesmo = [{"ano": a, "saldo": sum(m["saldo"] for m in mensal if m["ano"] == a and m["mes"] <= ult[1])} for a in sorted(anos)]
    set_ano = {}
    for s in setores:
        set_ano.setdefault(s["ano"], []).append({"secao": s["secao"], "nome": SECOES.get(s["secao"], s["secao"]), "saldo": int(s["saldo"]),
                                                 "adm": int(s["adm"]), "sal_adm": float(s["sal_adm"]) if s.get("sal_adm") else None})
    set_ate = max((int(s["ano"]) for s in setores), default=None)
    return {"atualizado": dt.date.today().isoformat(), "ate": f"{ult[0]}-{ult[1]:02d}", "municipio": MUN,
            "cidades": planilha[1] if planilha else [], "estoque": (planilha[0][-1].get("estoque") if planilha else None),
            "setores_ate": SETORES_ATE or (f"{set_ate}" if set_ate else None),
            "anual": [anos[a] for a in sorted(anos)], "mesmo_periodo": mesmo, "mensal": mensal,
            "setores": {a: sorted(v, key=lambda x: x["saldo"]) for a, v in set_ano.items()}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--projeto")
    ap.add_argument("--csv")
    ap.add_argument("--xlsx")
    args = ap.parse_args()
    if args.projeto:
        mensal, setores, salario = bq(args.projeto, SQL_MENSAL), bq(args.projeto, SQL_SETORES), bq(args.projeto, SQL_SALARIO)
    else:
        mensal, setores = ler_csv(args.csv, "jf_mensal.csv"), ler_csv(args.csv, "jf_setores.csv")
        salario = ler_csv(args.csv, "jf_anual.csv")
    global SETORES_ATE
    m_micro = max((int(m["ano"]), int(m["mes"])) for m in mensal)
    SETORES_ATE = f"{m_micro[0]}-{m_micro[1]:02d}"
    D = montar(mensal, setores, salario, ler_planilha(args.xlsx) if args.xlsx else None)
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(D, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Empregos: dados até {D['ate']}; anos {[(a['ano'], a['saldo']) for a in D['anual']]}")


if __name__ == "__main__":
    main()
