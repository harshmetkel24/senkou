import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Snowflake, Sparkle, X } from "@phosphor-icons/react";
import { seasonOn } from "./season";

export function SeasonDecoration() {
  const { t } = useTranslation("home");
  const [event, setEvent] = useState<ReturnType<typeof seasonOn>>();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let timer: number;
    function update() {
      const now = new Date();
      const current = seasonOn(now);
      setEvent(current);
      try {
        setHidden(localStorage.getItem("senkou-season-off") === current?.key);
      } catch {}
      clearTimeout(timer);
      timer = window.setTimeout(
        update,
        new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + 1,
        ).getTime() - now.getTime(),
      );
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  if (!event) return null;
  const Icon = event.theme === "christmas" ? Snowflake : Sparkle;
  const label = t(hidden ? "showSeason" : "hideSeason");
  return (
    <div className="season" data-season={hidden ? undefined : event.theme}>
      {!hidden && (
        <div className="sky" aria-hidden>
          <i />
          <i />
          <i />
        </div>
      )}
      <button
        className="season-switch"
        type="button"
        aria-label={label}
        title={label}
        onClick={() => {
          try {
            localStorage.setItem("senkou-season-off", hidden ? "" : event.key);
          } catch {}
          setHidden(!hidden);
        }}
      >
        <Icon weight="fill" aria-hidden />
        {!hidden && (
          <>
            {t(event.theme, { year: event.year })}
            <X weight="bold" aria-hidden />
          </>
        )}
      </button>
    </div>
  );
}
