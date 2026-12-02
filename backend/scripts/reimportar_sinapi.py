"""Reimporta planilhas SINAPI completas (composições, preços, analítico e insumos).

Uso (a partir de backend/, com o .env apontando para o banco desejado):

    python -m scripts.reimportar_sinapi ../planilhas/SINAPI_Referência_2026_01.xlsx [outro.xlsx ...]

É o mesmo caminho da tela /admin/sinapi (`process_import_file`), então a reimportação é idempotente:
rodar de novo o mesmo mês sobrescreve as linhas, não duplica. O analítico (`composicao_itens`) e os
preços de insumos (`insumo_precos`) precisam existir para cada mês que um orçamento usa; sem eles
a Curva ABC fica vazia e os insumos saem a R$ 0,00.
"""

import sys
from pathlib import Path

from app.modules.composicao.repositories import ItemRepository
from app.modules.importacao.services.import_service import process_import_file
from core.supabase_client import get_supabase_client


def main(caminhos: list[str]) -> int:
    if not caminhos:
        print(__doc__)
        return 2

    repositorio = ItemRepository(get_supabase_client())
    falhas = 0
    for caminho in map(Path, caminhos):
        if not caminho.exists():
            print(f"Arquivo não encontrado: {caminho}")
            falhas += 1
            continue
        print(f"Importando {caminho.name} ...")
        try:
            resultado = process_import_file(caminho.read_bytes(), repositorio, source_type="SINAPI")
        except ValueError as e:
            print(f"  ERRO: {e}")
            falhas += 1
            continue
        print(
            f"  mês {resultado['metadata']['mes_referencia']}: {resultado['imported_items']} composições, "
            f"{resultado['imported_prices']} preços, {resultado['imported_analitico']} analíticos, "
            f"{resultado['imported_insumo_prices']} preços de insumos"
        )
        for aviso in resultado["avisos"]:
            print(f"  AVISO: {aviso}")
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
