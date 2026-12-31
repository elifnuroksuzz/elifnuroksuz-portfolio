import type { SetupState } from "@/lib/auth";

export function SetupNotice({ state }: { state: SetupState }) {
  return (
    <main className="gate">
      <div className="gate-box gate-wide">
        <h1>Panelin kurulumu bitmemiş</h1>
        <p>Site çalışıyor, ama düzenleme yapabilmek için Vercel&apos;de şunlar gerekiyor:</p>
        <ul className="setup">
          <li data-done={state.database}>
            <strong>Veritabanı: {state.database ? "bağlı" : "bağlı değil"}</strong>
            {!state.database && (
              <span>Projende Storage sekmesini aç, Neon (Postgres) oluştur ve projeye bağla. DATABASE_URL kendiliğinden eklenir.</span>
            )}
          </li>
          <li data-done={state.password === "ok"}>
            <strong>
              Şifre: {state.password === "ok" ? "tanımlı" : state.password === "short" ? "çok kısa" : "tanımlı değil"}
            </strong>
            {state.password !== "ok" && (
              <span>Settings, Environment Variables bölümüne ADMIN_PASSWORD ekle. En az 12 karakter olsun.</span>
            )}
          </li>
        </ul>
        <p>Değişkenleri ekledikten sonra Deployments sekmesinden son yayını yeniden dağıt (Redeploy).</p>
      </div>
    </main>
  );
}
