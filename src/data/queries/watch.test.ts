import { expect, it } from "vitest";
import { checkedOn, officialLinks, regionalGuide, suggestedRegion } from "./watch";

it("keeps a single secure official link per platform", () => {
  const urls = [
    "http://www.crunchyroll.com/naruto",
    "https://crunchyroll.com/naruto?ref=abc",
    "https://netflix.com/title/70205012",
    "https://netflix.com.evil.example/title/1",
    "https://evil.example@netflix.com/title/1",
    "https://netflix.com/redirect?to=untrusted",
    "https://youtube.com/watch?v=abc",
    "javascript:alert(1)",
    "not a link",
  ];
  expect(
    officialLinks(urls.map((url) => ({ url, type: "STREAMING" }))),
  ).toEqual([
    { name: "Crunchyroll", href: "https://www.crunchyroll.com/naruto" },
    { name: "Netflix", href: "https://netflix.com/title/70205012" },
  ]);
  expect(officialLinks([{ type: "INFO", url: urls[0] }])).toEqual([]);
});

it("matches by region and exact title ID and expires old regional checks", () => {
  const now = Date.parse(checkedOn);
  expect(regionalGuide(21, "One Piece", "US", now).names).toContain("Netflix");
  expect(regionalGuide(21, "One Piece", "IN", now).names).not.toContain(
    "Netflix",
  );
  expect(regionalGuide(21, "One Piece", "CA", now).names).toBeUndefined();
  expect(
    regionalGuide(20, "Naruto", "US", now + 7 * 86400000).names,
  ).toBeUndefined();
  expect(regionalGuide(1234567, "A & B", "IN", now)).toEqual({
    names: undefined,
    href: "https://www.justwatch.com/in/search?q=A%20%26%20B",
  });
});

it("only suggests supported time zones, including both Indian aliases", () => {
  expect(suggestedRegion("Asia/Kolkata")).toBe("IN");
  expect(suggestedRegion("Asia/Calcutta")).toBe("IN");
  expect(suggestedRegion("America/New_York")).toBe("US");
  expect(suggestedRegion("America/Toronto")).toBe("CA");
  expect(suggestedRegion("UTC")).toBe("");
  expect(suggestedRegion("Asia/Dubai")).toBe("");
});
