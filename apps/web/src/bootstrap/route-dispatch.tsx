import { render } from "preact";

export type WebRoute = "home" | "play" | "not-found";

export function routeForPathname(pathname: string): WebRoute {
  if (pathname === "/") return "home";
  if (pathname === "/play") return "play";
  return "not-found";
}

/** Keep the public entry graph and the playable graph split at the route boundary. */
export async function dispatchRoute(
  pathname: string = currentPathname()
): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;

  if (routeForPathname(pathname) === "play") {
    const [{ mountApp }] = await Promise.all([
      import("./mount-app"),
      import("../styles/index.css")
    ]);
    mountApp();
    return;
  }

  const [{ PublicHome, PublicNotFound }] = await Promise.all([
    import("../public-home"),
    import("../styles/public-home.css"),
    import("../styles/minimal-product-shell.css"),
    import("../styles/homepage-longform.css")
  ]);

  render(
    routeForPathname(pathname) === "home" ? <PublicHome /> : <PublicNotFound />,
    root
  );
}

function currentPathname(): string {
  return typeof window === "undefined" ? "/" : window.location.pathname;
}
