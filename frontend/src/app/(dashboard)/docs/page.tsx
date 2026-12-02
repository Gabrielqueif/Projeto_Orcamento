import { PageHeader } from "@/components/layout/PageHeader";

// O repositório de documentos ainda não existe (sem tabela, Storage nem API). Esta página só
// evita um 404 para links antigos; o atalho saiu do menu até a funcionalidade ser construída.
export default function DocumentosPage() {
  return (
    <>
      <PageHeader
        crumb={<>Gestão / <span aria-current="page" style={{ color: "#001b3d" }}>Documentos</span></>}
        eyebrow="Gestão"
        back="/mais"
        title="Documentos"
        subtitle="Em breve."
        lift
      />
      <p style={{ margin: "24px 0", fontSize: 16, color: "#475569" }}>
        O repositório de documentos das obras ainda está em desenvolvimento.
      </p>
    </>
  );
}
