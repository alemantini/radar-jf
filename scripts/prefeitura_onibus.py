"""Subsídio dos ônibus: quanto a Prefeitura paga às empresas de transporte coletivo.

O dinheiro vai para a Associação Profissional das Empresas de Transporte de Passageiros de Juiz de Fora
(Astransp, nome fantasia Cinturb, CNPJ 19.002.476/0001-90), que repassa às empresas de ônibus.
Separa três coisas, pelo tipo de despesa e pela descrição do empenho:
  - subsidio: subvenção econômica do transporte coletivo do próprio ano;
  - atrasado: subvenção de anos anteriores paga no ano (despesas de exercícios anteriores);
  - vale: vale-transporte e bilhetes comprados para servidores (não é subsídio).
Valor usado = empenhado (o compromisso assumido, já descontadas as anulações), igual nos anos todos.

Fontes:
  - 2022 a 2024: arquivos despesas_AA.json do Portal da Transparência (somados uma vez, abaixo);
  - 2025 em diante: site/dados/prefeitura/empenhos_ANO.json, gerado por prefeitura_despesas.py.
Saída: site/dados/prefeitura/onibus.json
"""
import datetime as dt
import json
import re
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DADOS = RAIZ / "site" / "dados" / "prefeitura"
CNPJ = "19002476000190"

# Somados em 02/12/2026 dos arquivos despesas_22, 23 e 24 (empenhado líquido, em reais). No arquivo de 2024
# a coluna "pago" traz valores estragados ("#########"), por isso o empenhado é a medida de todos os anos.
ANTIGOS = {
    "2022": {"subsidio": 23100000.0, "atrasado": 0.0, "vale": 16292285.16},
    "2023": {"subsidio": 35526144.34, "atrasado": 0.0, "vale": 14246791.02},
    "2024": {"subsidio": 54643484.23, "atrasado": 24883151.81, "vale": 18645174.69},
}


def classe(elemento, historico):
    el, h = (elemento or "").upper(), (historico or "").upper()
    sub = bool(re.search(r"SUBV|SUBS[IÍ]D", h)) or "UBVEN" in el
    if "ANTERIOR" in el:
        return "atrasado" if sub else "vale"
    return "subsidio" if sub else "vale"


def main():
    anos = {a: dict(v) for a, v in ANTIGOS.items()}
    meses, ate, maiores = {}, None, []
    for arq in sorted(DADOS.glob("empenhos_20*.json")):
        ano = arq.stem[-4:]
        if ano < "2025":
            continue
        d = json.loads(arq.read_text(encoding="utf-8"))
        idx = next((i for i, c in enumerate(d["credores"]) if c[0] == CNPJ), None)
        if idx is None:
            continue
        t, m = defaultdict(float), defaultdict(float)
        for x in d["empenhos"]:
            if x[2] != idx:
                continue
            k = classe(d["elementos"][x[3]], x[6])
            t[k] += x[4]
            if k == "subsidio":
                m[x[0][5:7]] += x[4]
            if k != "vale" and x[4] > 0:
                maiores.append({"d": x[0], "v": round(x[4], 2), "num": x[7], "tipo": k, "hist": (x[6] or "")[:140]})
            ate = max(ate or "", x[0])
        anos[ano] = {k: round(t.get(k, 0.0), 2) for k in ("subsidio", "atrasado", "vale")}
        meses[ano] = [[k, round(v, 2)] for k, v in sorted(m.items())]
    saida = {"atualizado": dt.date.today().isoformat(), "dados_ate": ate, "cnpj": CNPJ,
             "credor": "Associação Profissional das Empresas de Transporte de Passageiros de Juiz de Fora (Astransp/Cinturb)",
             "anos": anos, "meses": meses,
             "recentes": sorted(maiores, key=lambda x: x["d"], reverse=True)[:12]}
    DADOS.mkdir(parents=True, exist_ok=True)
    (DADOS / "onibus.json").write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for a, v in sorted(anos.items()):
        print(f"Ônibus {a}: subsídio R$ {v['subsidio'] / 1e6:.1f} mi + atrasado R$ {v['atrasado'] / 1e6:.1f} mi (vale R$ {v['vale'] / 1e6:.1f} mi)")


if __name__ == "__main__":
    main()
