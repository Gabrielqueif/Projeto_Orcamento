"""
Serviço de processamento de planilhas SINAPI.

Orquestra a extração de metadados e importação de dados de composições
e preços a partir de arquivos Excel no formato SINAPI.
"""

import logging
from typing import Any, Dict, List

from app.modules.composicao.repositories import ItemRepository
from app.modules.composicao.schemas import SinapiMetadata

from .parser_factory import get_parser

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Extração de metadados
# ---------------------------------------------------------------------------


def extract_metadata(
    file_content: bytes, sheet_name_hint: str | None = None, source_type: str = "SINAPI"
) -> SinapiMetadata:
    """Extrai metadados delegando a tarefa ao parser específico."""
    try:
        parser = get_parser(file_content, source_type)
        meta_dict = parser.extrair_metadados(sheet_hint=sheet_name_hint)

        return SinapiMetadata(
            mes_referencia=meta_dict.get("mes_referencia", "UNKNOWN"),
            uf=meta_dict.get("uf", "BR"),
            desoneracao=meta_dict.get("desoneracao", "UNKNOWN"),
            fonte=source_type,
        )
    except Exception as e:
        raise ValueError(f"Erro ao extrair metadados: {e}") from e


# ---------------------------------------------------------------------------
# Processamento completo (composições + preços)
# ---------------------------------------------------------------------------


def process_import_file(file_content: bytes, repository: ItemRepository, source_type: str = "SINAPI") -> Dict[str, Any]:
    """Processa um arquivo SINAPI completo e importa os dados no banco."""
    try:
        parser = get_parser(file_content, source_type)
        abas_precos = parser.identificar_abas_dados()

        first_sheet = abas_precos[0] if abas_precos else parser.sheet_names[0]
        metadata = extract_metadata(file_content, sheet_name_hint=first_sheet, source_type=source_type)

        if metadata.mes_referencia == "UNKNOWN":
            raise ValueError(
                "Não foi possível ler o mês de referência da planilha (esperado na célula B3 da primeira aba de dados). "
                "Nada foi gravado."
            )

        logger.info(
            "Processando arquivo SINAPI — abas: %s, metadados: %s",
            abas_precos,
            metadata,
        )

        todas_composicoes: List[dict] = []
        todos_precos: List[dict] = []

        for aba in abas_precos:
            composicoes, precos = parser.extrair_registros_aba(aba, metadata.mes_referencia)
            for c in composicoes:
                c["fonte"] = source_type
            for p in precos:
                p["fonte"] = source_type

            todas_composicoes.extend(composicoes)
            todos_precos.extend(precos)

        todas_composicoes = _deduplicar_composicoes(todas_composicoes)

        q_comp = repository.upsert_batch_composicoes(todas_composicoes)
        q_est = repository.upsert_batch_estados(todos_precos)

        extraidos = len(todas_composicoes) + len(todos_precos)
        q_analitico = 0
        if hasattr(parser, "identificar_aba_analitico"):
            aba_analitico = parser.identificar_aba_analitico()
            if aba_analitico:
                logger.info("Extraindo aba Analítico: '%s'", aba_analitico)
                relacoes = parser.extrair_analitico(aba_analitico, metadata.mes_referencia, fonte=source_type)
                extraidos += len(relacoes)
                q_analitico = repository.upsert_batch_composicao_itens(relacoes)
                logger.info("%d relacionamentos analíticos importados.", q_analitico)

        q_insumos = 0
        if hasattr(parser, "identificar_abas_precos_insumos"):
            precos_insumos: List[dict] = []
            for aba in parser.identificar_abas_precos_insumos():
                precos_insumos.extend(parser.extrair_precos_insumos(aba, metadata.mes_referencia, fonte=source_type))
            extraidos += len(precos_insumos)
            q_insumos = repository.upsert_batch_precos_insumos(precos_insumos)
            logger.info("%d preços de insumos importados.", q_insumos)

        if extraidos and not (q_comp or q_est or q_analitico or q_insumos):
            raise ValueError(
                f"{extraidos} registros lidos da planilha, mas nenhum foi gravado no banco. Veja os logs do servidor."
            )

        avisos: List[str] = []
        if not q_analitico:
            avisos.append(
                "Nenhuma composição analítica foi gravada: sem ela não há Curva ABC nem insumos nos itens. "
                "Importe a planilha completa (com a aba 'Analítico')."
            )
            logger.warning(avisos[-1])

        return {
            "status": "sucesso",
            "imported_items": q_comp,
            "imported_prices": q_est,
            "imported_analitico": q_analitico,
            "imported_insumo_prices": q_insumos,
            "avisos": avisos,
            "metadata": metadata.model_dump(),  # Pydantic v2 usa model_dump()
        }

    except Exception as e:
        logger.exception("Erro no processamento da importação SINAPI")
        raise ValueError(f"Erro no processamento da importação: {e}") from e


def _deduplicar_composicoes(registros: List[dict]) -> List[dict]:
    """Remove composições duplicadas mantendo a primeira ocorrência."""
    vistos: set = set()
    resultado: List[dict] = []
    for reg in registros:
        cod = reg["codigo_composicao"]
        if cod not in vistos:
            vistos.add(cod)
            resultado.append(reg)
    return resultado
