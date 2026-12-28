import json
import sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "scripts"))
import escolas

D = json.loads((RAIZ / "data" / "prefeitura" / "escolas.json").read_text(encoding="utf-8"))
L = D["escolas"]


def test_empate_fica_na_mesma_posicao():
    assert [p for p, _ in escolas.posicoes([5, 6, 6, 4], lambda x: x)] == [1, 1, 3, 4]


def test_nome_legivel():
    assert escolas.nome(1, "EM PROFª NUBIA PEREIRA DE MAGALHAES GOMES CAIC") == "E. M. Profª Núbia Pereira de Magalhães Gomes CAIC"
    assert escolas.nome(1, "EM DOM JUSTINO JOSE DE SANT ANNA") == "E. M. Dom Justino José de Sant'Anna"


def test_enem_so_conta_quem_tem_as_cinco_notas(tmp_path):
    f = tmp_path / "e.csv"
    f.write_text("CO_ESCOLA," + ",".join(escolas.PROVAS) + "\n1,500,500,500,500,1000\n1,500,500,500,500,\n")
    assert escolas.medias_enem(f)[1] == {"m": 600.0, "q": 1, "p": [500.0, 500.0, 500.0, 500.0, 1000.0]}


def test_quantidades_conferidas_nas_planilhas():
    tem = lambda r, k: sum(1 for x in L if x["r"] == r and x.get(k, {}).get("st") == "ok")
    assert (tem("municipal", "ai"), tem("municipal", "af")) == (60, 44)
    assert (tem("estadual", "ai"), tem("estadual", "af"), tem("estadual", "em")) == (27, 37, 30)
    assert sum(1 for x in L if x["r"] == "particular" and "en" in x) == 21


def test_particular_nunca_tem_ideb_e_enem_respeita_o_minimo():
    assert not [x for x in L if x["r"] == "particular" and any(x.get(k, {}).get("st") == "ok" for k in ("ai", "af", "em"))]
    assert all(x["en"]["q"] >= escolas.MINIMO_ENEM and x["en"]["q"] <= x["en"]["al"] for x in L if "en" in x)


def test_sem_nota_nao_vira_zero():
    for x in L:
        for k in ("ai", "af", "em"):
            if x.get(k, {}).get("st") in ("nd", "sem"):
                assert "i25" not in x[k]


def test_partes_somam_a_mudanca():
    a, p = escolas.partes(0.842, 5.08, 0.995, 5.626)
    assert abs((a + p) - (0.995 * 5.626 - 0.842 * 5.08)) < 0.002


def test_partes_da_rede_e_das_escolas():
    r = D["partes_rede"]
    assert [round(r["ai"]["2023"][k], 2) for k in ("da", "dp")] == [0.07, 0.34]
    assert [round(r["ai"]["2019"][k], 2) for k in ("da", "dp")] == [0.16, 0.03]
    assert [round(r["af"]["2019"][k], 2) for k in ("da", "dp")] == [0.26, -0.07]
    up = [x["ai"] for x in L if x["r"] == "municipal" and x.get("ai", {}).get("i23") is not None and x["ai"].get("i25", 0) > x["ai"]["i23"]]
    assert (len(up), sum(e["dp"] > e["da"] for e in up), sum(e["dp"] < 0 for e in up)) == (30, 22, 3)
    for x in L:
        for k in ("ai", "af", "em"):
            e = x.get(k, {})
            if "da" in e:
                assert abs(e["da"] + e["dp"] - (e["i25"] - e["i23"])) < 0.11
