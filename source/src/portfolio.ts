export type Media = { url: string; kind: "image" | "video" | "pdf" } | null;
export type ImageCrop = { x: number; y: number; zoom: number; fit?: "cover" | "contain" };
export type ExperienceCategory = "cdi" | "extra" | "ecole";
export type Experience = { id: string; category: ExperienceCategory; date: string; title: string; place: string; description: string; link?: string };
export type ProjectFolder = "cm" | "partenaires";
export type PartnerBrand = { id: string; name: string; description: string; url: string; logo: Media };
export type Project = { id: string; folder: ProjectFolder; title: string; category: string; description: string; media: Media; crop?: ImageCrop; video?: Media; videoUrl?: string; brands?: PartnerBrand[] };
export type FolderImage = { media: Media; crop?: ImageCrop };
export type TeamMember = { id: string; name: string; role: string; contact: string; portrait: Media; crop?: ImageCrop };
export type Portfolio = {
  name: string; role: string; location: string; headline: string; intro: string; about: string;
  email: string; instagram: string; instagramPersonal: string; hero: Media; heroCrop?: ImageCrop; cv: Media; experiences: Experience[]; projects: Project[]; team: TeamMember[];
  cmFolderCover?: FolderImage | null; marquesFolderCover?: FolderImage | null; archivedCmIntro?: Project | null;
};

export const folders: {id: ProjectFolder; title: string; subtitle: string}[] = [
  {id: "cm", title: "C&M BAR", subtitle: "Photos, cocktails et vidéos du projet."},
  {id: "partenaires", title: "Marques travaillées", subtitle: "Les rencontres et collaborations."},
];

export const initialTeam: TeamMember[] = [
  {id:"team-clement", name:"Clément", role:"Barman", contact:"", portrait:null},
  {id:"team-maxime", name:"Maxime", role:"Barman", contact:"", portrait:null},
  {id:"team-tom", name:"Tom", role:"Vidéaste", contact:"", portrait:null},
  {id:"team-victoire", name:"Victoire", role:"Photographe", contact:"", portrait:null},
];

export const experienceLinks: Record<string, string> = {
  "exp-2": "https://www.disneylandparis.com/fr-fr/hotels/disneys-newport-bay-club",
  "exp-3": "https://www.disneylandparis.com/fr-fr/restaurants/disney-village/billy-bobs-country-western-saloon",
  "exp-extra-skybar": "https://billetterie.psg.fr/fr/espace-vip/offres/all-bar-parc-des-princes",
  "exp-extra-brasserie": "https://www.thefork.fr/restaurant/le-comptoir-r295429",
  "exp-1": "https://www.ferrandi-paris.com/fr/formations-service-et-arts-de-la-table/formation-certicat-specialisation-metiers-bar",
  "exp-manhr": "https://lycee-edc.com/man-mhr/",
};

export const initialPortfolio: Portfolio = {
  name: "Clément Haubourdin",
  role: "Apprenti Barman/Mixologiste",
  location: "Paris · Serris",
  headline: "Le goût du détail,\nl’art de recevoir.",
  intro: "Étudiant passionné par la salle, le bar et la mixologie, je développe mon savoir-faire dans des environnements exigeants, notamment à Disneyland Paris.",
  about: "Je construis mon parcours autour d’une même envie : offrir une expérience soignée aux clients et aux professionnels, à travers le service, la création de cocktails et mes projets visuels. Je travaille en français et en anglais, niveau B2.",
  email: "clementhaubourdinpro@gmail.com",
  instagram: "https://www.instagram.com/cm_parisbartending/",
  instagramPersonal: "https://www.instagram.com/clement.haub/",
  hero: null,
  cv: null,
  marquesFolderCover: { media: { url: "/marques-couverture.jpg", kind: "image" }, crop: { x: 50, y: 50, zoom: 100, fit: "cover" } },
  experiences: [
    { id: "exp-2", category: "cdi", date: "Sept. 2026 — Aujourd’hui", title: "Apprenti barman", place: "Newport Bay Club · Disneyland Paris", description: "Développement des techniques de bar et de mixologie, préparation des boissons selon les standards de l’établissement, accueil et conseil à la clientèle, organisation du poste et respect des règles d’hygiène." },
    { id: "exp-3", category: "cdi", date: "Déc. 2023 — Août 2026", title: "Serveur / barman", place: "Billy Bob’s · Disneyland Paris", description: "Service et conseil auprès d’une clientèle internationale, en événementiel et lors des fortes affluences. Rapidité, rigueur et adaptation aux différents postes de service." },
    { id: "exp-extra-skybar", category: "extra", date: "Extra", title: "Barman", place: "Skybar · Parc des Princes, Paris", description: "Préparation et service des boissons auprès d’une clientèle événementielle, dans le respect des standards de service." },
    { id: "exp-extra-brasserie", category: "extra", date: "Extra", title: "Serveur", place: "Brasserie · Serris", description: "Accueil, prise de commandes et conseil à la clientèle, y compris pendant les périodes de forte affluence." },
    { id: "exp-1", category: "ecole", date: "2026 — 2027 · En cours", title: "Certification de spécialisation Métiers du bar", place: "FERRANDI Paris", description: "Formation en cours, en alternance." },
    { id: "exp-manhr", category: "ecole", date: "2025 — 2026", title: "Mise à niveau en hôtellerie-restauration", place: "Lycée Émilie du Châtelet · Serris", description: "Mise à niveau en hôtellerie-restauration (MANHR)." },
  ],
  projects: [],
  team: initialTeam,
};

const str = (value: unknown, max = 500) => typeof value === "string" ? value.slice(0, max) : "";
// Migrate only the folder field, keeping all stored project and portfolio data intact.
export function mergeCocktailFolders(value: Record<string, unknown>): Record<string, unknown> | null {
  if (!Array.isArray(value.projects)) return null;
  let changed = false;
  const projects = value.projects.map((item: unknown) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    const project = item as Record<string, unknown>;
    if (project.folder !== "cocktails") return item;
    changed = true;
    return { ...project, folder: "cm" };
  });
  return changed ? { ...value, projects } : null;
}
// Preserve the former introduction as an archive and keep its photo as the folder cover.
// Only fill partner associations once; an explicitly edited (even empty) list is respected.
export function migrateFolderPresentation(value: Record<string, unknown>): Record<string, unknown> | null {
  if (!Array.isArray(value.projects)) return null;
  let changed = false;
  let cmFolderCover = value.cmFolderCover;
  let archivedCmIntro = value.archivedCmIntro;
  const projects = value.projects.flatMap((item: unknown) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [item];
    const project = item as Record<string, unknown>;
    if (project.id === "project-1" && project.folder === "cm" && project.title === "C&M BAR") {
      changed = true;
      if (archivedCmIntro === undefined) archivedCmIntro = project;
      if (cmFolderCover === undefined && project.media) cmFolderCover = { media: project.media, crop: project.crop };
      return [];
    }
    if (project.folder !== "partenaires") return [item];
    let updated = project;
    if (project.id === "27733f50-bc99-4c41-be26-129381381560") {
      if (project.brands === undefined) updated = { ...updated, brands: [
        { id: "volcan", name: "Volcan", description: "Tequila", url: "https://www.volcan.com/", logo: null },
        { id: "whistlepig", name: "WhistlePig", description: "Whiskey", url: "https://www.whistlepigwhiskey.com/", logo: null },
      ] };
      if (project.category === "Professeur de Mixologie a Ferrandi PARIS ") updated = { ...updated, category: "Professeur de mixologie à FERRANDI Paris" };
    }
    if (project.id === "dc86fde3-bf4e-4a4c-a1b4-455f28d976af") {
      if (project.brands === undefined) updated = { ...updated, brands: [
        { id: "marie-brizard", name: "Marie Brizard", description: "Liqueurs", url: "https://mariebrizard.com/fr/", logo: null },
      ] };
      if (project.title === "Nathalie Hobe") updated = { ...updated, title: "Nathalie Hobé" };
      if (project.category === "Professeur de Gestion a Ferrandi PARIS") updated = { ...updated, category: "Professeure de gestion à FERRANDI Paris" };
      if (project.description === "Ambassadrice Marie Brizzard") updated = { ...updated, description: "Ambassadrice de Marie Brizard" };
    }
    if (updated !== project) changed = true;
    return [updated];
  });
  if (!changed) return null;
  return { ...value, projects, ...(cmFolderCover !== undefined ? { cmFolderCover } : {}), ...(archivedCmIntro !== undefined ? { archivedCmIntro } : {}) };
}
export function normalizeImageCrop(value: unknown): ImageCrop | undefined {
  if (!value || typeof value !== "object") return undefined;
  const crop = value as Record<string, unknown>;
  const clamp = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  return { x: clamp(crop.x, 0, 100, 50), y: clamp(crop.y, 0, 100, 50), zoom: clamp(crop.zoom, 100, 250, 100), fit: crop.fit === "contain" ? "contain" : "cover" };
}
export function experienceCategory(value: unknown, item: Record<string, unknown>): ExperienceCategory {
  if (value === "cdi" || value === "extra" || value === "ecole") return value;
  const id = str(item.id, 80);
  if (id === "exp-1" || id === "exp-manhr") return "ecole";
  if (id === "exp-extra-skybar" || id === "exp-extra-brasserie") return "extra";
  const text = [item.date, item.title, item.place].filter(v => typeof v === "string").join(" ").toLocaleLowerCase("fr");
  if (/école|ecole|lycée|lycee|ferrandi|formation|certification|mise à niveau|manhr/.test(text)) return "ecole";
  if (/extra|skybar|parc des princes|brasserie/.test(text)) return "extra";
  return "cdi";
}
const media = (value: unknown): Media => {
  if (!value || typeof value !== "object") return null;
  const m = value as Record<string, unknown>;
  if (typeof m.url !== "string" || (!/^\/api\/media\?id=[0-9a-f-]{36}$/i.test(m.url) && !(m.url === "/marques-couverture.jpg" && m.kind === "image")) || !["image", "video", "pdf"].includes(String(m.kind))) return null;
  return { url: m.url, kind: m.kind as "image" | "video" | "pdf" };
};
function normalizeProject(item: unknown, i: number): Project {
  const x = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  const id = str(x.id, 80) || `project-${i}`;
  const m = media(x.media), video = media(x.video);
  const folder: ProjectFolder = x.folder === "partenaires" ? "partenaires" : "cm";
  const brands = Array.isArray(x.brands) ? x.brands.slice(0, 12).map((item: unknown, index: number) => {
    const brand = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const logo = media(brand.logo);
    return { id: str(brand.id, 80) || `brand-${index}`, name: str(brand.name, 100), description: str(brand.description, 300), url: str(brand.url, 2000), logo: logo?.kind === "image" ? logo : null };
  }) : undefined;
  return { id, folder, title: str(x.title, 150), category: str(x.category, 150), description: str(x.description, 1000), media: m?.kind === "image" || m?.kind === "video" ? m : null, crop: normalizeImageCrop(x.crop), video: video?.kind === "video" ? video : null, videoUrl: str(x.videoUrl, 2000), ...(brands ? { brands } : {}) };
}
export function normalizePortfolio(value: unknown): Portfolio {
  if (!value || typeof value !== "object") throw new Error("Invalid portfolio");
  const raw = value as Record<string, unknown>;
  const merged = mergeCocktailFolders(raw) ?? raw;
  const v = migrateFolderPresentation(merged) ?? merged;
  const experiences = Array.isArray(v.experiences) ? v.experiences.slice(0, 30) : [];
  const projects = Array.isArray(v.projects) ? v.projects.slice(0, 30) : [];
  const team = Array.isArray(v.team) ? v.team.slice(0, 16) : initialTeam;
  const cover = v.cmFolderCover && typeof v.cmFolderCover === "object" ? v.cmFolderCover as Record<string, unknown> : null;
  const coverMedia = media(cover?.media);
  const marquesCover = v.marquesFolderCover && typeof v.marquesFolderCover === "object" ? v.marquesFolderCover as Record<string, unknown> : null;
  const marquesCoverMedia = media(marquesCover?.media);
  return {
    name: str(v.name, 100), role: str(v.role, 130), location: str(v.location, 100), headline: str(v.headline, 180),
    intro: str(v.intro, 1000), about: str(v.about, 2000), email: str(v.email, 150).replace(/[\r\n]/g, ""), instagram: str(v.instagram, 500), instagramPersonal: typeof v.instagramPersonal === "string" ? str(v.instagramPersonal, 500) : initialPortfolio.instagramPersonal,
    hero: media(v.hero)?.kind === "image" ? media(v.hero) : null,
    heroCrop: normalizeImageCrop(v.heroCrop),
    cv: ["pdf", "image"].includes(media(v.cv)?.kind || "") ? media(v.cv) : null,
    experiences: experiences.map((item: unknown, i: number) => { const x = (item && typeof item === "object" ? item : {}) as Record<string, unknown>; const id=str(x.id,80)||`exp-${i}`; return {id,category:experienceCategory(x.category,x),date:str(x.date,80),title:str(x.title,150),place:str(x.place,150),description:str(x.description,700),link:typeof x.link === "string" ? str(x.link,2000) : (experienceLinks[id] || "")}; }),
    projects: projects.map(normalizeProject),
    cmFolderCover: coverMedia?.kind === "image" ? { media: coverMedia, crop: normalizeImageCrop(cover?.crop) } : null,
    marquesFolderCover: marquesCoverMedia?.kind === "image" ? { media: marquesCoverMedia, crop: normalizeImageCrop(marquesCover?.crop) } : v.marquesFolderCover === null ? null : initialPortfolio.marquesFolderCover,
    archivedCmIntro: v.archivedCmIntro && typeof v.archivedCmIntro === "object" ? normalizeProject(v.archivedCmIntro, 0) : null,
    team: team.map((item: unknown, i: number) => { const x=(item && typeof item === "object" ? item : {}) as Record<string, unknown>; const portrait=media(x.portrait); return {id:str(x.id,80)||`team-${i}`,name:str(x.name,100),role:str(x.role,150),contact:str(x.contact,500),portrait:portrait?.kind === "image" ? portrait : null,crop:normalizeImageCrop(x.crop)}; }),
  };
}
