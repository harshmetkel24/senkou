// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useDetailFocus } from "./use-detail-focus";

// Load the same React instance as Testing Library's CommonJS renderer.
vi.mock("react", async () => {
  const { createRequire } = await import("node:module");
  const react = createRequire(import.meta.url)("react");
  return { ...react, default: react };
});

it("returns to each opener and respects an explicit search focus target", () => {
  const input = document.createElement("input");
  const first = document.createElement("button");
  const second = document.createElement("button");
  document.body.append(input, first, second);
  const { result } = renderHook(() => useDetailFocus());
  for (const opener of [first, second]) {
    opener.focus();
    result.current.onOpenAutoFocus();
    input.focus();
    result.current.onCloseAutoFocus(new Event("close", { cancelable: true }));
    expect(document.activeElement).toBe(opener);
  }
  const search = renderHook(() => useDetailFocus(event => {
    event.preventDefault();
    input.focus();
  }));
  search.result.current.onOpenAutoFocus();
  search.result.current.onCloseAutoFocus(new Event("close", { cancelable: true }));
  expect(document.activeElement).toBe(input);
  input.remove();
  first.remove();
  second.remove();
});
