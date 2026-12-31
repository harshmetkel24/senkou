// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import "@/lib/i18n";
import WhereToWatch from "./where-to-watch";

vi.mock("react", async () => {
  const { createRequire } = await import("node:module");
  const react = createRequire(import.meta.url)("react");
  return { ...react, default: react };
});

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: [
      { name: "Netflix", href: "https://www.netflix.com/title/80107103" },
      { name: "Sony LIV", href: "https://www.sonyliv.com/shows/example" },
    ],
  }),
}));

it("keeps a named provider link usable with missing or broken artwork", () => {
  localStorage.setItem("senkou-region", "");
  const { getByRole } = render(<WhereToWatch id={21} title="One Piece" />);
  const link = getByRole("link", { name: "Open Netflix in a new tab" });
  const image = link.querySelector("img")!;
  expect(image.getAttribute("src")).toBe("/providers/netflix.svg");
  expect(image.alt).toBe("");
  expect(link.textContent).toBe("");
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toContain("noopener");
  expect(getByRole("link", { name: /Sony LIV/ }).textContent).toBe("Sony LIV");

  link.focus();
  fireEvent.error(image);
  expect(document.activeElement).toBe(link);
  expect(link.textContent).toBe("Netflix");
  expect(link.getAttribute("href")).toBe("https://www.netflix.com/title/80107103");
});
