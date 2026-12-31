import { expect, it } from "vitest";
import { sanitizeDescription } from "./utils";

it("masks multi-line and inline AniList spoilers before formatting", () => {
  expect(
    sanitizeDescription(
      "**Hero**! ~!__secret__\nnext line!~ Bounty: ~!123!~ End.",
    ),
  ).toBe("Hero! [Spoiler hidden] Bounty: [Spoiler hidden] End.");
});

it("does not leak a truncated spoiler", () => {
  expect(sanitizeDescription("Intro ~!hidden detail")).toBe(
    "Intro [Spoiler hidden]",
  );
});
