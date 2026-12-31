import type { Metadata } from "next";
import Link from "next/link";
import "./site.css";

export const metadata: Metadata = { title: "Sayfa bulunamadı", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="site">
      <main className="hero wrap">
        <div className="hero-text">
          <h1>Sayfa bulunamadı</h1>
          <p className="statement">Bu adreste bir sayfa yok. Adres değişmiş ya da yanlış yazılmış olabilir.</p>
          <div className="actions">
            <Link className="button" href="/">
              Ana sayfaya dön
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
