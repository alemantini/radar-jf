"""Empregos com carteira assinada em Juiz de Fora (Novo CAGED, Ministério do Trabalho).

Fonte: microdados do Novo CAGED organizados pela Base dos Dados no Google BigQuery
(tabela basedosdados.br_me_caged.microdados_movimentacao, município 3136702).

A consulta precisa de um projeto do Google Cloud com login. Por isso ela NÃO roda no robô diário:
roda à mão, quando há credencial, e grava data/prefeitura/empregos.json, que o robô só copia para o site.

Uso:
  python scripts/prefeitura_empregos.py --projeto ID_DO_PROJETO   (consulta o BigQuery com o bq)
  python scripts/prefeitura_empregos.py --csv PASTA               (usa CSVs já baixados: jf_mensal.csv, jf_setores.csv)
"""
import argparse
import csv
import datetime as dt
import json
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "data" / "prefeitura" / "empregos.json"
TABELA = "`basedosdados.br_me_caged.microdados_movimentacao`"
MUN = "3136702"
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


def montar(mensal, setores, salario):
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
    return {"atualizado": dt.date.today().isoformat(), "ate": f"{ult[0]}-{ult[1]:02d}", "municipio": MUN,
            "anual": [anos[a] for a in sorted(anos)], "mesmo_periodo": mesmo, "mensal": mensal,
            "setores": {a: sorted(v, key=lambda x: x["saldo"]) for a, v in set_ano.items()}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--projeto")
    ap.add_argument("--csv")
    args = ap.parse_args()
    if args.projeto:
        mensal, setores, salario = bq(args.projeto, SQL_MENSAL), bq(args.projeto, SQL_SETORES), bq(args.projeto, SQL_SALARIO)
    else:
        mensal, setores = ler_csv(args.csv, "jf_mensal.csv"), ler_csv(args.csv, "jf_setores.csv")
        salario = ler_csv(args.csv, "jf_anual.csv")
    D = montar(mensal, setores, salario)
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(D, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Empregos: dados até {D['ate']}; anos {[(a['ano'], a['saldo']) for a in D['anual']]}")


if __name__ == "__main__":
    main()
