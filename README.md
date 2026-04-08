
### Website Builder CRM

### Supabase kurulum notları

- **Env değişkenleri**: `.env.local` içinde `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` tanımlı olmalı.
- **Auth (SSR)**: `middleware.js` Supabase session/cookie senkronizasyonunu yapar.
- **Client**: `src/lib/supabase/browser.js` ile tarayıcı tarafı Supabase client oluşturun.
- **Server**: `src/lib/supabase/server.js` ile Server Components / Route Handlers tarafında Supabase client oluşturun.
- **Postgres (psql)**: Doğrudan SQL çalıştırmak için `DATABASE_URL` tanımlayın ve `src/lib/db.js` içindeki `dbQuery` fonksiyonunu kullanın.