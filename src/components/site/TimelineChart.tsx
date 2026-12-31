import type { CSSProperties } from "react";
import type { Content, Section } from "@/content/schema";
import { formatRange } from "@/lib/dates";
import { buildTimeline, type LaneInput, type TimelineItem } from "@/lib/timeline";

type Source = {
  id: string;
  visible: boolean;
  onTimeline: boolean;
  timelineLabel: string;
  start: string;
  end: string;
  ongoing: boolean;
};

function toItems<T extends Source>(list: T[], name: (item: T) => string, detail: (item: T) => string): TimelineItem[] {
  return list
    .filter((item) => item.visible && item.onTimeline)
    .map((item) => ({
      id: item.id,
      label: item.timelineLabel || name(item),
      detail: [detail(item), formatRange(item.start, item.end, item.ongoing)].filter(Boolean).join(", "),
      start: item.start,
      end: item.end,
      ongoing: item.ongoing,
    }));
}

export function TimelineChart({ content, sections, today }: { content: Content; sections: Section[]; today: Date }) {
  const { timeline } = content;
  const has = (type: Section["type"]) => sections.some((section) => section.type === type);
  const lanes: LaneInput[] = [];

  // Bölümü gizlenen kayıtlar çizelgede de görünmez; tıklanınca gidecekleri yer yoktur.
  if (has("experience")) {
    lanes.push({
      kind: "work",
      label: timeline.workLabel,
      items: toItems(content.experience, (item) => item.company || item.role, (item) => item.role),
    });
  }
  if (has("education")) {
    lanes.push({
      kind: "study",
      label: timeline.studyLabel,
      items: toItems(content.education, (item) => item.degree, (item) => `${item.degree}, ${item.school}`),
    });
  }
  if (has("publications")) {
    lanes.push({
      kind: "publication",
      label: timeline.publicationLabel,
      items: toItems(
        content.publications.map((item) => ({ ...item, start: item.date, end: "", ongoing: false })),
        (item) => item.venue || item.title,
        (item) => item.title,
      ),
    });
  }
  if (has("volunteering")) {
    lanes.push({
      kind: "volunteer",
      label: timeline.volunteerLabel,
      items: toItems(content.volunteering, (item) => item.organization || item.role, (item) => item.role),
    });
  }

  const chart = buildTimeline(lanes, today);
  if (!chart) return null;

  return (
    <section
      className="timeline"
      id="takvim"
      aria-label={timeline.title || "Zaman çizelgesi"}
      style={{ "--years": chart.years.length } as CSSProperties}
    >
      <div className="wrap">
        {timeline.title && <h2 className="timeline-title">{timeline.title}</h2>}
        <div className="chart">
          <ol className="years" aria-hidden="true">
            {chart.years.map((year) => (
              <li key={year}>
                <span className="year-long">{year}</span>
                <span className="year-short">{String(year).slice(2)}</span>
              </li>
            ))}
          </ol>
          {chart.today !== null && (
            <div className="today" aria-hidden="true" style={{ "--at": `${chart.today}%` } as CSSProperties}>
              <span>{timeline.todayLabel}</span>
            </div>
          )}
          {chart.lanes.map((lane) => (
            <div key={lane.kind} className={`lane lane-${lane.kind}`} style={{ "--rows": lane.rows } as CSSProperties}>
              <h3>{lane.label}</h3>
              <ul>
                {lane.items.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      title={item.detail}
                      className={`bar bar-${item.placement}${item.point ? " bar-point" : ""}`}
                      style={
                        {
                          "--left": `${item.left}%`,
                          "--width": `${item.width}%`,
                          "--done": `${item.done}%`,
                          "--row": item.row,
                        } as CSSProperties
                      }
                    >
                      <span className="bar-shape" aria-hidden="true" />
                      <span className="bar-label">{item.label}</span>
                      <span className="sr-only">: {item.detail}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
