/** Every internal path in one place, so a page can move without hunting for links. */
export const HOME_PATH = "/";
export const PROJECTS_PATH = "/projects";
export const MODELS_PATH = "/models";
export const CONTACT_PATH = "/contact";
export const projectHref = (slug: string) => `${PROJECTS_PATH}/${slug}`;
export const areaHref = (area: string) => `${PROJECTS_PATH}?area=${area}`;
