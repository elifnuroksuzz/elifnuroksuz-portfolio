import { z } from "zod";
import { compareDates, isPartialDate } from "@/lib/dates";
import { isSafeUrl } from "@/lib/url";

const text = (max: number) => z.string().trim().max(max, `En fazla ${max} karakter olabilir.`).default("");
const required = (max: number) =>
  z.string().trim().min(1, "Bu alan boş bırakılamaz.").max(max, `En fazla ${max} karakter olabilir.`);
const url = z
  .string()
  .trim()
  .max(500, "Adres çok uzun.")
  .refine(isSafeUrl, "Geçerli bir adres yaz. Örnek: https://ornek.com")
  .default("");
const date = z.string().refine(isPartialDate, "Geçerli bir tarih seç.").default("");
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Renk #RRGGBB biçiminde olmalı.");
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,60}$/, "Kimlik yalnızca küçük harf, rakam ve tire içerebilir.");
const lines = z.array(required(600)).max(20).default([]);
const tags = z.array(required(60)).max(40).default([]);
const visible = z.boolean().default(true);

type Range = { start: string; end: string };
const endAfterStart = (value: Range) => !value.start || !value.end || compareDates(value.start, value.end) <= 0;
const rangeIssue = { path: ["end"], message: "Bitiş tarihi başlangıçtan önce olamaz." };

const experience = z
  .object({
    id,
    visible,
    role: required(120),
    company: text(120),
    location: text(80),
    url,
    start: date,
    end: date,
    ongoing: z.boolean().default(false),
    summary: text(800),
    bullets: lines,
    tech: tags,
    groups: z
      .array(z.object({ id, title: required(120), summary: text(400), tech: tags, bullets: lines }))
      .max(10)
      .default([]),
    onTimeline: z.boolean().default(true),
    timelineLabel: text(40),
  })
  .refine(endAfterStart, rangeIssue);

const project = z.object({
  id,
  visible,
  name: required(120),
  summary: text(400),
  status: text(60),
  date,
  url,
  urlLabel: text(60),
  repo: url,
  image: url,
  imageAlt: text(200),
  bullets: lines,
  tech: tags,
});

const education = z
  .object({
    id,
    visible,
    degree: required(160),
    school: text(120),
    url,
    start: date,
    end: date,
    ongoing: z.boolean().default(false),
    note: text(400),
    onTimeline: z.boolean().default(true),
    timelineLabel: text(40),
  })
  .refine(endAfterStart, rangeIssue);

const publication = z.object({
  id,
  visible,
  title: required(300),
  authors: text(300),
  venue: text(300),
  status: text(80),
  date,
  url,
  urlLabel: text(80),
  note: text(400),
  onTimeline: z.boolean().default(true),
  timelineLabel: text(40),
});

const volunteering = z
  .object({
    id,
    visible,
    role: required(120),
    organization: text(160),
    url,
    start: date,
    end: date,
    ongoing: z.boolean().default(false),
    note: text(400),
    onTimeline: z.boolean().default(true),
    timelineLabel: text(40),
  })
  .refine(endAfterStart, rangeIssue);

export const SECTION_TYPES = [
  "experience",
  "projects",
  "publications",
  "education",
  "skills",
  "certificates",
  "volunteering",
  "programs",
  "references",
  "custom",
] as const;

const section = z.object({
  id,
  type: z.enum(SECTION_TYPES),
  visible,
  title: required(80),
  inNav: z.boolean().default(false),
  navLabel: text(30),
  intro: text(600),
  body: text(6000),
});

export const contentSchema = z
  .object({
    profile: z.object({
      name: required(80),
      role: text(120),
      statement: required(240),
      intro: text(1200),
      photo: url,
      photoAlt: text(160),
      cv: url,
      cvLabel: text(40),
    }),
    contact: z.object({
      title: required(120),
      text: text(400),
      email: z.union([z.literal(""), z.email("Geçerli bir e-posta adresi yaz.")]).default(""),
      emailLabel: text(40),
      phone: text(30),
      location: text(80),
      links: z
        .array(z.object({ id, visible, label: required(40), url, inHero: z.boolean().default(false) }))
        .max(12)
        .default([]),
    }),
    timeline: z.object({
      visible,
      title: text(120),
      workLabel: required(30),
      studyLabel: required(30),
      publicationLabel: required(30),
      volunteerLabel: required(30),
      todayLabel: required(20),
    }),
    sections: z.array(section).max(20),
    experience: z.array(experience).max(40),
    projects: z.array(project).max(60),
    education: z.array(education).max(20),
    publications: z.array(publication).max(60),
    skills: z.array(z.object({ id, visible, label: required(60), items: tags })).max(20),
    certificates: z
      .array(z.object({ id, visible, name: required(160), issuer: text(120), date, url }))
      .max(60),
    volunteering: z.array(volunteering).max(40),
    programs: z
      .array(z.object({ id, visible, name: required(200), when: text(40), url }))
      .max(40),
    references: z
      .array(
        z.object({
          id,
          visible,
          name: required(100),
          title: text(160),
          contact: text(120),
          showContact: z.boolean().default(false),
        }),
      )
      .max(20),
    theme: z.object({ accent: color, academic: color, ink: color }),
    seo: z.object({
      siteUrl: z.url({ protocol: /^https?$/, message: "Site adresi https:// ile başlamalı." }),
      title: required(70),
      description: required(170),
    }),
    footer: z.object({ text: text(200) }),
  })
  .superRefine((value, context) => {
    const seen = new Map<string, string>();
    const check = (list: { id: string }[], name: string) =>
      list.forEach((item, index) => {
        if (seen.has(item.id)) {
          context.addIssue({
            code: "custom",
            path: [name, index, "id"],
            message: `"${item.id}" adresi sayfada iki kez kullanılmış.`,
          });
        }
        seen.set(item.id, name);
      });
    ["iletisim", "ust", "icerik", "takvim"].forEach((reserved) => seen.set(reserved, "page"));
    check(value.sections, "sections");
    check(value.experience, "experience");
    check(value.projects, "projects");
    check(value.education, "education");
    check(value.publications, "publications");
    check(value.volunteering, "volunteering");
  });

export type Content = z.infer<typeof contentSchema>;
export type Section = Content["sections"][number];
export type SectionType = (typeof SECTION_TYPES)[number];

export type ContentIssue = { path: string; message: string };

export function validateContent(
  value: unknown,
): { ok: true; content: Content } | { ok: false; issues: ContentIssue[] } {
  const result = contentSchema.safeParse(value);
  if (result.success) return { ok: true, content: result.data };
  return {
    ok: false,
    issues: result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: /^(Invalid|Too|Unrecognized|Expected)/.test(issue.message) ? "Bu değer geçerli değil." : issue.message,
    })),
  };
}
