import { fetchAniList } from "@/lib/anilist-client";

const services: Record<string, string> = {
  "crunchyroll.com": "Crunchyroll",
  "netflix.com": "Netflix",
  "hulu.com": "Hulu",
  "hidive.com": "HIDIVE",
  "disneyplus.com": "Disney+",
  "primevideo.com": "Prime Video",
  "tv.apple.com": "Apple TV",
  "tubitv.com": "Tubi",
  "bilibili.tv": "Bilibili",
  "iq.com": "iQIYI",
  "sonyliv.com": "Sony LIV",
  "hotstar.com": "Hotstar",
  "hoopladigital.com": "Hoopla",
};

type Listing = { type: string; url: string };

export function officialLinks(listings: Listing[]) {
  const links = new Map<string, string>();
  for (const listing of listings) {
    if (listing.type !== "STREAMING" || !URL.canParse(listing.url)) continue;
    const url = new URL(listing.url);
    const host = url.hostname.replace(/^www\./, "");
    if (
      !Object.hasOwn(services, host) ||
      !/^https?:$/.test(url.protocol) ||
      url.username ||
      url.password ||
      url.port ||
      url.pathname === "/" ||
      /^\/(?:redirect|login|account|search|out)(?:\/|$)/i.test(url.pathname)
    )
      continue;
    url.protocol = "https:";
    url.search = "";
    const service = services[host];
    if (!links.has(service)) links.set(service, url.href);
  }
  return Array.from(links, ([name, href]) => ({ name, href }));
}

const canonical: Record<number, Record<string, string>> = {
  20: {
    Crunchyroll: "https://www.crunchyroll.com/series/GY9PJ5KWR/naruto",
    Hulu: "https://www.hulu.com/series/993d48dc-d507-47cb-8cca-23e6794f6f66",
  },
  21: {
    Crunchyroll: "https://www.crunchyroll.com/series/GRMG8ZQZR/one-piece",
    Hulu: "https://www.hulu.com/series/c7a08df6-d0d5-4dd3-afff-d1f90133cd4e",
  },
};

export async function getWatchLinks(id: number) {
  const { Media } = await fetchAniList<{
    Media: { externalLinks: Listing[] | null } | null;
  }>({
    query: `query OfficialPlatforms($id: Int!) {
      Media(id: $id, type: ANIME, isAdult: false) { externalLinks { type url } }
    }`,
    variables: { id },
  });
  return officialLinks(Media?.externalLinks ?? []).map(({ name, href }) => ({
    name,
    href: canonical[id]?.[name] ?? href,
  }));
}

export const regions = [
  "IN",
  "US",
  "AU",
  "BR",
  "CA",
  "FR",
  "DE",
  "GB",
  "JP",
  "MX",
  "PH",
  "SG",
];

export function suggestedRegion(
  zone = Intl.DateTimeFormat().resolvedOptions().timeZone,
) {
  if (zone === "Asia/Calcutta" || zone === "Asia/Kolkata") return "IN";
  if (!zone || zone === "UTC" || !Intl.Locale) return "";
  for (const code of regions) {
    const locale = new Intl.Locale("und-" + code) as Intl.Locale & {
      getTimeZones?: () => string[];
      timeZones?: string[];
    };
    if ((locale.getTimeZones?.() ?? locale.timeZones)?.includes(zone))
      return code;
  }
  return "";
}

// Only intersections with title links are shown. Source pages are linked beside each dated check.
const checked: Record<number, { slug: string; IN: string[]; US: string[] }> = {
  20: {
    slug: "naruto",
    IN: ["Netflix", "Crunchyroll"],
    US: ["Netflix", "Crunchyroll", "Hulu", "Tubi"],
  },
  21: {
    slug: "one-piece",
    IN: ["Crunchyroll"],
    US: ["Crunchyroll", "Netflix", "Hulu"],
  },
  154587: {
    slug: "frieren-beyond-journeys-end",
    IN: ["Crunchyroll", "Netflix"],
    US: ["Crunchyroll", "Netflix", "Hulu"],
  },
  1535: {
    slug: "death-note",
    IN: ["Netflix"],
    US: ["Netflix", "Hulu", "Tubi"],
  },
  16498: { slug: "attack-on-titan", IN: [], US: ["Hulu", "Crunchyroll"] },
  101922: {
    slug: "demon-slayer-kimetsu-no-yaiba",
    IN: ["Netflix", "Crunchyroll"],
    US: ["Netflix", "Crunchyroll", "Hulu"],
  },
};

export const checkedOn = "2026-12-30";
export function regionalGuide(
  id: number,
  title: string,
  region: string,
  now = Date.now(),
) {
  const item = checked[id];
  const age = now - Date.parse(checkedOn);
  const names =
    item &&
    (region === "IN" || region === "US") &&
    age >= 0 &&
    age < 7 * 86400000
      ? item[region]
      : undefined;
  const path = names
    ? "tv-show/" + item.slug
    : "search?q=" + encodeURIComponent(title);
  return {
    names,
    href: "https://www.justwatch.com/" + region.toLowerCase() + "/" + path,
  };
}
