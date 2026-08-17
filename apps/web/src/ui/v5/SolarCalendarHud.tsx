import type {
  RuntimeSolarCalendarViewModel
} from "../../application/solar-calendar-view-model";
import { useTranslation } from "../../localization/localization-context";

const PHASE_ACCENT = {
  "calendar-phase.dawn": "#f5c490",
  "calendar-phase.daylight": "#f2b24b",
  "calendar-phase.dusk": "#c97e54",
  "calendar-phase.night": "#7b8796"
} as const;

export function SolarCalendarHud({
  calendar
}: {
  readonly calendar: RuntimeSolarCalendarViewModel;
}) {
  const t = useTranslation();
  if (calendar.status !== "available") {
    return (
      <section
        class="solar-calendar-hud is-unavailable"
        data-testid="solar-calendar-hud"
        data-solar-status="unavailable"
        data-solar-reason={calendar.reason}
        aria-label={t("ui.solar.unavailable")}
      >
        <span aria-hidden="true">☼</span>
        <strong>{t("ui.solar.unavailable")}</strong>
      </section>
    );
  }
  const hours = Math.floor(calendar.solarMinuteOfDay / 60);
  const minutes = calendar.solarMinuteOfDay % 60;
  const angle = Math.PI + calendar.dayProgressPermille / 1_000 * Math.PI;
  const markerX = 42 + Math.cos(angle) * 33;
  const markerY = 23 + Math.sin(angle) * 17;
  const phaseKey = `ui.solar.phase.${calendar.phase.phaseId.split(".").at(-1)}` as const;
  return (
    <section
      class="solar-calendar-hud"
      data-testid="solar-calendar-hud"
      data-solar-status="available"
      data-solar-tick={calendar.solarTick}
      data-solar-phase={calendar.phase.phaseId}
      data-solar-clarity={calendar.ambient.clarityPermille}
      style={{ "--solar-phase-accent": PHASE_ACCENT[calendar.phase.phaseId] }}
      aria-label={t("ui.solar.aria", {
        year: calendar.year,
        day: calendar.dayOfYear,
        time: `${pad(hours)}:${pad(minutes)}`,
        phase: t(phaseKey)
      })}
    >
      <span class="solar-calendar-date">
        <small>{t("ui.solar.year", { value: calendar.year })}</small>
        <strong>{t("ui.solar.day", { value: pad(calendar.dayOfYear, 3) })}</strong>
      </span>
      <svg class="solar-calendar-trajectory" viewBox="0 0 84 28" aria-hidden="true">
        <path d="M9 23 Q42 -8 75 23" />
        <circle cx={markerX} cy={markerY} r="4" />
      </svg>
      <span class="solar-calendar-time">
        <strong>{pad(hours)}:{pad(minutes)}</strong>
        <small aria-live="polite" aria-atomic="true">{t(phaseKey)}</small>
      </span>
    </section>
  );
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}
