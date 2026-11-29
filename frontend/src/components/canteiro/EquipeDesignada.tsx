"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/common/toast";
import { CadastrarMembroObra } from "@/components/canteiro/CadastrarMembroObra";
import { alocarMembrosAoOrcamento, getMembrosEquipe, type MembroEquipe } from "@/lib/api/membros_equipe";

interface Props {
  orcamentoId: string;
}

function agruparPorCargo(membros: MembroEquipe[]): [string, MembroEquipe[]][] {
  const grupos = new Map<string, MembroEquipe[]>();
  for (const m of membros) {
    const cargo = m.cargo || "Sem cargo";
    grupos.set(cargo, [...(grupos.get(cargo) ?? []), m]);
  }
  return [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b, "pt-BR"));
}

export function EquipeDesignada({ orcamentoId }: Props) {
  const { showToast } = useToast();
  const [membros, setMembros] = useState<MembroEquipe[] | null>(null);
  const [erro, setErro] = useState(false);
  const [selecionado, setSelecionado] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [cadastrando, setCadastrando] = useState(false);

  const carregar = useCallback(
    () =>
      getMembrosEquipe()
        .then((lista) => {
          setMembros(lista);
          setErro(false);
        })
        .catch(() => setErro(true)),
    [],
  );

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Sem obra = sem orcamento_id; inativos não são alocados, mas seguem listados para poderem sair da obra.
  const { alocados, disponiveis } = useMemo(() => {
    const todos = membros ?? [];
    return {
      alocados: todos.filter((m) => m.orcamento_id === orcamentoId),
      disponiveis: todos.filter((m) => !m.orcamento_id && m.status !== "INATIVO"),
    };
  }, [membros, orcamentoId]);

  const grupos = agruparPorCargo(alocados);

  const alocar = async () => {
    if (!selecionado) return;
    setOcupado(true);
    try {
      await alocarMembrosAoOrcamento([selecionado], orcamentoId);
      setSelecionado("");
      showToast("Membro alocado à obra", undefined, "success");
      await carregar();
    } catch (e) {
      showToast("Não foi possível alocar o membro", e instanceof Error ? e.message : undefined, "error");
    } finally {
      setOcupado(false);
    }
  };

  const desalocar = async (membro: MembroEquipe) => {
    setOcupado(true);
    try {
      await alocarMembrosAoOrcamento([membro.id], null);
      showToast("Membro removido da obra", undefined, "success");
      await carregar();
    } catch (e) {
      showToast("Não foi possível remover o membro", e instanceof Error ? e.message : undefined, "error");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section className="gp-card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <h2 className="gp-h2" style={{ margin: 0, flex: 1 }}>Equipe designada</h2>
        <button type="button" className="gp-btn gp-sm gp-bs" aria-expanded={cadastrando} onClick={() => setCadastrando((v) => !v)}>
          {cadastrando ? "Fechar cadastro" : "Cadastrar membro"}
        </button>
      </div>
      <p className="gp-hint" style={{ margin: 0 }}>
        Pedreiros, auxiliares e demais profissionais desta obra. Eles não precisam de conta; quem acessa o canteiro está em Acesso ao canteiro.
      </p>

      {cadastrando && (
        <CadastrarMembroObra
          orcamentoId={orcamentoId}
          onSalvo={() => {
            setCadastrando(false);
            carregar();
          }}
          onCancelar={() => setCadastrando(false)}
        />
      )}

      {membros === null && !erro && <p role="status" className="gp-hint" style={{ margin: 0 }}>Carregando equipe…</p>}

      {erro && (
        <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span>Não foi possível carregar a equipe desta obra.</span>
          <button type="button" className="gp-btn gp-sm gp-bs" onClick={() => carregar()}>Tentar novamente</button>
        </div>
      )}

      {membros !== null && (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, flexWrap: "wrap" }}>
          <div className="gp-fld" style={{ flex: 1, minWidth: 220 }}>
            <label htmlFor="alocar-membro" className="gp-lb">Alocar membro sem obra</label>
            <select
              id="alocar-membro"
              className="gp-in"
              value={selecionado}
              disabled={disponiveis.length === 0 || ocupado}
              onChange={(e) => setSelecionado(e.target.value)}
            >
              <option value="">{disponiveis.length === 0 ? "Nenhum membro disponível" : "Selecione um membro"}</option>
              {disponiveis.map((m) => (
                <option key={m.id} value={m.id}>{`${m.nome} · ${m.cargo}`}</option>
              ))}
            </select>
          </div>
          <button type="button" className="gp-btn gp-bp" disabled={!selecionado || ocupado} onClick={alocar}>
            Alocar à obra
          </button>
        </div>
      )}

      {membros !== null && alocados.length === 0 && (
        <p className="gp-hint" style={{ margin: 0 }}>Nenhum membro designado a esta obra ainda.</p>
      )}

      {grupos.map(([cargo, lista]) => (
        <div key={cargo} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <h3 className="gp-lb" style={{ margin: "4px 0 0" }}>
            {cargo} <span className="gp-hint">({lista.length})</span>
          </h3>
          <ul aria-label={cargo} style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            {lista.map((m) => (
              <li key={m.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong>{m.nome}</strong>
                  {m.status === "INATIVO" && <span className="gp-hint" style={{ fontWeight: 700 }}>Inativo</span>}
                </span>
                <button
                  type="button"
                  className="gp-btn gp-sm gp-bs"
                  style={{ color: "#B91C1C" }}
                  disabled={ocupado}
                  aria-label={`Remover ${m.nome} da obra`}
                  onClick={() => desalocar(m)}
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
