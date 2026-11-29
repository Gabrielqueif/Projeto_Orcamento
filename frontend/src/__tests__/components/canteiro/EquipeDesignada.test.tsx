import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockShowToast = jest.fn();

jest.mock("@/components/common/toast", () => ({ useToast: () => ({ showToast: mockShowToast }) }));
jest.mock("@/lib/api/membros_equipe", () => ({
  getMembrosEquipe: jest.fn(),
  alocarMembrosAoOrcamento: jest.fn(),
  createMembroEquipe: jest.fn(),
}));
jest.mock("@/lib/api/cargos", () => ({ getCargos: jest.fn() }));

import { EquipeDesignada } from "@/components/canteiro/EquipeDesignada";
import { getCargos } from "@/lib/api/cargos";
import { alocarMembrosAoOrcamento, createMembroEquipe, getMembrosEquipe } from "@/lib/api/membros_equipe";

const obter = getMembrosEquipe as jest.Mock;
const alocar = alocarMembrosAoOrcamento as jest.Mock;
const criar = createMembroEquipe as jest.Mock;
const cargosApi = getCargos as jest.Mock;

const membro = (id: string, nome: string, cargo: string, orcamento_id: string | null) => ({
  id,
  nome,
  cargo,
  orcamento_id,
  status: "ATIVO" as const,
  code: `#GP-${id}`,
});

const MEMBROS = [
  membro("m1", "Ana", "Pedreiro", "obra-1"),
  membro("m2", "Bruno", "Pedreiro", "obra-1"),
  membro("m3", "Carla", "Servente", "obra-1"),
  membro("m4", "Diego", "Pedreiro", "outra-obra"),
  membro("m5", "Eva", "Auxiliar", null),
];

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  obter.mockResolvedValue(MEMBROS);
  alocar.mockResolvedValue(undefined);
});

afterEach(() => jest.restoreAllMocks());

it("lista os membros da obra agrupados por cargo, sem os de outras obras", async () => {
  render(<EquipeDesignada orcamentoId="obra-1" />);

  const pedreiros = await screen.findByRole("list", { name: "Pedreiro" });
  expect(within(pedreiros).getByText("Ana")).toBeInTheDocument();
  expect(within(pedreiros).getByText("Bruno")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Pedreiro (2)" })).toBeInTheDocument();
  expect(within(screen.getByRole("list", { name: "Servente" })).getByText("Carla")).toBeInTheDocument();
  expect(screen.queryByText("Diego")).not.toBeInTheDocument();
});

it("mostra o vazio quando nenhum membro está alocado à obra", async () => {
  obter.mockResolvedValue([membro("m5", "Eva", "Auxiliar", null)]);
  render(<EquipeDesignada orcamentoId="obra-1" />);

  expect(await screen.findByText("Nenhum membro designado a esta obra ainda.")).toBeInTheDocument();
});

it("mostra carregamento enquanto a equipe é buscada", () => {
  obter.mockReturnValue(new Promise(() => undefined));
  render(<EquipeDesignada orcamentoId="obra-1" />);

  expect(screen.getByRole("status")).toHaveTextContent("Carregando equipe");
});

it("mostra erro amigável com opção de tentar de novo", async () => {
  obter.mockRejectedValueOnce(new Error("falha"));
  render(<EquipeDesignada orcamentoId="obra-1" />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar a equipe desta obra.");
  await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(await screen.findByRole("list", { name: "Pedreiro" })).toBeInTheDocument();
});

it("aloca um membro sem obra à obra atual e atualiza a lista", async () => {
  render(<EquipeDesignada orcamentoId="obra-1" />);

  await userEvent.selectOptions(await screen.findByLabelText("Alocar membro sem obra"), "m5");
  await userEvent.click(screen.getByRole("button", { name: "Alocar à obra" }));

  await waitFor(() => expect(alocar).toHaveBeenCalledWith(["m5"], "obra-1"));
  expect(mockShowToast).toHaveBeenCalledWith("Membro alocado à obra", undefined, "success");
  expect(obter).toHaveBeenCalledTimes(2);
});

it("avisa por toast quando a alocação falha", async () => {
  alocar.mockRejectedValue(new Error("Membro inválido"));
  render(<EquipeDesignada orcamentoId="obra-1" />);

  await userEvent.selectOptions(await screen.findByLabelText("Alocar membro sem obra"), "m5");
  await userEvent.click(screen.getByRole("button", { name: "Alocar à obra" }));

  await waitFor(() =>
    expect(mockShowToast).toHaveBeenCalledWith("Não foi possível alocar o membro", "Membro inválido", "error"),
  );
});

it("remove um membro da obra desalocando com destino nulo", async () => {
  render(<EquipeDesignada orcamentoId="obra-1" />);

  await userEvent.click(await screen.findByRole("button", { name: "Remover Ana da obra" }));

  await waitFor(() => expect(alocar).toHaveBeenCalledWith(["m1"], null));
  expect(mockShowToast).toHaveBeenCalledWith("Membro removido da obra", undefined, "success");
});

it("cadastra um membro novo já vinculado à obra, com o cargo escolhido", async () => {
  cargosApi.mockResolvedValue([{ id: "c1", user_id: null, nome: "Servente", campos_ocultos: [], campos_extras: [] }]);
  criar.mockResolvedValue({ id: "m9" });
  render(<EquipeDesignada orcamentoId="obra-1" />);

  await userEvent.click(await screen.findByRole("button", { name: "Cadastrar membro" }));
  await userEvent.type(await screen.findByLabelText(/Nome completo/), "Fabio");
  await userEvent.selectOptions(await screen.findByLabelText(/Cargo/), "c1");
  await userEvent.type(screen.getByLabelText(/CPF/), "12345678900");
  await userEvent.type(screen.getByLabelText(/Data de início/), "2026-03-01");
  await userEvent.type(screen.getByLabelText(/Remuneração/), "2500,00");
  await userEvent.click(screen.getByRole("button", { name: "Salvar e alocar" }));

  await waitFor(() =>
    expect(criar).toHaveBeenCalledWith(
      expect.objectContaining({
        nome: "Fabio",
        cargo_id: "c1",
        cpf: "12345678900",
        data_inicio: "2026-03-01",
        remuneracao: 2500,
        orcamento_id: "obra-1",
        status: "ATIVO",
      }),
    ),
  );
  expect(mockShowToast).toHaveBeenCalledWith("Membro cadastrado e alocado à obra", undefined, "success");
});

it("não oferece membro inativo para alocar, mas mostra inativo entre os alocados para remoção", async () => {
  obter.mockResolvedValue([
    { ...membro("m1", "Ana", "Pedreiro", "obra-1"), status: "INATIVO" },
    { ...membro("m6", "Gil", "Servente", null), status: "INATIVO" },
  ]);
  render(<EquipeDesignada orcamentoId="obra-1" />);

  expect(await screen.findByText("Inativo")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Remover Ana da obra" })).toBeInTheDocument();
  expect(screen.queryByRole("option", { name: /Gil/ })).not.toBeInTheDocument();
});
