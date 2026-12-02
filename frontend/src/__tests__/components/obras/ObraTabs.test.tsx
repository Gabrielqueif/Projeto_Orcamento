import { render, screen } from "@testing-library/react";
import { ObraTabs } from "@/components/obras/ObraTabs";

it("Diário e Financeiro abrem dentro da rota da obra", () => {
  render(<ObraTabs id="obra-1" atual="diario" />);
  expect(screen.getByRole("link", { name: "Diário" })).toHaveAttribute("href", "/empreendimentos/obra/obra-1/diario");
  expect(screen.getByRole("link", { name: "Financeiro" })).toHaveAttribute("href", "/empreendimentos/obra/obra-1/financeiro");
});

it("marca só a aba atual", () => {
  render(<ObraTabs id="obra-1" atual="financeiro" />);
  expect(screen.getByRole("link", { name: "Financeiro" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Diário" })).not.toHaveAttribute("aria-current");
});
