import { describe, expect, it } from "vitest";

import { htmlToParagraphs } from "@/lib/articles/html";
import { estimateReadingMinutes } from "@/lib/articles/reading-time";

describe("htmlToParagraphs", () => {
  it("estrae paragrafi da HTML TipTap", () => {
    const html =
      "<p>Primo paragrafo.</p><p>Secondo con <strong>grassetto</strong>.</p>";
    expect(htmlToParagraphs(html)).toEqual([
      "Primo paragrafo.",
      "Secondo con grassetto.",
    ]);
  });
});

describe("estimateReadingMinutes", () => {
  it("restituisce almeno 1 minuto", () => {
    expect(estimateReadingMinutes("<p>ciao</p>")).toBe(1);
  });

  it("scala con la lunghezza del testo", () => {
    const words = Array.from({ length: 400 }, (_, i) => `parola${i}`).join(" ");
    const minutes = estimateReadingMinutes(`<p>${words}</p>`);
    expect(minutes).toBeGreaterThanOrEqual(2);
  });
});