import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import prefeitura_aditivos as pa


def ato(i, d, t):
    return pa.interpretar({"id": i, "data": d, "texto": t})


def test_cada_entidade_tem_a_sua_numeracao():
    a = ato(1, "2025-01-10", "DEMLURB – EXTRATO DO PRIMEIRO TERMO ADITIVO AO CONTRATO n.º 01.2024.001/01 - DEMLURB – Processo Administrativo Eletrônico n.º 17.177/2023 – OBJETO: Prorrogação")
    b = ato(2, "2026-04-08", "PROCON/JF – EXTRATO DE TERMO ADITIVO AO CONTRATO N.º 01.2024.001/01 - PROCON/JF – OBJETO: Prorrogação")
    c = ato(3, "2026-04-08", "SS/SELICON – EXTRATO DE TERMO ADITIVO AO CONTRATO N.º 01.2024.001/01 – PROCESSO ELETRÔNICO N.º 1/21 – OBJETO: Prorrogação")
    assert (a["ent"], b["ent"], c["ent"]) == ("DEMLURB", "PROCON", "")
    assert len(pa.sem_repeticao([a, b, c])) == 3


def test_errata_nao_e_aditivo_novo():
    a = ato(1, "2025-03-26", "SELICON – EXTRATO DE TERMO ADITIVO AO CONTRATO N.º 01.2022.043/01 – OBJETO: Prorrogação")
    e = ato(2, "2025-03-27", "SELICON – ERRATA DO EXTRATO DE TERMO ADITIVO AO CONTRATO N.º 01.2022.043/01 – Onde se lê: x Leia-se: y")
    so = ato(3, "2025-03-27", "SELICON – ERRATA DO EXTRATO DE TERMO ADITIVO AO CONTRATO N.º 01.2022.099/01 – Onde se lê: x Leia-se: y")
    assert [x["id"] for x in pa.sem_repeticao([a, e, so])] == [1, 3]


def test_ordinal():
    assert ato(1, "2025-01-01", "JFPREV – EXTRATO DO SEGUNDO TERMO ADITIVO AO CONTRATO N.º 01.2024.001 - JFPREV – OBJETO: x")["seq"] == 2
