import datetime as dt
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from camara_agenda import ler_audiencias  # noqa: E402

NOVO = ("Audiências Públicas - dezembro 7/12/2026 (ADIADA) Tema da Audiência Pública: Discussão sobre o corredor de passagem. "
        "Autor: Vereador João Wagner Antoniol (MDB) Data: 7/12 Horário: 15h Local: Plenário da Câmara Municipal de Juiz de Fora "
        "Requerimento: nº 7.271/2026 __________________ 8/12 Tema: Discute Mensagem do Executivo nº 4.738/2026 sobre a Lei Orçamentária "
        "Anual (LOA) de 2027 Autor: vereador Juraci Scheffer (PT) Data: 08/12 Horário: 15h Local: Plenário da Casa Legislativa "
        "Convidados: Representantes dos sindicatos. Convocados: Secretários municipais. ________________________ 9/12 Tema: Situação do "
        "transporte público coletivo em Juiz de Fora Autor: João do Joaninho (PSB). Data: 09/12/2026 Horário: 9h30 Local: Plenário "
        "Requerimento: nº 4.905/2026 ____ 10/12 Tema: JF Esporte Cidadania. Autor: Vereadores Sargento Mello Casal (PL) e Fiote (PDT). "
        "Data: 10/12/2026 Horário: 15h Local: Plenário Requerimento: nº 7.623/2026 AUDIÊNCIAS REALIZADAS Confira Aqui")
ANTIGO = ("Audiências Públicas - novembro 26/11/2025 Tema da Audiência Pública: PPA e LOA 2026 Autoria: Comissão de Finanças "
          "Requerimento: 1/2025 Horário: 15h Local: Plenário AUDIÊNCIAS REALIZADAS")


def test_formato_dez_2026():
    ev = ler_audiencias(NOVO, hoje=dt.date(2026, 12, 8))
    assert [e["data"] for e in ev] == ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"]
    loa = ev[1]
    assert "4.738/2026" in loa["tema"] and loa["hora"] == "15:00" and "Juraci" in loa["autoria"]
    assert "adiada" in ev[0]["tipo"] and ev[2]["hora"] == "09:30" and ev[3]["requerimento"] == "nº 7.623/2026"


def test_formato_antigo():
    ev = ler_audiencias(ANTIGO, hoje=dt.date(2025, 11, 20))
    assert len(ev) == 1 and ev[0]["data"] == "2025-11-26" and ev[0]["autoria"] == "Comissão de Finanças"
