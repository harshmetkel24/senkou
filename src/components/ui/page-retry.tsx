import { usePageTranslation } from "@/lib/i18n";
import { requestErrorLabel } from "@/lib/search-labels";
import { Button } from "./button";

export function PageRetry({ error, retry }: { error: Error; retry: () => void }) {
  const { t } = usePageTranslation("search");
  return (
    <div role="alert" className="flex flex-wrap items-center justify-center gap-3 py-5 text-sm text-[var(--slate-12)]">
      <p>{requestErrorLabel(t, error)}</p>
      <Button className="h-11" onClick={() => retry()}>{t("results.retryPage")}</Button>
    </div>
  );
}
