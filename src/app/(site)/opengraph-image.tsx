import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getStored } from "@/lib/store";

export const alt = "Kişisel site kapağı";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 86400;

const font = (file: string) => readFile(join(process.cwd(), "src/fonts", file));

export default async function Image() {
  const [{ content }, latin500, latin700, ext500, ext700] = await Promise.all([
    getStored(),
    font("og-latin-500.ttf"),
    font("og-latin-700.ttf"),
    font("og-latin-ext-500.ttf"),
    font("og-latin-ext-700.ttf"),
  ]);
  const { profile, theme, seo } = content;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#ffffff",
          color: theme.ink,
          padding: "72px 80px 0",
          fontFamily: "Latin, Ext",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 124, fontWeight: 700, lineHeight: 0.98, letterSpacing: -5 }}>{profile.name}</div>
          <div style={{ fontSize: 42, fontWeight: 500, lineHeight: 1.3, marginTop: 36, maxWidth: 900 }}>{profile.statement}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, fontWeight: 500, marginBottom: 32 }}>{new URL(seo.siteUrl).hostname}</div>
          <div style={{ display: "flex", height: 28, marginLeft: -80, marginRight: -80 }}>
            <div style={{ width: "46%", background: theme.academic }} />
            <div style={{ width: "36%", background: theme.ink }} />
            <div style={{ width: "18%", background: theme.accent }} />
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Latin", data: latin500, weight: 500 },
        { name: "Latin", data: latin700, weight: 700 },
        { name: "Ext", data: ext500, weight: 500 },
        { name: "Ext", data: ext700, weight: 700 },
      ],
    },
  );
}
