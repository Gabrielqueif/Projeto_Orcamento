import pytest


@pytest.mark.unit
def test_alocar_membros_grava_orcamento_destino(client, mock_supabase):
    resposta = client.post("/membros-equipe/alocar", json={"equipe_id": "orc-1", "membro_ids": ["m1", "m2"]})

    assert resposta.status_code == 200
    mock_supabase.table.return_value.update.assert_called_once()
    dados = mock_supabase.table.return_value.update.call_args.args[0]
    assert dados["orcamento_id"] == "orc-1"


@pytest.mark.unit
def test_desalocar_membros_com_equipe_id_nulo(client, mock_supabase):
    resposta = client.post("/membros-equipe/alocar", json={"equipe_id": None, "membro_ids": ["m1"]})

    assert resposta.status_code == 200
    dados = mock_supabase.table.return_value.update.call_args.args[0]
    assert dados["orcamento_id"] is None


@pytest.mark.unit
def test_alocar_sem_campo_equipe_id_retorna_422(client, mock_supabase):
    resposta = client.post("/membros-equipe/alocar", json={"membro_ids": ["m1"]})

    assert resposta.status_code == 422
    mock_supabase.table.return_value.update.assert_not_called()
