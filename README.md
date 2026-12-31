# elifnuroksuz.vercel.app

Kişisel sitem ve onu yöneten panel. Next.js 16, React 19, TypeScript ve PostgreSQL.

- **Site** (`/`): İçeriğin tamamı veritabanından gelir, sayfa statik sunulur. Kaydedince hemen yenilenir.
- **Panel** (`/admin`): Metinler, kayıtlar, sıralama, bölümler, renkler, fotoğraf ve CV buradan değişir. Kaydetmeden önce canlı önizleme gösterir, son 50 sürümü saklar.

Veritabanı bağlı değilken site `src/content/default.ts` içindeki ilk içerikle çalışır.

## Vercel'de kurulum

1. **Settings > Git**: Projenin bu repoya bağlı olduğunu kontrol et.
2. **Storage > Create Database > Neon**: Veritabanını oluşturup projeye bağla. `DATABASE_URL` kendiliğinden eklenir, tablolar ilk girişte kurulur.
3. **Settings > Environment Variables**: `ADMIN_PASSWORD` ekle. En az 12 karakter olsun, başka yerde kullanmadığın bir şifre seç.
4. **Deployments**: Son yayını yeniden dağıt (Redeploy), sonra `/admin` adresinden gir.

Şifreyi değiştirmek için `ADMIN_PASSWORD` değerini değiştirip yeniden dağıt. Açık oturumların hepsi kapanır.

## Yerelde çalıştırma

```bash
npm install
cp .env.example .env.local   # DATABASE_URL ve ADMIN_PASSWORD değerlerini doldur
npm run dev
```

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Yayın derlemesi |
| `npm test` | Testler |
| `npm run typecheck` | Tip denetimi |
| `npm run lint` | Kod denetimi |

## Dosyalar

| Yol | İçerik |
| --- | --- |
| `src/content/schema.ts` | İçeriğin yapısı ve doğrulama kuralları |
| `src/content/fields.ts` | Paneldeki formlar |
| `src/content/default.ts` | İlk içerik |
| `src/components/site` | Sitenin görünümü |
| `src/components/admin` | Panel |
| `src/lib` | Veritabanı, oturum, dosya yükleme, takvim hesabı |

Yeni bir içerik alanı eklemek için `schema.ts`, `fields.ts`, `default.ts` ve gösterileceği bileşeni değiştir. Panelde karşılığı olmayan alanı `npm test` yakalar.

## Lisans

Kod MIT lisanslıdır. Metinler, fotoğraf ve CV bana aittir. Yazı tipi Archivo, SIL Open Font License ile dağıtılır (`src/fonts/LICENSE-Archivo.txt`).
