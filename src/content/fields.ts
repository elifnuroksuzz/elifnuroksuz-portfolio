import type { Content, SectionType } from "./schema";

/**
 * Panelin formları buradan üretilir. Şemaya yeni bir alan eklendiğinde buraya da
 * eklenmesi gerekir; tests/fields.test.ts eksik alanı yakalar.
 */
type Base = { key: string; label: string; help?: string; half?: boolean; showIf?: (item: Record<string, unknown>) => boolean };

export type Field = Base &
  (
    | { type: "text" | "email" | "tel" | "url"; placeholder?: string }
    | { type: "textarea"; rows?: number; placeholder?: string }
    | { type: "toggle" }
    | { type: "date" }
    | { type: "color" }
    | { type: "tags" }
    | { type: "lines"; itemName: string }
    | { type: "image" }
    | { type: "file" }
    | ListSpec
  );

export type ListSpec = {
  type: "list";
  itemName: string;
  titleKey: string;
  subtitleKey?: string;
  empty: () => Record<string, unknown>;
  fields: Field[];
};

export type Panel = {
  id: string;
  title: string;
  group: "Sayfa" | "İçerik" | "Ayarlar";
  description: string;
  /** Önizlemenin bu panel açılınca kaydırılacağı bölüm türü ya da kimliği. */
  anchor?: { section: SectionType } | { id: string };
} & ({ kind: "object"; parts: { key: keyof Content; title?: string; fields: Field[] }[] } | { kind: "list"; key: keyof Content; list: ListSpec });

const timelineFields: Field[] = [
  { key: "onTimeline", type: "toggle", label: "Takvimde göster" },
  {
    key: "timelineLabel",
    type: "text",
    label: "Takvimdeki kısa adı",
    help: "Boş bırakırsan kurum adı yazılır.",
    showIf: (item) => item.onTimeline === true,
  },
];

const rangeFields: Field[] = [
  { key: "start", type: "date", label: "Başlangıç", half: true },
  { key: "end", type: "date", label: "Bitiş", half: true, help: "Devam ediyorsa boş bırakabilir ya da beklenen tarihi yazabilirsin." },
  { key: "ongoing", type: "toggle", label: "Devam ediyor" },
];

const formatHelp = "Paragraf ayırmak için boş satır bırak. **kalın** ve [yazı](https://adres) kullanabilirsin.";

const sectionList: ListSpec = {
  type: "list",
  itemName: "Bölüm",
  titleKey: "title",
  empty: () => ({ id: "", type: "custom", visible: true, title: "", inNav: false, navLabel: "", intro: "", body: "" }),
  fields: [
    { key: "title", type: "text", label: "Başlık" },
    { key: "inNav", type: "toggle", label: "Üst menüde göster" },
    { key: "navLabel", type: "text", label: "Menüdeki adı", help: "Boş bırakırsan başlık yazılır.", showIf: (item) => item.inNav === true },
    { key: "intro", type: "textarea", label: "Giriş metni", rows: 2, help: formatHelp },
    { key: "body", type: "textarea", label: "Metin", rows: 8, help: formatHelp, showIf: (item) => item.type === "custom" },
  ],
};

export const panels: Panel[] = [
  {
    id: "profil",
    title: "Profil",
    group: "Sayfa",
    description: "Sayfanın açılışında görünen ad, tanıtım metni, fotoğraf ve CV.",
    anchor: { id: "ust" },
    kind: "object",
    parts: [
      {
        key: "profile",
        fields: [
          { key: "name", type: "text", label: "Ad soyad" },
          { key: "statement", type: "textarea", rows: 2, label: "Tanıtım cümlesi", help: "Adının altında büyük yazılır. Tek cümle en iyisi." },
          { key: "intro", type: "textarea", rows: 6, label: "Tanıtım metni", help: formatHelp },
          { key: "photo", type: "image", label: "Fotoğraf", help: "Beyaz fonlu dikey fotoğraf en iyi sonucu verir." },
          { key: "photoAlt", type: "text", label: "Fotoğraf açıklaması", help: "Ekran okuyucular için." },
          { key: "cv", type: "file", label: "CV (PDF)", help: "Yüklediğin dosya herkese açık olur. İçinde başkalarının telefonu varsa önce çıkar." },
          { key: "cvLabel", type: "text", label: "CV düğmesinin yazısı", half: true },
          { key: "role", type: "text", label: "Unvan", half: true, help: "Arama motorlarına gönderilir." },
        ],
      },
    ],
  },
  {
    id: "takvim",
    title: "Takvim",
    group: "Sayfa",
    description: "Çubuklar deneyim, eğitim, yayın ve gönüllülük kayıtlarının tarihlerinden kendiliğinden çizilir.",
    anchor: { id: "takvim" },
    kind: "object",
    parts: [
      {
        key: "timeline",
        fields: [
          { key: "visible", type: "toggle", label: "Takvimi göster" },
          { key: "title", type: "text", label: "Başlık" },
          { key: "workLabel", type: "text", label: "İş satırının adı", half: true },
          { key: "studyLabel", type: "text", label: "Eğitim satırının adı", half: true },
          { key: "publicationLabel", type: "text", label: "Yayın satırının adı", half: true },
          { key: "volunteerLabel", type: "text", label: "Gönüllülük satırının adı", half: true },
          { key: "todayLabel", type: "text", label: "Bugün çizgisinin yazısı", half: true },
        ],
      },
    ],
  },
  {
    id: "bolumler",
    title: "Bölümler",
    group: "Sayfa",
    description: "Bölümlerin sırası, başlıkları ve görünürlüğü. Kendi metin bölümünü de ekleyebilirsin.",
    kind: "list",
    key: "sections",
    list: sectionList,
  },
  {
    id: "iletisim",
    title: "İletişim",
    group: "Sayfa",
    description: "Sayfanın sonundaki iletişim alanı ve sosyal bağlantılar.",
    anchor: { id: "iletisim" },
    kind: "object",
    parts: [
      {
        key: "contact",
        fields: [
          { key: "title", type: "text", label: "Başlık" },
          { key: "text", type: "textarea", rows: 2, label: "Metin" },
          { key: "email", type: "email", label: "E-posta", half: true },
          { key: "emailLabel", type: "text", label: "E-posta düğmesinin yazısı", half: true },
          { key: "phone", type: "tel", label: "Telefon", half: true, help: "Yayınlamak istemiyorsan boş bırak." },
          { key: "location", type: "text", label: "Şehir", half: true },
          {
            key: "links",
            type: "list",
            label: "Bağlantılar",
            itemName: "Bağlantı",
            titleKey: "label",
            subtitleKey: "url",
            empty: () => ({ id: "", visible: true, label: "", url: "", inHero: false }),
            fields: [
              { key: "label", type: "text", label: "Ad", half: true },
              { key: "url", type: "url", label: "Adres", half: true, placeholder: "https://" },
              { key: "inHero", type: "toggle", label: "Sayfanın başında da göster" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "deneyim",
    title: "İş deneyimi",
    group: "İçerik",
    description: "En yeni iş en üstte olacak şekilde sırala.",
    anchor: { section: "experience" },
    kind: "list",
    key: "experience",
    list: {
      type: "list",
      itemName: "İş",
      titleKey: "role",
      subtitleKey: "company",
      empty: () => ({
        id: "", visible: true, role: "", company: "", location: "", url: "", start: "", end: "", ongoing: false,
        summary: "", bullets: [], tech: [], groups: [], onTimeline: true, timelineLabel: "",
      }),
      fields: [
        { key: "role", type: "text", label: "Görev" },
        { key: "company", type: "text", label: "Kurum", half: true },
        { key: "location", type: "text", label: "Şehir", half: true },
        { key: "url", type: "url", label: "Kurumun sitesi", placeholder: "https://" },
        ...rangeFields,
        { key: "summary", type: "textarea", rows: 2, label: "Kısa açıklama", help: formatHelp },
        { key: "bullets", type: "lines", itemName: "Madde", label: "Yaptıkların" },
        { key: "tech", type: "tags", label: "Teknolojiler", help: "Virgülle ayır." },
        {
          key: "groups",
          type: "list",
          label: "Bu işteki projeler",
          itemName: "Proje",
          titleKey: "title",
          subtitleKey: "summary",
          empty: () => ({ id: "", title: "", summary: "", tech: [], bullets: [] }),
          fields: [
            { key: "title", type: "text", label: "Proje adı" },
            { key: "summary", type: "text", label: "Ne olduğu" },
            { key: "bullets", type: "lines", itemName: "Madde", label: "Yaptıkların" },
            { key: "tech", type: "tags", label: "Teknolojiler", help: "Virgülle ayır." },
          ],
        },
        ...timelineFields,
      ],
    },
  },
  {
    id: "projeler",
    title: "Projeler",
    group: "İçerik",
    description: "Göstermek istediğin projeler.",
    anchor: { section: "projects" },
    kind: "list",
    key: "projects",
    list: {
      type: "list",
      itemName: "Proje",
      titleKey: "name",
      subtitleKey: "status",
      empty: () => ({
        id: "", visible: true, name: "", summary: "", status: "", date: "", url: "", urlLabel: "", repo: "", image: "", imageAlt: "", bullets: [], tech: [],
      }),
      fields: [
        { key: "name", type: "text", label: "Proje adı" },
        { key: "summary", type: "textarea", rows: 2, label: "Ne olduğu" },
        { key: "status", type: "text", label: "Durum", half: true, placeholder: "Yayında" },
        { key: "date", type: "date", label: "Tarih", half: true },
        { key: "bullets", type: "lines", itemName: "Madde", label: "Yaptıkların" },
        { key: "tech", type: "tags", label: "Teknolojiler", help: "Virgülle ayır." },
        { key: "url", type: "url", label: "Proje adresi", half: true, placeholder: "https://" },
        { key: "urlLabel", type: "text", label: "Adresin yazısı", half: true, help: "Boş bırakırsan adres yazılır." },
        { key: "repo", type: "url", label: "Kaynak kodu", placeholder: "https://github.com/" },
        { key: "image", type: "image", label: "Ekran görüntüsü" },
        { key: "imageAlt", type: "text", label: "Görselin açıklaması", showIf: (item) => Boolean(item.image) },
      ],
    },
  },
  {
    id: "yayinlar",
    title: "Yayınlar",
    group: "İçerik",
    description: "Bildiriler, makaleler ve diğer akademik çalışmalar.",
    anchor: { section: "publications" },
    kind: "list",
    key: "publications",
    list: {
      type: "list",
      itemName: "Yayın",
      titleKey: "title",
      subtitleKey: "venue",
      empty: () => ({
        id: "", visible: true, title: "", authors: "", venue: "", status: "", date: "", url: "", urlLabel: "", note: "", onTimeline: true, timelineLabel: "",
      }),
      fields: [
        { key: "title", type: "textarea", rows: 2, label: "Başlık" },
        { key: "authors", type: "text", label: "Yazarlar", help: "Kendi adını **Öksüz, E. N.** gibi yazarsan kalın görünür." },
        { key: "venue", type: "text", label: "Konferans ya da dergi" },
        { key: "status", type: "text", label: "Durum", half: true, placeholder: "Yayımlandı" },
        { key: "date", type: "date", label: "Tarih", half: true },
        { key: "url", type: "url", label: "Adres", half: true, placeholder: "https://doi.org/" },
        { key: "urlLabel", type: "text", label: "Adresin yazısı", half: true, help: "Boş bırakırsan adres yazılır." },
        { key: "note", type: "textarea", rows: 2, label: "Not" },
        ...timelineFields,
      ],
    },
  },
  {
    id: "egitim",
    title: "Eğitim",
    group: "İçerik",
    description: "Okullar ve programlar.",
    anchor: { section: "education" },
    kind: "list",
    key: "education",
    list: {
      type: "list",
      itemName: "Eğitim",
      titleKey: "degree",
      subtitleKey: "school",
      empty: () => ({
        id: "", visible: true, degree: "", school: "", url: "", start: "", end: "", ongoing: false, note: "", onTimeline: true, timelineLabel: "",
      }),
      fields: [
        { key: "degree", type: "text", label: "Bölüm ve derece" },
        { key: "school", type: "text", label: "Okul", half: true },
        { key: "url", type: "url", label: "Okulun sitesi", half: true, placeholder: "https://" },
        ...rangeFields,
        { key: "note", type: "textarea", rows: 2, label: "Not", help: "Tez konusu, ortalama gibi bilgiler." },
        ...timelineFields,
      ],
    },
  },
  {
    id: "yetkinlikler",
    title: "Yetkinlikler",
    group: "İçerik",
    description: "Teknik yetkinlikler, gruplar halinde.",
    anchor: { section: "skills" },
    kind: "list",
    key: "skills",
    list: {
      type: "list",
      itemName: "Grup",
      titleKey: "label",
      empty: () => ({ id: "", visible: true, label: "", items: [] }),
      fields: [
        { key: "label", type: "text", label: "Grup adı" },
        { key: "items", type: "tags", label: "Yetkinlikler", help: "Virgülle ayır. En güçlü olduğun başta olsun." },
      ],
    },
  },
  {
    id: "sertifikalar",
    title: "Sertifikalar",
    group: "İçerik",
    description: "Aldığın sertifikalar.",
    anchor: { section: "certificates" },
    kind: "list",
    key: "certificates",
    list: {
      type: "list",
      itemName: "Sertifika",
      titleKey: "name",
      subtitleKey: "issuer",
      empty: () => ({ id: "", visible: true, name: "", issuer: "", date: "", url: "" }),
      fields: [
        { key: "name", type: "text", label: "Sertifika adı" },
        { key: "issuer", type: "text", label: "Veren kurum", half: true },
        { key: "date", type: "date", label: "Tarih", half: true },
        { key: "url", type: "url", label: "Doğrulama adresi", placeholder: "https://" },
      ],
    },
  },
  {
    id: "gonulluluk",
    title: "Gönüllülük",
    group: "İçerik",
    description: "Dernek, temsilcilik ve danışmanlık görevleri.",
    anchor: { section: "volunteering" },
    kind: "list",
    key: "volunteering",
    list: {
      type: "list",
      itemName: "Görev",
      titleKey: "role",
      subtitleKey: "organization",
      empty: () => ({
        id: "", visible: true, role: "", organization: "", url: "", start: "", end: "", ongoing: false, note: "", onTimeline: true, timelineLabel: "",
      }),
      fields: [
        { key: "role", type: "text", label: "Görev" },
        { key: "organization", type: "text", label: "Kurum" },
        { key: "url", type: "url", label: "Kurumun sitesi", placeholder: "https://" },
        ...rangeFields,
        { key: "note", type: "textarea", rows: 2, label: "Not" },
        ...timelineFields,
      ],
    },
  },
  {
    id: "programlar",
    title: "Programlar",
    group: "İçerik",
    description: "Katıldığın kamp, eğitim ve değişim programları.",
    anchor: { section: "programs" },
    kind: "list",
    key: "programs",
    list: {
      type: "list",
      itemName: "Program",
      titleKey: "name",
      subtitleKey: "when",
      empty: () => ({ id: "", visible: true, name: "", when: "", url: "" }),
      fields: [
        { key: "name", type: "text", label: "Program adı" },
        { key: "when", type: "text", label: "Tarih", half: true, placeholder: "2025 – 2026" },
        { key: "url", type: "url", label: "Adres", half: true, placeholder: "https://" },
      ],
    },
  },
  {
    id: "referanslar",
    title: "Referanslar",
    group: "İçerik",
    description: "İletişim bilgisi, sen açmadıkça sitede görünmez. Birinin numarasını yayınlamadan önce iznini al.",
    anchor: { section: "references" },
    kind: "list",
    key: "references",
    list: {
      type: "list",
      itemName: "Referans",
      titleKey: "name",
      subtitleKey: "title",
      empty: () => ({ id: "", visible: true, name: "", title: "", contact: "", showContact: false }),
      fields: [
        { key: "name", type: "text", label: "Ad soyad" },
        { key: "title", type: "text", label: "Unvan ve kurum" },
        { key: "contact", type: "text", label: "Telefon ya da e-posta" },
        { key: "showContact", type: "toggle", label: "İletişim bilgisini sitede göster" },
      ],
    },
  },
  {
    id: "gorunum",
    title: "Görünüm",
    group: "Ayarlar",
    description: "Sitenin renkleri ve altbilgisi.",
    kind: "object",
    parts: [
      {
        key: "theme",
        title: "Renkler",
        fields: [
          { key: "accent", type: "color", label: "Vurgu rengi", help: "Düğme, yayın işaretleri ve durum yazıları." },
          { key: "academic", type: "color", label: "İkinci renk", help: "Eğitim çubukları ve takvimin zemini." },
          { key: "ink", type: "color", label: "Yazı rengi", help: "Yazılar, iş çubukları ve iletişim alanının zemini." },
        ],
      },
      {
        key: "footer",
        title: "Altbilgi",
        fields: [{ key: "text", type: "text", label: "Sayfanın en altındaki yazı", help: "Boş bırakırsan görünmez." }],
      },
    ],
  },
  {
    id: "arama",
    title: "Arama ve paylaşım",
    group: "Ayarlar",
    description: "Google sonuçlarında ve bağlantın paylaşıldığında görünen bilgiler.",
    kind: "object",
    parts: [
      {
        key: "seo",
        fields: [
          { key: "title", type: "text", label: "Sayfa başlığı", help: "En fazla 70 karakter." },
          { key: "description", type: "textarea", rows: 3, label: "Açıklama", help: "En fazla 170 karakter." },
          { key: "siteUrl", type: "text", label: "Sitenin adresi", help: "Kendi alan adını bağlarsan burayı değiştir." },
        ],
      },
    ],
  },
];
