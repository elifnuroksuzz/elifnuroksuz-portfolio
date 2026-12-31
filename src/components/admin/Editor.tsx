"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { logout, publish } from "@/app/admin/actions";
import { getIn, prepareContent, setIn, type Path } from "@/content/edit";
import { panels, type Panel } from "@/content/fields";
import { validateContent, type Content, type ContentIssue } from "@/content/schema";
import { EditorContext, type EditorApi } from "./context";
import { FieldSet } from "./fields";
import { ListEditor } from "./ListEditor";
import { PreviewPane } from "./PreviewPane";
import { FilesPanel, HistoryPanel } from "./Tools";

const TOOLS = [
  { id: "dosyalar", title: "Dosyalar", description: "Yüklediğin görseller ve PDF'ler." },
  { id: "gecmis", title: "Geçmiş ve yedek", description: "Yayınladığın son 50 sürüm. Birini açmak siteyi değiştirmez, kaydedince yayına girer." },
] as const;

const GROUPS = ["Sayfa", "İçerik", "Ayarlar"] as const;

type Toast = { message: string; undo?: boolean; key: number };
type Problem = { text: string; action?: { label: string; run: () => void } };

function panelKeys(panel: Panel): string[] {
  return panel.kind === "list" ? [panel.key] : panel.parts.map((part) => part.key);
}

export function Editor({ initialContent, initialVersion, initialUpdatedAt }: { initialContent: Content; initialVersion: number; initialUpdatedAt: string | null }) {
  const [content, setContent] = useState(initialContent);
  const [saved, setSaved] = useState(initialContent);
  const [version, setVersion] = useState(initialVersion);
  const [savedAt, setSavedAt] = useState(initialUpdatedAt);
  const [history, setHistory] = useState<Content[]>([]);
  const [issues, setIssues] = useState<ContentIssue[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState<string>("profil");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [draftKeys, setDraftKeys] = useState<ReadonlyMap<string, string>>(new Map());
  const form = useRef<HTMLDivElement>(null);

  const dirty = content !== saved;

  const notify = useCallback((message: string, undo = false) => setToast({ message, undo, key: Date.now() }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.undo ? 9000 : 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const api = useMemo<EditorApi>(() => {
    const clear = (path: Path) => {
      const prefix = path.join(".");
      setIssues((current) =>
        current.some((issue) => issue.path === prefix || issue.path.startsWith(`${prefix}.`))
          ? current.filter((issue) => issue.path !== prefix && !issue.path.startsWith(`${prefix}.`))
          : current,
      );
    };
    return {
      get: (path) => getIn(content, path),
      set: (path, value) => {
        setContent((current) => setIn(current, path, value));
        clear(path);
      },
      change: (path, value, message) => {
        setHistory((current) => [...current.slice(-29), content]);
        setContent((current) => setIn(current, path, value));
        clear(path);
        if (message) notify(message, true);
      },
      issue: (path) => issues.find((issue) => issue.path === path.join("."))?.message,
      hasIssueUnder: (path) => issues.some((issue) => issue.path.startsWith(`${path.join(".")}.`)),
      notify: (message) => notify(message),
      stableKey: (id) => draftKeys.get(id) ?? id,
    };
  }, [content, issues, notify, draftKeys]);

  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setHistory((current) => current.slice(0, -1));
    setContent(previous);
    setIssues([]);
    notify("Son değişiklik geri alındı.");
  };

  const load = (next: Content, message: string) => {
    setHistory((current) => [...current.slice(-29), content]);
    setContent(next);
    setIssues([]);
    notify(message);
  };

  const showIssues = (found: ContentIssue[]) => {
    setIssues(found);
    const root = found[0]?.path.split(".")[0] ?? "";
    const panel = panels.find((entry) => panelKeys(entry).includes(root));
    if (panel) setActive(panel.id);
    setProblem({ text: found.length === 1 ? "Bir alan düzeltilmeli." : `${found.length} alan düzeltilmeli.` });
    setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 60);
  };

  const save = async (base = version) => {
    if (saving) return;
    setProblem(null);
    setToast(null);
    const renames = new Map(draftKeys);
    const next = prepareContent(content, (from, to) => renames.set(to, from));
    setDraftKeys(renames);
    const checked = validateContent(next);
    setContent(next);
    if (!checked.ok) return showIssues(checked.issues);

    setSaving(true);
    const result = await publish(checked.content, base).catch(() => ({ status: "error" as const }));
    setSaving(false);

    switch (result.status) {
      case "saved":
        // Kayıt sürerken yazılanlar kaybolmaz; yalnızca gönderilen içerik kaydedilmiş sayılır.
        setContent((current) => (current === next ? result.content : current));
        setSaved(result.content);
        setVersion(result.version);
        setSavedAt(new Date().toISOString());
        setIssues([]);
        notify("Yayınlandı.");
        break;
      case "invalid":
        showIssues(result.issues);
        break;
      case "conflict":
        setProblem({
          text: "Site bu sırada başka bir sekmeden değiştirilmiş. Yayınlarsan oradaki değişikliklerin üzerine yazılır.",
          action: { label: "Yine de yayınla", run: () => void save(result.currentVersion) },
        });
        break;
      case "signed-out":
        setProblem({
          text: "Oturumun kapanmış. Yeni sekmede giriş yap, sonra buradan tekrar kaydet. Yazdıkların burada duruyor.",
          action: { label: "Giriş sayfasını aç", run: () => window.open("/admin", "_blank") },
        });
        break;
      default:
        setProblem({ text: "Kaydedilemedi. İnternetini kontrol edip yeniden dene. Yazdıkların burada duruyor." });
    }
  };

  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const panel = panels.find((entry) => entry.id === active);
  const tool = TOOLS.find((entry) => entry.id === active);
  const badPanels = new Set(
    panels.filter((entry) => panelKeys(entry).some((key) => issues.some((issue) => issue.path.split(".")[0] === key))).map((entry) => entry.id),
  );
  const anchor = panel?.anchor;
  const scrollTo = !anchor ? undefined : "id" in anchor ? anchor.id : content.sections.find((section) => section.type === anchor.section)?.id;

  const go = (id: string) => {
    setActive(id);
    form.current?.scrollTo({ top: 0 });
  };

  return (
    <EditorContext.Provider value={api}>
      <div className="admin" data-preview={previewOpen || undefined}>
        <header className="bar">
          <p className="bar-title">Yönetim paneli</p>
          <p className="bar-status" role="status">
            {saving ? "Yayınlanıyor" : dirty ? "Yayınlanmamış değişiklik var" : savedAt ? "Tüm değişiklikler yayında" : "Site ilk içerikle yayında"}
          </p>
          <div className="bar-actions">
            <button type="button" className="btn preview-toggle" aria-pressed={previewOpen} onClick={() => setPreviewOpen((value) => !value)}>
              {previewOpen ? "Forma dön" : "Önizleme"}
            </button>
            { }
            <a className="btn site-link" href="/" target="_blank">
              Siteyi aç
            </a>
            <button type="button" className="btn" disabled={history.length === 0} onClick={undo}>
              Geri al
            </button>
            <button type="button" className="btn btn-primary" disabled={!dirty || saving} onClick={() => void save()}>
              Kaydet ve yayınla
            </button>
          </div>
        </header>

        {problem && (
          <div className="problem" role="alert">
            <p>{problem.text}</p>
            {problem.action && (
              <button type="button" className="btn btn-small" onClick={problem.action.run}>
                {problem.action.label}
              </button>
            )}
            <button type="button" className="btn btn-small" onClick={() => setProblem(null)}>
              Kapat
            </button>
          </div>
        )}

        <nav className="menu" aria-label="Panel bölümleri">
          {GROUPS.map((group) => (
            <div key={group} className="menu-group">
              <h2>{group}</h2>
              <ul>
                {panels
                  .filter((entry) => entry.group === group)
                  .map((entry) => (
                    <li key={entry.id}>
                      <button type="button" aria-current={active === entry.id ? "page" : undefined} data-bad={badPanels.has(entry.id) || undefined} onClick={() => go(entry.id)}>
                        {entry.title}
                        {badPanels.has(entry.id) && <span className="sr-only">, düzeltilmesi gereken alan var</span>}
                      </button>
                    </li>
                  ))}
                {group === "Ayarlar" &&
                  TOOLS.map((entry) => (
                    <li key={entry.id}>
                      <button type="button" aria-current={active === entry.id ? "page" : undefined} onClick={() => go(entry.id)}>
                        {entry.title}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
          <form action={logout}>
            <button
              type="submit"
              onClick={(event) => {
                if (dirty && !window.confirm("Yayınlanmamış değişikliklerin silinecek. Çıkış yapılsın mı?")) event.preventDefault();
              }}
            >
              Çıkış yap
            </button>
          </form>
        </nav>

        <main className="form" ref={form} key={active}>
          <h1>{panel?.title ?? tool?.title}</h1>
          <p className="form-about">{panel?.description ?? tool?.description}</p>
          {panel?.kind === "object" &&
            panel.parts.map((part) => (
              <section key={part.key} className="part">
                {part.title && <h2>{part.title}</h2>}
                <FieldSet fields={part.fields} path={[part.key]} />
              </section>
            ))}
          {panel?.kind === "list" && (
            <ListEditor
              list={panel.list}
              path={[panel.key]}
              locked={
                panel.key === "sections"
                  ? (item) => (item.type === "custom" ? undefined : "Bu bölümün kayıtlarını soldaki İçerik menüsünden düzenle. İstemiyorsan gizleyebilirsin.")
                  : undefined
              }
            />
          )}
          {active === "dosyalar" && <FilesPanel draft={content} />}
          {active === "gecmis" && <HistoryPanel draft={content} version={version} onLoad={load} />}
        </main>

        <PreviewPane content={content} scrollTo={scrollTo} />

        <div className="toast-area" role="status" aria-live="polite">
          {toast && (
            <div className="toast" key={toast.key}>
              <span>{toast.message}</span>
              {toast.undo && history.length > 0 && (
                <button type="button" onClick={undo}>
                  Geri al
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </EditorContext.Provider>
  );
}
