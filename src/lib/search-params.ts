import { z } from "zod";
import { SEARCH_SEASON_VALUES } from "@/lib/constants/search";

// Shared links get edited and truncated. A bad value is dropped, never an error page.
export const queryParam = z
  .union([z.string(), z.number()])
  .transform(
    (value) =>
      Array.from(String(value).trim()).slice(0, 60).join("").trim() || undefined,
  )
  .optional()
  .catch(undefined);

export const seasonParam = z
  .enum(SEARCH_SEASON_VALUES)
  .optional()
  .catch(undefined);

export const yearParam = z.coerce
  .number()
  .int()
  .min(1940)
  .max(2100)
  .optional()
  .catch(undefined);
