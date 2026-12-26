import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import prefeitura_creditos as pc

ERR = ('ERRATA DO DECRETO Nº 16.972, DE 08 DE JANEIRO DE 2025 - Onde se lê: “Abre Crédito Suplementar no valor de R$62.000,00 à(s) dotação(ões)” '
       'Leia-se: “Abre Crédito Suplementar no valor de R$12.000,00 à(s) dotação(ões) do Orçamento do Município. (...) Art. 1º Fica aberto Crédito Suplementar no valor de R$12.000,00 (doze mil reais) '
       'à(s) seguinte(s) dotação(ões) do Orçamento vigente no Município: FUNDO MUNICIPAL DE SAÚDE / SECRETARIA DE SAÚDE - RH R$ 102177 10.122.0003.2919 Enfrentamento a Epidemias e Pandemias 1605000 3.1.90.16 12.000,00 Total da UG 12.000,00 Total Geral 12.000,00 '
       'Art. 2º (...) FUNDO MUNICIPAL DE SAÚDE / SECRETARIA DE SAÚDE - RH R$ 102177 10.301.0003.2276 Operacionalização da Atenção Básica 1605000 3.1.90.16 12.000,00 Total da UG 12.000,00 Total Geral 12.000,00”')


def test_errata_troca_valor():
    d = pc.interpretar_errata(ERR)
    assert d["tipo"] == "suplementar" and d["valor"] == 12000
    assert d["para"][0][1] == 12000 and d["de"][0][1] == 12000


def test_errata_muda_tipo():
    base = "ERRATA DO DECRETO Nº 17.843 Onde se lê: “Abre Crédito Extraordinário no valor de R$176.000,00” Leia-se: "
    assert pc.interpretar_errata(base + "“Insere no Orçamento vigente a natureza de despesa”") == {"tipo": "nenhum"}
    assert pc.interpretar_errata(base + "“Abre Crédito Suplementar no valor de R$176.000,00 à(s)”") == {"tipo": "suplementar", "valor": 176000.0}
    assert pc.interpretar_errata(base + "“Art. 1º (...) SECRETARIA DE ESPORTE E LAZER”") == {}


def test_revogado_sai_da_conta():
    d = pc.interpretar("DECRETO Nº 18.095 Abre Crédito Suplementar no valor de R$1,00 Art. 1º x Art. 2º y Art. 3º Fica revogado o Decreto nº 18.093, de 1º de dezembro de 2026.")
    assert d["revoga"] == ["18.093"]
    cache = {"1": {"num": "18.093", "valor": 5.0, "de": []}, "2": {**d, "num": "18.095", "de": []}, "3": {"num": "16.972", "valor": 62000.0, "tipo": "suplementar", "de": [["x", 1, {}]]}}
    lista = [{"id": i, "data": "2026-12-02", "texto": ""} for i in (1, 2, 3)]
    fica, novo, rev = pc.valer(cache, lista, {"9": {"id": 9, "data": "2026-12-03", "num": "16.972", **pc.interpretar_errata(ERR)}})
    assert [a["id"] for a in fica] == [2, 3] and rev == {"18.093"} and novo["3"]["valor"] == 12000
