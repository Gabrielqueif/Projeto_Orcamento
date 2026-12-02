import Link from "next/link";

type Aba = "prazo" | "planilha" | "almoxarifado" | "financeiro" | "diario" | "canteiro";

// Abas de seção da obra (artefato: nav.gp-tabs "Seções da obra").
export function ObraTabs({ id, atual }: { id: string; atual: Aba }) {
  const abas: { key: Aba; label: string; href: string }[] = [
    { key: "prazo", label: "Prazo", href: `/empreendimentos/obra/${id}` },
    { key: "planilha", label: "Planilha", href: `/empreendimentos/obra/${id}/planilha` },
    { key: "almoxarifado", label: "Almoxarifado", href: `/empreendimentos/obra/${id}/almoxarifado` },
    { key: "financeiro", label: "Financeiro", href: `/empreendimentos/obra/${id}/financeiro` },
    { key: "diario", label: "Diário", href: `/empreendimentos/obra/${id}/diario` },
    { key: "canteiro", label: "Equipe do canteiro", href: `/empreendimentos/obra/${id}/equipe-canteiro` },
  ];
  return (
    <nav className="gp-tabs" aria-label="Seções da obra">
      {abas.map((a) => (
        <Link key={a.key} href={a.href} className="gp-tab" aria-current={a.key === atual ? "page" : undefined}>
          {a.label}
        </Link>
      ))}
    </nav>
  );
}
