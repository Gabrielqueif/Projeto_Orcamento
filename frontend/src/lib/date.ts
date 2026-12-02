/** Datas "AAAA-MM-DD" como data local. `new Date("AAAA-MM-DD")` lê UTC e volta um dia no Brasil. */
const SO_DATA = /^\d{4}-\d{2}-\d{2}$/;

export function parseData(valor: string): Date {
  if (!SO_DATA.test(valor)) return new Date(valor);
  const [ano, mes, dia] = valor.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

/** Hoje no fuso local como "AAAA-MM-DD" (toISOString usaria UTC e viraria o dia após 21h). */
export function hojeLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
