/**
 * Card "Diário de obra" da tela da obra: lista dos últimos registros, estado vazio e erro com nova tentativa.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DiarioResumoCard } from "@/components/diario/DiarioResumoCard";
import { getDiarios, type Diario, type DiarioListagem } from "@/lib/api/diario";

jest.mock("@/lib/api/diario", () => ({
  getDiarios: jest.fn(),
}));

// Formulário completo fica fora deste teste: o stub só dispara o fim do salvamento.
jest.mock("@/components/diario/DiarioFormModal", () => ({
  DiarioFormModal: ({ isOpen, onSaved }: { isOpen: boolean; onSaved: () => void }) => {
    const { createElement } = jest.requireActual<typeof import("react")>("react");
    return isOpen ? createElement("button", { type: "button", onClick: () => onSaved() }, "Simular salvamento") : null;
  },
}));

const getDiariosMock = getDiarios as jest.Mock;

const registro = (id: string, overrides: Partial<Diario> = {}): Diario => ({
  id,
  obra_id: "obra-1",
  data: "2026-11-15",
  titulo: "Concretagem da laje",
  atividades: "Concretagem do pavimento",
  tem_ocorrencia: false,
  clima: "CHUVA",
  equipe_presente: 8,
  responsavel: "Ana Souza",
  status: "ENVIADO",
  fotos: [],
  servicos: [],
  ...overrides,
});

const listagem = (registros: Diario[]): DiarioListagem => ({
  obra: {
    obra_id: "obra-1",
    nome: "Residencial Vista Verde",
    responsavel: "Carlos",
    progresso: 40,
    servicos: [],
  },
  registros,
});

beforeEach(() => {
  jest.clearAllMocks();
});

it("mostra os registros da obra com data, clima, status e responsável", async () => {
  getDiariosMock.mockResolvedValue(
    listagem([
      registro("d1"),
      registro("d2", { data: "2026-11-14", clima: "SOL", status: "APROVADO", responsavel: null }),
    ])
  );

  render(<DiarioResumoCard obraId="obra-1" />);

  expect(await screen.findByText(/15 DE NOV DE 2026/i)).toBeInTheDocument();
  expect(screen.getByText(/14 DE NOV DE 2026/i)).toBeInTheDocument();
  expect(screen.getAllByText("Chuva")).toHaveLength(1);
  expect(screen.getByText("Enviado")).toBeInTheDocument();
  expect(screen.getByText("Aprovado")).toBeInTheDocument();
  expect(screen.getByText("Ana Souza")).toBeInTheDocument();
  expect(screen.getByText("Sem responsável")).toBeInTheDocument();
  expect(getDiariosMock).toHaveBeenCalledWith("obra-1", 5);
});

it("leva à lista completa do diário", async () => {
  getDiariosMock.mockResolvedValue(listagem([registro("d1")]));

  render(<DiarioResumoCard obraId="obra-1" />);

  expect(await screen.findByRole("link", { name: "Ver todos" })).toHaveAttribute("href", "/empreendimentos/obra/obra-1/diario");
});

it("mostra o estado de carregamento enquanto busca", () => {
  getDiariosMock.mockReturnValue(new Promise(() => {}));

  render(<DiarioResumoCard obraId="obra-1" />);

  expect(screen.getByRole("status")).toHaveTextContent("Carregando diário da obra");
});

it("mostra mensagem de vazio quando a obra não tem registros", async () => {
  getDiariosMock.mockResolvedValue(listagem([]));

  render(<DiarioResumoCard obraId="obra-1" />);

  expect(await screen.findByText("Nenhum registro ainda.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Novo registro" })).toBeInTheDocument();
});

it("mostra erro amigável e tenta carregar de novo", async () => {
  const user = userEvent.setup();
  getDiariosMock
    .mockRejectedValueOnce(new TypeError("Failed to fetch"))
    .mockResolvedValueOnce(listagem([registro("d1")]));

  render(<DiarioResumoCard obraId="obra-1" />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar o diário desta obra.");
  expect(screen.queryByText("Failed to fetch")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

  await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  expect(await screen.findByText(/15 DE NOV DE 2026/i)).toBeInTheDocument();
  expect(getDiariosMock).toHaveBeenCalledTimes(2);
});

it("se a recarga após salvar falhar, mantém a lista com o aviso de erro acima", async () => {
  const user = userEvent.setup();
  getDiariosMock
    .mockResolvedValueOnce(listagem([registro("d1")]))
    .mockRejectedValueOnce(new TypeError("Failed to fetch"));

  render(<DiarioResumoCard obraId="obra-1" />);
  expect(await screen.findByText(/15 DE NOV DE 2026/i)).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Novo registro" }));
  await user.click(screen.getByRole("button", { name: "Simular salvamento" }));

  const aviso = await screen.findByRole("alert");
  expect(aviso).toHaveTextContent("Não foi possível carregar o diário desta obra.");
  expect(within(aviso).getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  expect(screen.getByText(/15 DE NOV DE 2026/i)).toBeInTheDocument();
  expect(screen.queryByText("Carregando diário da obra…")).not.toBeInTheDocument();
});
