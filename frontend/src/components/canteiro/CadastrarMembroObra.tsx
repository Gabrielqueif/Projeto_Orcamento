"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useToast } from "@/components/common/toast";
import { CamposExtras } from "@/components/equipe/CamposExtras";
import { getCargos, type CampoBase, type Cargo } from "@/lib/api/cargos";
import { createMembroEquipe } from "@/lib/api/membros_equipe";

interface Props {
  orcamentoId: string;
  onSalvo: () => void;
  onCancelar: () => void;
}

export function CadastrarMembroObra({ orcamentoId, onSalvo, onCancelar }: Props) {
  const { showToast } = useToast();
  const [cargos, setCargos] = useState<Cargo[] | null>(null);
  const [erroCargos, setErroCargos] = useState(false);
  const [nome, setNome] = useState("");
  const [cargoId, setCargoId] = useState("");
  const [cpf, setCpf] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [remuneracao, setRemuneracao] = useState("");
  const [descricao, setDescricao] = useState("");
  const [extras, setExtras] = useState<Record<string, unknown>>({});
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    getCargos()
      .then(setCargos)
      .catch(() => setErroCargos(true));
  }, []);

  const cargo = cargos?.find((c) => c.id === cargoId);
  // Campos ocultos pelo cargo não são pedidos nem enviados; o backend os zera.
  const oculto = (campo: CampoBase) => cargo?.campos_ocultos.includes(campo) ?? false;

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const faltando =
      !nome.trim() ||
      !cargo ||
      (!oculto("cpf") && !cpf.trim()) ||
      (!oculto("data_inicio") && !dataInicio) ||
      (!oculto("remuneracao") && !remuneracao.trim());
    if (faltando || !cargo) {
      showToast("Preencha os campos obrigatórios.", undefined, "warning");
      return;
    }

    // Formato pt-BR (1.234,56) convertido para número antes de enviar.
    const valor = Number(remuneracao.replace(/\./g, "").replace(",", "."));
    if (!oculto("remuneracao") && (!Number.isFinite(valor) || valor < 0)) {
      showToast("Informe uma remuneração válida, por exemplo 2.500,00.", undefined, "warning");
      return;
    }

    setSalvando(true);
    try {
      await createMembroEquipe({
        nome: nome.trim(),
        cargo_id: cargo.id,
        cpf: oculto("cpf") ? undefined : cpf.trim(),
        data_inicio: oculto("data_inicio") ? undefined : dataInicio,
        remuneracao: oculto("remuneracao") ? undefined : valor,
        descricao: oculto("descricao") || !descricao.trim() ? undefined : descricao.trim(),
        dados_extras: extras,
        orcamento_id: orcamentoId,
        status: "ATIVO",
      });
      showToast("Membro cadastrado e alocado à obra", undefined, "success");
      onSalvo();
    } catch (err) {
      showToast("Não foi possível cadastrar o membro", err instanceof Error ? err.message : undefined, "error");
    } finally {
      setSalvando(false);
    }
  };

  if (erroCargos) {
    return <p role="alert" style={{ margin: 0 }}>Não foi possível carregar os cargos.</p>;
  }
  if (cargos === null) {
    return <p role="status" className="gp-hint" style={{ margin: 0 }}>Carregando cargos…</p>;
  }
  if (cargos.length === 0) {
    return (
      <p className="gp-hint" style={{ margin: 0 }}>
        Você ainda não tem cargos. <Link href="/equipe/cargos">Crie um cargo</Link> antes de cadastrar o membro.
      </p>
    );
  }

  return (
    <form onSubmit={salvar} aria-label="Cadastrar membro na obra" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="gp-fld">
        <label htmlFor="membro-nome" className="gp-lb">
          Nome completo <span className="gp-req">(obrigatório)</span>
        </label>
        <input id="membro-nome" type="text" className="gp-in" value={nome} onChange={(e) => setNome(e.target.value)} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
        <div className="gp-fld">
          <label htmlFor="membro-cargo" className="gp-lb">
            Cargo <span className="gp-req">(obrigatório)</span>
          </label>
          <select id="membro-cargo" className="gp-in" value={cargoId} onChange={(e) => setCargoId(e.target.value)}>
            <option value="">Selecione uma função</option>
            {cargos.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </div>

        <CamposExtras
          campos={cargo?.campos_extras ?? []}
          valores={extras}
          onChange={(chave, valor) => setExtras((d) => ({ ...d, [chave]: valor }))}
        />

        {!oculto("cpf") && (
          <div className="gp-fld">
            <label htmlFor="membro-cpf" className="gp-lb">
              CPF / Documento <span className="gp-req">(obrigatório)</span>
            </label>
            <input id="membro-cpf" type="text" inputMode="numeric" className="gp-in gp-mono" value={cpf} onChange={(e) => setCpf(e.target.value)} />
          </div>
        )}

        {!oculto("data_inicio") && (
          <div className="gp-fld">
            <label htmlFor="membro-data" className="gp-lb">
              Data de início <span className="gp-req">(obrigatório)</span>
            </label>
            <input id="membro-data" type="date" className="gp-in" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
          </div>
        )}

        {!oculto("remuneracao") && (
          <div className="gp-fld">
            <label htmlFor="membro-remuneracao" className="gp-lb">
              Remuneração <span className="gp-req">(obrigatório)</span>
            </label>
            <div className="gp-affix">
              <span>R$</span>
              <input
                id="membro-remuneracao"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={remuneracao}
                onChange={(e) => setRemuneracao(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {!oculto("descricao") && (
        <div className="gp-fld">
          <label htmlFor="membro-descricao" className="gp-lb">Descrição das atividades</label>
          <textarea id="membro-descricao" rows={2} className="gp-in" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </div>
      )}

      <div className="gp-df" style={{ gap: 8, justifyContent: "flex-end" }}>
        <button type="button" className="gp-btn gp-bs" onClick={onCancelar} disabled={salvando}>Cancelar</button>
        <button type="submit" className="gp-btn gp-bp" disabled={salvando}>Salvar e alocar</button>
      </div>
    </form>
  );
}
