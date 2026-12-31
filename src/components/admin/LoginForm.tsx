"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <main className="gate">
      <form action={action} className="gate-box">
        <h1>Yönetim paneli</h1>
        <label className="field">
          <span className="field-label">Şifre</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            autoFocus
            aria-invalid={state ? true : undefined}
            aria-describedby={state ? "giris-hata" : undefined}
          />
        </label>
        {state && (
          <p className="field-error" id="giris-hata" role="alert">
            {state.error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Giriş yapılıyor" : "Giriş yap"}
        </button>
        {/* Panel ve site farklı stil dosyaları kullandığı için tam sayfa geçişi yapılır. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/">Siteye dön</a>
      </form>
    </main>
  );
}
