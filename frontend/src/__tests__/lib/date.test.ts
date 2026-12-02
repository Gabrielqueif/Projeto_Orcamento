import { hojeLocal, parseData } from "@/lib/date";

describe("date", () => {
  it("parseData lê AAAA-MM-DD como dia local, sem voltar um dia", () => {
    const d = parseData("2026-07-23");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 6, 23]);
  });

  it("parseData mantém timestamps completos", () => {
    expect(parseData("2026-07-23T12:00:00Z").getTime()).toBe(Date.parse("2026-07-23T12:00:00Z"));
  });

  it("hojeLocal usa a data local, não a UTC", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 6, 23, 22, 30));
    expect(hojeLocal()).toBe("2026-07-23");
    jest.useRealTimers();
  });
});
