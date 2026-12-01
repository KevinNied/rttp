const appDisplayModeQuery =
  "(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)";

export function readAppDisplayMode(): "app" | "browser" {
  const iosStandalone =
    "standalone" in navigator && navigator.standalone === true;

  return iosStandalone || window.matchMedia(appDisplayModeQuery).matches
    ? "app"
    : "browser";
}

export function subscribeToAppDisplayMode(onChange: () => void) {
  const media = window.matchMedia(appDisplayModeQuery);
  media.addEventListener("change", onChange);
  window.addEventListener("pageshow", onChange);

  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener("pageshow", onChange);
  };
}
