/**
 * Almoxarifado sem estoque: não semeia dados fictícios; oferece importar os insumos
 * do orçamento com quantidade atual e mínima zeradas.
 */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";

jest.mock("next/navigation", () => ({
  useParams: () => ({ id: "1" }),
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("@phosphor-icons/react", () => new Proxy({}, { get: () => () => <span /> }));

jest.mock("@/lib/api/orcamentos", () => ({
  getOrcamento: jest.fn(() => Promise.resolve({ id: "1", nome: "Obra X", cliente: "Cliente" })),
  getItens: jest.fn(() =>
    Promise.resolve([
      { id: "i1", codigo_composicao: "C1", descricao: "Alvenaria", quantidade: 50, unidade: "m2", preco_unitario: 10 },
      { id: "i2", codigo_composicao: "C2", descricao: "Reboco", quantidade: 20, unidade: "m2", preco_unitario: 5 },
    ])
  ),
  getOrcamentoCurvaABC: jest.fn(() =>
    Promise.resolve({
      valor_total: 600,
      resumo_classes: {},
      insumos: [
        { codigo_insumo: "I1", descricao: "Cimento", unidade: "kg", quantidade: 100, total: 400, porcentagem: 66, acumulado: 66, classe: "A" },
        { codigo_insumo: "I2", descricao: "Areia", unidade: "m3", quantidade: 4, total: 200, porcentagem: 34, acumulado: 100, classe: "B" },
      ],
    })
  ),
}));

jest.mock("@/lib/api/almoxarifado", () => ({
  getEstoqueInsumos: jest.fn(() => Promise.resolve([])),
  getLocacoes: jest.fn(() => Promise.resolve([])),
  criarInsumo: jest.fn((obraId, dados) => Promise.resolve({ id: `novo-${dados.codigo_insumo}`, ...dados, status: "Normal" })),
  registrarLocacao: jest.fn(),
  registrarMovimentacao: jest.fn(),
  atualizarStatusLocacao: jest.fn(),
  deletarInsumo: jest.fn(),
  deletarLocacao: jest.fn(),
}));

import AlmoxarifadoPage from "@/app/(dashboard)/empreendimentos/obra/[id]/almoxarifado/page";
import { criarInsumo, registrarLocacao } from "@/lib/api/almoxarifado";
import { getOrcamentoCurvaABC } from "@/lib/api/orcamentos";

beforeEach(() => jest.clearAllMocks());

it("não cria dados fictícios e importa os insumos do orçamento zerados", async () => {
  render(<AlmoxarifadoPage />);

  expect(await screen.findByText("O estoque desta obra está vazio.")).toBeInTheDocument();
  expect(criarInsumo).not.toHaveBeenCalled();
  expect(registrarLocacao).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Importar insumos do orçamento" }));

  await waitFor(() => expect(criarInsumo).toHaveBeenCalledTimes(2));
  // Insumos da Curva ABC, com preço unitário = total / quantidade (não os serviços, que vinham a R$ 0).
  expect(criarInsumo).toHaveBeenCalledWith(
    "1",
    expect.objectContaining({ codigo_insumo: "I1", quantidade_atual: 0, quantidade_minima: 0, preco_unitario: 4 })
  );
  expect(criarInsumo).toHaveBeenCalledWith("1", expect.objectContaining({ codigo_insumo: "I2", preco_unitario: 50 }));
  expect(registrarLocacao).not.toHaveBeenCalled();
  expect((await screen.findAllByText("Cimento")).length).toBeGreaterThan(0);
});

it("avisa em vez de criar linhas zeradas quando o orçamento não tem insumos detalhados", async () => {
  (getOrcamentoCurvaABC as jest.Mock).mockResolvedValueOnce({ valor_total: 0, insumos: [], resumo_classes: {} });
  render(<AlmoxarifadoPage />);

  fireEvent.click(await screen.findByRole("button", { name: "Importar insumos do orçamento" }));

  expect(await screen.findByText(/falta a base SINAPI analítica/)).toBeInTheDocument();
  expect(criarInsumo).not.toHaveBeenCalled();
});
