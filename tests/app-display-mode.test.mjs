import assert from "node:assert/strict";
import test from "node:test";

import {
  readAppDisplayMode,
  subscribeToAppDisplayMode,
} from "../src/infrastructure/browser/app-display-mode.ts";

function browserEnvironment(t, { displayMode = "browser", standalone } = {}) {
  const media = new EventTarget();
  const browser = new EventTarget();
  browser.matchMedia = (query) => {
    media.matches = query.includes(`(display-mode: ${displayMode})`);
    return media;
  };
  const descriptors = new Map(
    ["window", "navigator"].map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: browser,
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: standalone === undefined ? {} : { standalone },
  });
  t.after(() => {
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  return { browser, media };
}

test("detects installed-window modes without treating ordinary fullscreen as an app", (t) => {
  const { browser } = browserEnvironment(t);
  for (const mode of ["standalone", "minimal-ui", "window-controls-overlay"]) {
    browser.matchMedia = (query) => ({ matches: query.includes(`(display-mode: ${mode})`) });
    assert.equal(readAppDisplayMode(), "app");
  }
  browser.matchMedia = (query) => ({ matches: query.includes("(display-mode: fullscreen)") });
  assert.equal(readAppDisplayMode(), "browser");
});

test("uses the iOS standalone signal but does not infer installation from a browser tab", (t) => {
  browserEnvironment(t, { standalone: true });
  assert.equal(readAppDisplayMode(), "app");
  navigator.standalone = false;
  assert.equal(readAppDisplayMode(), "browser");
});

test("observes display changes and restored pages and releases both listeners", (t) => {
  const { browser, media } = browserEnvironment(t);
  let updates = 0;
  const unsubscribe = subscribeToAppDisplayMode(() => { updates++; });
  media.dispatchEvent(new Event("change"));
  browser.dispatchEvent(new Event("pageshow"));
  assert.equal(updates, 2);
  unsubscribe();
  media.dispatchEvent(new Event("change"));
  browser.dispatchEvent(new Event("pageshow"));
  assert.equal(updates, 2);
});
