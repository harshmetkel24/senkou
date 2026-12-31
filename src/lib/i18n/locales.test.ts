import { expect, it } from "vitest";
import i18n, { i18nNamespaces } from ".";

const keys = (value: object, path = ""): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    child && typeof child === "object"
      ? keys(child, path + key + ".")
      : [path + key],
  );

it("translates every English label into Japanese", () => {
  for (const ns of i18nNamespaces) {
    const [en, ja] = ["en", "ja"].map((lng) =>
      keys(i18n.getResourceBundle(lng, ns)).sort(),
    );
    expect(ja, ns).toEqual(en);
  }
});
