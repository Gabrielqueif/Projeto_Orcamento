"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, User } from "@phosphor-icons/react";
import { DiarioFormModal } from "@/components/diario/DiarioFormModal";
import { CLIMAS, STATUS_ESTILO, formatarData } from "@/components/diario/diarioUi";
import { getDiarios, type DiarioListagem } from "@/lib/api/diario";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

const LIMITE_RESUMO = 5;

/** Últimos registros do diário na tela da obra, com atalhos para criar e ver todos. */
export function DiarioResumoCard({ obraId }: { obraId: string }) {
  const [dados, setDados] = useState<DiarioListagem | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [falhou, setFalhou] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setDados(await getDiarios(obraId, LIMITE_RESUMO));
      setFalhou(false);
    } catch {
      setFalhou(true);
    } finally {
      setCarregando(false);
    }
  }, [obraId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Com dados na tela, a nova tentativa não troca a lista por skeleton.
  const tentarDeNovo = () => {
    if (!dados) setCarregando(true);
    carregar();
  };

  const registros = dados?.registros ?? [];

  const aviso = (
    <div role="alert" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10 }}>
      <p style={{ margin: 0, fontSize: 14, color: "#B91C1C" }}>Não foi possível carregar o diário desta obra.</p>
      <button type="button" className="gp-btn gp-bs gp-sm" onClick={tentarDeNovo}>
        Tentar de novo
      </button>
    </div>
  );

  return (
    <section className="gp-card gp-pad" aria-labelledby="h-diario">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <h2 id="h-diario" className="gp-h2">Diário de obra</h2>
        {dados && (
          <button type="button" className="gp-btn gp-bp gp-sm" onClick={() => setModalAberto(true)}>
            <Plus size={16} weight="bold" aria-hidden="true" />
            Novo registro
          </button>
        )}
      </div>

      <div style={{ marginTop: 14 }}>
        {carregando ? (
          <SkeletonStatus texto="Carregando diário da obra…">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <Skeleton width="45%" height={14} />
                  <Skeleton width="70%" height={12} />
                </div>
              ))}
            </div>
          </SkeletonStatus>
        ) : !dados ? (
          aviso
        ) : (
          <>
            {falhou && <div style={{ marginBottom: 14 }}>{aviso}</div>}
            {registros.length === 0 ? (
              <p className="gp-hint" style={{ margin: 0 }}>Nenhum registro ainda.</p>
            ) : (
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 }}>
            {registros.map((registro) => {
              const { rotulo, Icone } = CLIMAS[registro.clima];
              const status = STATUS_ESTILO[registro.status];
              return (
                <li key={registro.id} style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 12, borderTop: "1px solid #E6EBF2" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <time dateTime={registro.data} className="gp-mono" style={{ fontSize: 14, fontWeight: 700 }}>
                      {formatarData(registro.data)}
                    </time>
                    <span className={`gp-bg ${status.classe}`}>
                      <span className="gp-dot" aria-hidden="true" />
                      {status.rotulo}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: "#475569", display: "flex", flexWrap: "wrap", gap: "4px 14px" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <Icone size={16} weight="bold" aria-hidden="true" />
                      {rotulo}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <User size={16} weight="bold" aria-hidden="true" />
                      {registro.responsavel || "Sem responsável"}
                    </span>
                  </p>
                </li>
              );
            })}
          </ol>
            )}
          </>
        )}
      </div>

      {!carregando && dados && (
        <p style={{ margin: "14px 0 0", fontSize: 14, fontWeight: 800 }}>
          <Link href={`/empreendimentos/obra/${obraId}/diario`}>Ver todos</Link>
        </p>
      )}

      {dados && (
        <DiarioFormModal
          isOpen={modalAberto}
          onClose={() => setModalAberto(false)}
          obraId={obraId}
          obraNome={dados.obra.nome}
          registro={null}
          responsavelPadrao={dados.obra.responsavel}
          servicos={dados.obra.servicos}
          onSaved={carregar}
        />
      )}
    </section>
  );
}
