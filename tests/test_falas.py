import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import camara_atas as K  # noqa: E402


def fala(vid, frase):
    rx = {v: r for v, r, _ in K.nomes_vereadores()}[vid]
    return bool(list(K.falas_na_ata(K.mapa_sem_acento(frase)[0], rx)))


def test_nome_como_a_ata_escreve():
    assert fala(30, "Pela ordem, a Vereadora Kátia Franco pediu a votação englobada dos itens.")
    assert fala(3, "Pela ordem, o Vereador Antônio Aguiar cumprimentou os pares.")
    assert fala(13, "Pela ordem, o Vereador Sargento Melo Casal disse que é contra.")


def test_verbos_novos_e_rotina():
    assert fala(47, "Pela ordem, o Vereador Yuri Fófano contou que esteve no bairro Três Moinhos.")
    assert not fala(47, "Em votação, foi aprovado o pedido de vista do Vereador Yuri Fófano.")
    assert not fala(25, "A Vereadora Cida Oliveira pediu licença para se ausentar.")


def test_periodo_e_licenca():
    assert K.periodo_do_mandato("exerceu o mandato de 20/08/2026 a 1º/10/2026") == ("2026-08-20", "2026-10-01")
    enc = {47: ("2026-08-20", "2026-10-01")}
    assert not K.em_exercicio(47, "2026-10-26", enc) and K.em_exercicio(47, "2026-10-01", enc)
    assert not K.em_exercicio(35, "2026-09-21", enc) and K.em_exercicio(35, "2026-10-14", enc)
