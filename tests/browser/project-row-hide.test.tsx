import * as m from "@shared/i18n/messages.generated";
import { SMALLEST_WINDOW } from "@shared/smallestWindow";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { fakeBridge } from "./bridge";
import { seededHome, subscribed } from "./freshHome";
import { openWindow } from "./window";

// INF-22, the captain's "a cross mark which will remove it from the top panel ... nothing deleting
// from the system": each project pill in the open row carries a × that hides it, All projects has
// none, and the row, measured with every × and the hidden pill, keeps each slot clear of the next.

const PROJECTS = [
  { repoId: "repo-inf", name: "infinitary", key: "INF" },
  { repoId: "repo-web", name: "website", key: "WEB" },
  { repoId: "repo-lab", name: "quota-lab", key: "LAB" },
];

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect() ?? null;

function part(selector: string) {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`The window drew no ${selector}`);
  return page.elementLocator(element);
}

test("the × on a project pill hides it from the row, All projects has none, and the row keeps clear of its neighbours", async () => {
  const home = subscribed(await seededHome({ projects: PROJECTS }));
  const bridge = fakeBridge(home);
  const board = home["inf:tasks:board"];
  if (!board || typeof board === "function") throw new Error("The seeded home read no board");
  const web = board.projects.find((project) => project.key === "WEB");
  if (!web) throw new Error("The seeded board lists no website project");
  bridge.answer("inf:projects:row-hidden", (projectId, hidden) => {
    bridge.push("inf:tasks", {
      ...board,
      seq: board.seq + 1,
      projects: board.projects.map((project) =>
        project.id === projectId ? { ...project, rowHidden: hidden || undefined } : project,
      ),
    });
    return { id: projectId, name: web.name, hidden, changed: true };
  });
  await page.viewport(SMALLEST_WINDOW.width, SMALLEST_WINDOW.height);
  await openWindow(bridge);
  await expect.poll(() => document.querySelector("[data-project-focus-pill]")).not.toBeNull();
  await userEvent.click(part("[data-project-focus-pill]"));
  await expect.poll(() => document.querySelector("[data-project-focus-row]")).not.toBeNull();

  // The slots slide in on a stagger; measure them once they have come to rest.
  for (let left = 60; left > 0; left--) await nextFrame();

  // Section: a × for each project, none beside All projects, each named for its project.
  const hideLabels = [...document.querySelectorAll("[data-project-focus-hide]")].map((button) =>
    button.getAttribute("aria-label"),
  );
  expect(hideLabels.sort()).toEqual(
    PROJECTS.map((project) => m.shellProjectHide({ name: project.name })).sort(),
  );
  expect(document.querySelector('[data-pf-id="all"][data-project-focus-hide]')).toBeNull();

  // Section: the row is measured with the ×: no slot runs into the next, and the fold arrow ends the row.
  const slots = [...document.querySelectorAll<HTMLElement>(".fm-pf-slot")].map((slot) =>
    slot.getBoundingClientRect(),
  );
  expect(slots).toHaveLength(PROJECTS.length + 1);
  for (let at = 1; at < slots.length; at++)
    expect((slots[at] as DOMRect).left).toBeGreaterThanOrEqual((slots[at - 1] as DOMRect).right);
  expect((box("[data-project-focus-fold]") as DOMRect).left).toBeGreaterThanOrEqual(
    (slots.at(-1) as DOMRect).right,
  );

  // Section: pressing a × asks to hide that project, and its pill moves into the hidden menu.
  await userEvent.click(part('[data-project-focus-hide="WEB"]'));
  expect(bridge.requests("inf:projects:row-hidden")).toEqual([[web.id, true]]);
  await expect.poll(() => document.querySelector('[data-project-focus-option="WEB"]')).toBeNull();
  await expect
    .element(part("[data-project-focus-hidden]"))
    .toHaveTextContent(m.shellProjectHiddenCount({ count: 1 }));
});
