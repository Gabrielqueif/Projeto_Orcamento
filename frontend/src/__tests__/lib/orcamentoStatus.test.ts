import { hrefEmpreendimento, orcamentoEditavel } from "@/lib/orcamentoStatus";

describe("hrefEmpreendimento", () => {
  it("abre o aprovado (e o alias concluido) direto na obra", () => {
    expect(hrefEmpreendimento("abc", "aprovado")).toBe("/empreendimentos/obra/abc");
    expect(hrefEmpreendimento("abc", "concluido")).toBe("/empreendimentos/obra/abc");
  });

  it("abre os demais status na planilha", () => {
    for (const s of ["em_elaboracao", "pendente", "recusado", "cancelado", null, undefined]) {
      expect(hrefEmpreendimento("abc", s)).toBe("/empreendimentos/abc");
    }
  });
});

describe("orcamentoEditavel", () => {
  it("trava orçamento aprovado e o alias concluido", () => {
    expect(orcamentoEditavel("aprovado")).toBe(false);
    expect(orcamentoEditavel("concluido")).toBe(false);
  });

  it("libera os demais status", () => {
    for (const s of ["em_elaboracao", "pendente", "recusado", "cancelado", null, undefined]) {
      expect(orcamentoEditavel(s)).toBe(true);
    }
  });
});
