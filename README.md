Мобильный недельный ежедневник (Next.js App Router) с хранением заметок в Supabase.

## Локальный запуск

1) Установить зависимости:

```bash
npm install
```

2) Создать `.env.local` по примеру `.env.local.example` и заполнить переменные.

3) Запустить dev-сервер:

```bash
npm run dev
```

Открыть `http://localhost:3000`.

## Переменные окружения

Нужны следующие переменные (см. `.env.local.example`):

- `SUPABASE_URL` — URL проекта Supabase вида `https://<ref>.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY` — **service_role** ключ (JWT). Должен быть только на сервере.
- `APP_ACCESS_CODE` — код доступа для UI (используется в заголовке `x-access-code`)

Важно:
- Никогда не кладите service role ключ в `NEXT_PUBLIC_*` / `EXT_PUBLIC_*`.
- После изменения `.env.local` перезапускайте `npm run dev`.

## Supabase (таблица)

Создайте таблицу `notes` в Supabase (SQL Editor):

```sql
create table notes (
  id uuid primary key default gen_random_uuid(),
  user_key text not null,
  date date not null,
  content text not null default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_key, date)
);
```

Примечание: если у таблицы включён RLS, запись/обновление без политик будет падать. В текущем MVP запись выполняется серверным `service_role` клиентом (см. `lib/supabaseServer.ts`).

## API

- `GET /api/notes?start=YYYY-MM-DD&end=YYYY-MM-DD` — получить заметки за период
- `POST /api/notes` — сохранить `{ date, content }` (upsert по `user_key,date`)

Оба эндпоинта требуют заголовок `x-access-code`.

## Деплой на Vercel

1) Залейте проект в GitHub.
2) В Vercel: Import Project → выберите репозиторий.
3) В настройках проекта Vercel добавьте env vars (Settings → Environment Variables) для `Production` и `Preview`:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `APP_ACCESS_CODE`
4) Deploy.

Проверка после деплоя:
- Открывается сайт на телефоне.
- Запрашивает код доступа.
- После ввода можно писать заметки, они сохраняются и остаются после перезагрузки.

## Production build (проверка перед деплоем)

Запустите у себя локально:

```bash
npm run build
npm run start
```

Дополнительно (рекомендуется, т.к. `next.config.ts` сейчас игнорирует type errors на build):

```bash
npx tsc --noEmit
```
