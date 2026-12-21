import { SMALLEST_WINDOW } from "@shared/smallestWindow";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { fakeBridge } from "./bridge";
import { seededHome, subscribed } from "./freshHome";
import { openWindow } from "./window";

// INF-22 review: a hide the home refuses (an older home, a lost link) keeps the pill and the focus in
// the row and says why, instead of failing silently.

const PROJECTS = [
  { repoId: "repo-inf", name: "infinitary", key: "INF" },
  { repoId: "repo-web", name: "website", key: "WEB" },
  { repoId: "repo-lab", name: "quota-lab", key: "LAB" },
];

function part(selector: string) {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`The window drew no ${selector}`);
  return page.elementLocator(element);
}

test("a refused hide leaves the project's pill in the row and says why", async () => {
  const home = subscribed(await seededHome({ projects: PROJECTS }));
  const bridge = fakeBridge(home);
  bridge.answer("inf:projects:row-hidden", () =>
    Promise.reject(new Error("The home is too old to hide a project.")),
  );
  await page.viewport(SMALLEST_WINDOW.width, SMALLEST_WINDOW.height);
  await openWindow(bridge);
  await expect.poll(() => document.querySelector("[data-project-focus-pill]")).not.toBeNull();
  await userEvent.click(part("[data-project-focus-pill]"));
  await expect.poll(() => document.querySelector("[data-project-focus-row]")).not.toBeNull();
  await userEvent.click(part('[data-project-focus-hide="WEB"]'));
  await expect
    .element(part("[data-project-focus-failure]"))
    .toHaveTextContent("The home is too old to hide a project.");
  expect(document.querySelector('[data-project-focus-option="WEB"]')).not.toBeNull();
});
