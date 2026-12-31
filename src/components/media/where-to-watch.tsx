import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowSquareOut, ArrowUpRight, Globe } from "@phosphor-icons/react";
import {
  checkedOn,
  getWatchLinks,
  regionalGuide,
  regions,
  suggestedRegion,
} from "@/data/queries/watch";
import { Button } from "@/components/ui/button";

export default function WhereToWatch({
  id,
  title,
}: {
  id: number;
  title: string;
}) {
  const { t, i18n } = useTranslation("home");
  const [estimate] = useState(() => suggestedRegion());
  const [preference, setPreference] = useState(() => {
    try {
      const saved = localStorage.getItem("senkou-region");
      if (saved === "" || (saved && regions.includes(saved))) return saved;
    } catch {}
    return estimate ? "auto" : "";
  });
  const region = preference === "auto" ? estimate : preference;
  const countries = new Intl.DisplayNames([i18n.language], { type: "region" });
  const {
    data = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["official-platforms", id],
    queryFn: () => getWatchLinks(id),
    staleTime: 15 * 60_000,
    retry: false,
  });
  const { names, href } = regionalGuide(id, title, region);
  const links = names ? data.filter((link) => names.includes(link.name)) : data;

  return (
    <section
      aria-label={t("watch")}
      className="space-y-3 rounded-2xl border border-border bg-card p-4 text-[var(--slate-12)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">{t("watch")}</h3>
        <label className="flex min-w-0 max-w-full items-center gap-1 text-sm">
          <Globe aria-hidden />
          <select
            aria-label={t("region")}
            className="h-11 min-w-0 max-w-full rounded-lg border border-border bg-background px-2"
            value={preference}
            onChange={(e) => {
              setPreference(e.target.value);
              try {
                localStorage.setItem("senkou-region", e.target.value);
              } catch {}
            }}
          >
            {estimate && (
              <option value="auto">
                {t("autoRegion", { country: countries.of(estimate) })}
              </option>
            )}
            <option value="">{t(estimate ? "noRegion" : "region")}</option>
            {regions.map((code) => (
              <option key={code} value={code}>
                {countries.of(code)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {preference === "auto" && (
          <span className="block">{t("regionHint")}</span>
        )}
        {isPending
          ? t("checking")
          : isError
            ? t("lookupFailed")
            : !links.length
              ? t("noLinks")
              : names
                ? t("checked", { date: checkedOn })
                : t("unconfirmed")}
      </p>
      {isError && (
        <Button variant="outline" onClick={() => refetch()}>
          {t("retry")}
        </Button>
      )}
      {links.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {links.map(({ name, href }) => (
            <ProviderLink key={name} name={name} href={href} />
          ))}
        </div>
      )}
      {region && (
        <a
          className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary underline underline-offset-4"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("checkGuide", { region: countries.of(region) })}{" "}
          <ArrowSquareOut aria-hidden />
        </a>
      )}
      <p className="text-xs text-muted-foreground">{t("watchAccess")}</p>
    </section>
  );
}

const providerLogos: Record<string, string> = {
  Crunchyroll: "crunchyroll",
  Hulu: "hulu",
  Netflix: "netflix",
  HIDIVE: "hidive",
  "Disney+": "disneyplus",
  "Prime Video": "primevideo",
  "Apple TV": "appletv",
  Tubi: "tubi",
  Bilibili: "bilibili",
  iQIYI: "iqiyi",
  Hoopla: "hoopla",
};

function ProviderLink({ name, href }: { name: string; href: string }) {
  const { t } = useTranslation("home");
  const [failed, setFailed] = useState(false);
  const logo = providerLogos[name];
  const label = t("openPlatform", { name });

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="relative flex min-h-15 items-center justify-center rounded-xl border border-white/35 bg-neutral-950 px-2 py-3 text-center text-xs font-semibold text-white hover:border-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:transition-colors"
    >
      {logo && !failed ? (
        <img
          src={`/providers/${logo}.svg`}
          alt=""
          className="h-8 w-full max-w-14 object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        name
      )}
      <ArrowUpRight
        aria-hidden
        weight="bold"
        className="absolute top-1 right-1 size-3 text-white/70"
      />
    </a>
  );
}
