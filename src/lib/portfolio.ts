export type Skill = {
  name: string;
  label: string;
  category: string;
  description: string;
  color: string;
  icon: string;
};
export type Job = {
  company: string;
  title: string;
  href: string;
  logo: string;
  kind: string;
  location: string;
  start: string;
  end: string;
  description: string;
  resume: string;
  technologies: string[];
  responsibilities: string[];
  achievements: string[];
};
export type Portfolio = { experience: Job[]; skills: Skill[] };
export type Section = keyof Portfolio;
export type Content = Job | Skill;
export type Item = {
  id: string;
  section: Section;
  draft: Content;
  published: Content | null;
  revision: number;
  archived: boolean;
  history: { content: Content; saved: string; revision: number }[];
  edited_at: string;
};
export type Change =
  | { action: "order"; section: Section; before: string[]; after: string[] }
  | {
      action:
        | "draft"
        | "publish"
        | "unpublish"
        | "archive"
        | "restore"
        | "delete";
      section: Section;
      id: string;
      revision: number;
      content?: Content;
    };

export const icons = [
  "Apex",
  "LWC",
  "React",
  "Next.js",
  "TypeScript",
  "Node.js",
  "Postgres",
  "Docker",
  "Java",
  "C++",
  "Cloud",
  "Git",
  "Terminal",
  "Server",
  "Globe",
  "Layers",
  "Braces",
  "Initials",
];
export const colors = ["ivory", "orange", "graphite"];
export const bankSize = 10;
export const keyText = (s: Skill) => s.label || s.name;
export const itemTitle = (d: Content) => ("company" in d ? d.company : d.name);
export const indexText = (n: number) => String(n).padStart(2, "0");

export function month(value: string) {
  if (!value) return "Present";
  return new Date(value + "-01T00:00:00Z").toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
export function dates(job: Job) {
  return month(job.start) + " – " + month(job.end);
}
export function blank(section: Section): Content {
  return section === "skills"
    ? {
        name: "",
        category: "",
        description: "",
        label: "",
        color: "ivory",
        icon: "Initials",
      }
    : {
        company: "",
        title: "",
        start: "",
        end: "",
        href: "",
        location: "",
        kind: "",
        logo: "",
        description: "",
        resume: "",
        technologies: [],
        responsibilities: [],
        achievements: [],
      };
}

function text(value: unknown, field: string, max: number, required = false) {
  if (
    typeof value !== "string" ||
    value.includes("\0") ||
    value.trim().length > max
  )
    throw new Error(field + " must be at most " + max + " characters.");
  if (required && !value.trim())
    throw new Error("Enter " + field.toLowerCase() + ".");
  return value.trim();
}
function lines(input: unknown, name: string, max: number, length: number) {
  if (!Array.isArray(input) || input.length > max)
    throw new Error("Use up to " + max + " " + name + ".");
  return [...new Set(input.map((s) => text(s, name, length, true)))];
}

export function validate(
  section: Section,
  data: unknown,
  publishing: boolean,
): Content {
  if (!data || typeof data !== "object") throw new Error("Missing entry.");
  if (section === "skills") {
    const d = data as Skill;
    const name = text(d.name, "Skill name", 50, true);
    const label = text(d.label, "Key label", 10);
    if (publishing && !label && name.length > 10)
      throw new Error("Add a short key label for this skill.");
    if (!icons.includes(d.icon) || !colors.includes(d.color))
      throw new Error("Choose an icon and key color.");
    return {
      name,
      label,
      icon: d.icon,
      color: d.color,
      category: text(d.category, "Category", 32, publishing),
      description: text(d.description, "Description", 250, publishing),
    };
  }
  if (section !== "experience") throw new Error("Unknown section.");
  const d = data as Job;
  const start = text(d.start, "Start month", 7, publishing);
  const end = text(d.end, "End month", 7);
  if ([start, end].some((v) => v && !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(v)))
    throw new Error("Use a valid month and year.");
  if (end && start && end < start)
    throw new Error("The end date must follow the start date.");
  const href = text(d.href, "Company website", 500);
  if (href) {
    if (
      !URL.canParse(href) ||
      new URL(href).protocol !== "https:" ||
      new URL(href).username ||
      new URL(href).password
    )
      throw new Error("Use a secure https:// company website.");
  }
  const logo = text(d.logo, "Logo", 48);
  if (logo && !/^[0-9a-f-]{36}\.(png|jpeg|webp)$/.test(logo))
    throw new Error("Choose a valid company logo.");
  return {
    company: text(d.company, "Company", 80, true),
    title: text(d.title, "Job title", 90, publishing),
    href,
    start,
    end,
    logo,
    kind: text(d.kind, "Employment type", 32),
    location: text(d.location, "Location", 60),
    description: text(d.description, "Summary", 500, publishing),
    resume: text(d.resume, "Résumé description", 1500),
    technologies: lines(d.technologies, "technologies", 15, 50),
    responsibilities: lines(d.responsibilities, "responsibilities", 10, 240),
    achievements: lines(d.achievements, "achievements", 10, 240),
  };
}

// Explicitly allowlist what reaches the renderer, even after direct database edits.
export function readPublished(data: unknown): Portfolio {
  const p = data as Portfolio;
  if (!Array.isArray(p?.experience) || !Array.isArray(p.skills))
    throw new Error("Invalid portfolio.");
  return {
    experience: p.experience.map((v) => validate("experience", v, true) as Job),
    skills: p.skills.map((v) => validate("skills", v, true) as Skill),
  };
}
