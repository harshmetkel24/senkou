import { expect, it } from "vitest";
import { readSearchWords } from "./search-words";

const read = (text: string) => readSearchWords(text, 2027);

it("reads filter words in English and Japanese", () => {
  const fall = {
    filters: { categories: ["anime"], season: "FALL", year: 2026 },
    rest: "",
    certain: true,
  };
  for (const text of ["fall 2026", "2026 Autumn", "2026年 秋", "2026年秋アニメ", "２０２６年秋"])
    expect(read(text)).toEqual(fall);
  expect(read("movie")).toMatchObject({
    filters: { format: "MOVIE" },
    certain: false,
  });
  expect(read("novel manga")?.filters).toEqual({
    categories: ["manga"],
    format: "NOVEL",
  });
});

it("splits a year from the title beside it", () => {
  expect(read("Naruto 2002")).toEqual({
    filters: { categories: ["anime"], year: 2002 },
    rest: "Naruto",
    certain: false,
  });
});

it("leaves ordinary titles and impossible filters alone", () => {
  for (const text of [
    "Summer Wars",
    "One Piece Film Red",
    "Naruto",
    "86",
    "1200",
    "2050",
    "manga 2026",
    "constructor",
    "春夏秋冬代行者",
    "",
  ])
    expect(read(text)).toBeUndefined();
});
