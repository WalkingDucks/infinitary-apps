import type { CoreServices } from "../coreServices";

/**
 * `inf:projects:rename` (INF-4220): name a project of several repositories,
 * and have the board read its projects again, so the project pill and a
 * task record's Project fact take the new name. The catalog's `project-name`
 * line writes its feed line and operation.
 */
export function renameProject(
  services: Pick<CoreServices, "repos" | "tasks">,
  projectId: string,
  name: string,
): { id: string; name: string; was: string } {
  const renamed = services.repos.renameProject(projectId, name);
  services.tasks.invalidatePresentation("projects");
  return renamed;
}

/**
 * `inf:projects:row-hidden`: hide a project from the top bar's project row,
 * or show it again, and have the board read its projects again so every
 * window and the phone Filter follow. Nothing but the mark changes.
 */
export function setProjectRowHidden(
  services: Pick<CoreServices, "tasks">,
  projectId: string,
  hidden: boolean,
): { id: string; name: string; hidden: boolean; changed: boolean } {
  const project = services.tasks.projects.get(projectId);
  const changed = services.tasks.projects.setRowHidden(projectId, hidden);
  if (!project || changed === null)
    throw new Error("That project is not here. It may have been removed.");
  if (changed) services.tasks.invalidatePresentation("projects");
  return { id: projectId, name: project.name, hidden, changed };
}
