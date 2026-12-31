import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { Content, Section } from "@/content/schema";
import { formatPartialDate, formatRange } from "@/lib/dates";
import { inline, Paragraphs } from "@/lib/richtext";
import { displayUrl, isExternal } from "@/lib/url";
import { TimelineChart } from "./TimelineChart";

const shown = <T extends { visible: boolean }>(items: T[]) => items.filter((item) => item.visible);

function Link({ href, children, className, download }: { href: string; children: ReactNode; className?: string; download?: boolean }) {
  const external = isExternal(href);
  return (
    <a
      href={href}
      className={className}
      download={download || undefined}
      {...(external ? { target: "_blank", rel: "noopener" } : {})}
    >
      {children}
    </a>
  );
}

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="bullets">
      {items.map((item, index) => (
        <li key={index}>{inline(item)}</li>
      ))}
    </ul>
  );
}

function Tech({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <p className="tech">
      <span className="sr-only">Kullanılan teknolojiler: </span>
      {items.join(", ")}
    </p>
  );
}

function Experience({ content }: { content: Content }) {
  return shown(content.experience).map((job) => (
    <article key={job.id} id={job.id} className="entry">
      <header className="entry-head">
        <h3>{job.role}</h3>
        <p className="entry-when">{formatRange(job.start, job.end, job.ongoing)}</p>
        <p className="entry-where">
          {job.url ? <Link href={job.url}>{job.company}</Link> : job.company}
          {job.location && `, ${job.location}`}
        </p>
      </header>
      <Paragraphs text={job.summary} />
      <Bullets items={job.bullets} />
      <Tech items={job.tech} />
      {job.groups.length > 0 && (
        <div className="groups">
          {job.groups.map((group) => (
            <section key={group.id} className="group">
              <h4>{group.title}</h4>
              {group.summary && <p className="group-summary">{inline(group.summary)}</p>}
              <Bullets items={group.bullets} />
              <Tech items={group.tech} />
            </section>
          ))}
        </div>
      )}
    </article>
  ));
}

function Projects({ content }: { content: Content }) {
  return (
    <div className="projects">
      {shown(content.projects).map((project) => (
        <article key={project.id} id={project.id} className="project">
          {project.image && (
            <Image
              className="project-image"
              src={project.image}
              alt={project.imageAlt}
              width={960}
              height={600}
              sizes="(min-width: 900px) 420px, 90vw"
              unoptimized={isExternal(project.image)}
            />
          )}
          <h3>{project.name}</h3>
          {project.summary && <p className="project-summary">{inline(project.summary)}</p>}
          {(project.status || project.date) && (
            <p className="project-status">
              {[project.status, formatPartialDate(project.date)].filter(Boolean).join(", ")}
            </p>
          )}
          <Bullets items={project.bullets} />
          <Tech items={project.tech} />
          {(project.url || project.repo) && (
            <p className="links">
              {project.url && <Link href={project.url}>{project.urlLabel || displayUrl(project.url)}</Link>}
              {project.repo && (
                <Link href={project.repo}>
                  Kaynak kodu<span className="sr-only">: {project.name}</span>
                </Link>
              )}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}

function Publications({ content }: { content: Content }) {
  return shown(content.publications).map((item) => (
    <article key={item.id} id={item.id} className="entry publication">
      <h3>{item.title}</h3>
      {item.authors && <p>{inline(item.authors)}</p>}
      {item.venue && <p className="entry-where">{inline(item.venue)}</p>}
      {(item.status || item.date) && (
        <p className="publication-status">{[item.status, formatPartialDate(item.date)].filter(Boolean).join(", ")}</p>
      )}
      <Paragraphs text={item.note} />
      {item.url && (
        <p className="links">
          <Link href={item.url}>{item.urlLabel || displayUrl(item.url)}</Link>
        </p>
      )}
    </article>
  ));
}

function Education({ content }: { content: Content }) {
  return shown(content.education).map((item) => (
    <article key={item.id} id={item.id} className="entry entry-short">
      <header className="entry-head">
        <h3>{item.degree}</h3>
        <p className="entry-when">{formatRange(item.start, item.end, item.ongoing)}</p>
        <p className="entry-where">{item.url ? <Link href={item.url}>{item.school}</Link> : item.school}</p>
      </header>
      <Paragraphs text={item.note} />
    </article>
  ));
}

function Skills({ content }: { content: Content }) {
  return (
    <dl className="skills">
      {shown(content.skills).map((group) => (
        <div key={group.id}>
          <dt>{group.label}</dt>
          <dd>{group.items.join(", ")}</dd>
        </div>
      ))}
    </dl>
  );
}

function PlainList({ items }: { items: { id: string; main: ReactNode; side?: string; when?: string; anchor?: boolean }[] }) {
  return (
    <ul className="plain-list">
      {items.map((item) => (
        <li key={item.id} id={item.anchor ? item.id : undefined}>
          <span className="plain-main">
            {item.main}
            {item.side && <span className="plain-side">{item.side}</span>}
          </span>
          {item.when && <span className="plain-when">{item.when}</span>}
        </li>
      ))}
    </ul>
  );
}

function SectionBody({ section, content }: { section: Section; content: Content }) {
  switch (section.type) {
    case "experience":
      return <Experience content={content} />;
    case "projects":
      return <Projects content={content} />;
    case "publications":
      return <Publications content={content} />;
    case "education":
      return <Education content={content} />;
    case "skills":
      return <Skills content={content} />;
    case "certificates":
      return (
        <PlainList
          items={shown(content.certificates).map((item) => ({
            id: item.id,
            main: item.url ? <Link href={item.url}>{item.name}</Link> : item.name,
            side: item.issuer,
            when: formatPartialDate(item.date),
          }))}
        />
      );
    case "volunteering":
      return (
        <PlainList
          items={shown(content.volunteering).map((item) => ({
            id: item.id,
            anchor: true,
            main: item.role,
            side: [item.organization, item.note].filter(Boolean).join(". "),
            when: formatRange(item.start, item.end, item.ongoing),
          }))}
        />
      );
    case "programs":
      return (
        <PlainList
          items={shown(content.programs).map((item) => ({
            id: item.id,
            main: item.url ? <Link href={item.url}>{item.name}</Link> : item.name,
            when: item.when,
          }))}
        />
      );
    case "references":
      return (
        <PlainList
          items={shown(content.references).map((item) => ({
            id: item.id,
            main: item.name,
            side: item.title,
            when: item.showContact ? item.contact : "",
          }))}
        />
      );
    case "custom":
      return (
        <div className="prose">
          <Paragraphs text={section.body} />
        </div>
      );
  }
}

/** Gösterecek bir şeyi olmayan bölüm başlığıyla birlikte gizlenir. */
export function hasContent(section: Section, content: Content): boolean {
  if (section.intro) return true;
  if (section.type === "custom") return section.body.trim() !== "";
  return shown(content[section.type] as { visible: boolean }[]).length > 0;
}

export function Site({ content, today }: { content: Content; today: Date }) {
  const { profile, contact, theme } = content;
  const sections = shown(content.sections).filter((section) => hasContent(section, content));
  const nav = sections.filter((section) => section.inNav);
  const links = shown(contact.links).filter((link) => link.url);
  const vars = { "--accent": theme.accent, "--academic": theme.academic, "--ink": theme.ink } as CSSProperties;

  return (
    <div className="site" style={vars}>
      <a className="skip" href="#icerik">
        İçeriğe geç
      </a>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <a className="topbar-name" href="#ust">
            {profile.name}
          </a>
          <nav aria-label="Bölümler">
            <ul>
              {nav.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.navLabel || section.title}</a>
                </li>
              ))}
              <li>
                <a href="#iletisim">İletişim</a>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main id="icerik">
        <div className="hero wrap" id="ust">
          <div className="hero-text">
            <h1>{profile.name}</h1>
            <p className="statement">{profile.statement}</p>
            <div className="hero-intro">
              <Paragraphs text={profile.intro} />
            </div>
            <div className="actions">
              {contact.email && (
                <a className="button" href={`mailto:${contact.email}`}>
                  {contact.emailLabel || "E-posta gönder"}
                </a>
              )}
              {profile.cv && (
                <Link className="button button-quiet" href={profile.cv} download={!isExternal(profile.cv)}>
                  {profile.cvLabel || "CV'yi indir"}
                </Link>
              )}
              {links
                .filter((link) => link.inHero)
                .map((link) => (
                  <Link key={link.id} href={link.url} className="action-link">
                    {link.label}
                  </Link>
                ))}
            </div>
          </div>
          {profile.photo && (
            <div className="portrait">
              <Image
                src={profile.photo}
                alt={profile.photoAlt}
                width={1400}
                height={1600}
                sizes="(min-width: 940px) 500px, 90vw"
                quality={85}
                priority
                unoptimized={isExternal(profile.photo)}
              />
            </div>
          )}
        </div>

        {content.timeline.visible && <TimelineChart content={content} sections={sections} today={today} />}

        {sections.map((section) => (
          <section key={section.id} id={section.id} className="section wrap" aria-labelledby={`${section.id}-baslik`}>
            <h2 id={`${section.id}-baslik`}>{section.title}</h2>
            <div className="section-body">
              {section.intro && (
                <div className="section-intro">
                  <Paragraphs text={section.intro} />
                </div>
              )}
              <SectionBody section={section} content={content} />
            </div>
          </section>
        ))}
      </main>

      <footer className="contact" id="iletisim">
        <div className="wrap contact-inner">
          <h2>{contact.title}</h2>
          <div className="contact-body">
            <Paragraphs text={contact.text} />
            {contact.email && (
              <a className="contact-email" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            )}
            <ul className="contact-list">
              {contact.phone && (
                <li>
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}</a>
                </li>
              )}
              {links.map((link) => (
                <li key={link.id}>
                  <Link href={link.url}>{link.label}</Link>
                </li>
              ))}
              {contact.location && <li className="contact-place">{contact.location}</li>}
            </ul>
          </div>
          {content.footer.text && <p className="colophon">{inline(content.footer.text)}</p>}
        </div>
      </footer>
    </div>
  );
}
