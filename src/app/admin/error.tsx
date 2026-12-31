"use client";

import "./admin.css";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="gate">
      <div className="gate-box gate-wide">
        <h1>Panel açılamadı</h1>
        <p>Veritabanına ulaşılamadı. Site yayında kalmaya devam ediyor, içeriğin duruyor. Biraz bekleyip yeniden dene.</p>
        <button type="button" className="btn btn-primary" onClick={reset}>
          Yeniden dene
        </button>
      </div>
    </main>
  );
}
