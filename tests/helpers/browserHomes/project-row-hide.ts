import type { HomeRead } from "../browserFreshHome";
import seedProjects from "./project-focus-still-click";

/** The window sends no read with arguments for this home. */
export const asked: HomeRead[] = [];

type Project = { repoId: string; name: string; key: string };

/** Hosted projects with no tasks: the row's pills are what the test reads. */
export default function seed(userDataDir: string, { projects }: { projects: Project[] }): void {
  seedProjects(userDataDir, { projects, work: [], waitsOn: [] });
}
