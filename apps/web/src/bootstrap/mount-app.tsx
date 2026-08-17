import { render } from "preact";
import {
  AppShell,
  type AppShellProps
} from "../ui/app-shell/AppShell";
import {
  LEGACY_V7_SIMULATION_PROFILE,
  MVP_V12_SIMULATION_PROFILE
} from "../application/session/save-exchange";
import { readPlayEntryIntent } from "./play-entry-intent";

export function mountApp(props: AppShellProps = {}): void {
  const root = document.getElementById("app");
  if (!root) {
    throw new Error("找不到应用挂载节点 #app");
  }
  const runtimeProfile =
    props.runtimeProfile ??
    (window.location.pathname === "/play"
      ? MVP_V12_SIMULATION_PROFILE
      : LEGACY_V7_SIMULATION_PROFILE);
  const playEntryIntent =
    props.playEntryIntent !== undefined
      ? props.playEntryIntent
      : readPlayEntryIntent(window.location);
  render(
    <AppShell
      {...props}
      playEntryIntent={playEntryIntent}
      runtimeProfile={runtimeProfile}
    />,
    root
  );
}
