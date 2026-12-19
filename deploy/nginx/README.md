# WebSocket: Vercel и Nginx

Для production на Vercel используется Route Handler из `src/app/api/ws/route.ts`; Nginx ниже нужен только для self-hosted deployment. Локальный WSL-прокси описан в разделе 3.

## 1. Production на Vercel

Route Handler `/api/ws` использует `@vercel/functions` для WebSocket upgrade и проксирует STOMP-трафик на `${BACKEND_URL}/ws`, передавая cookie `access_token`.

1. В настройках проекта Vercel задайте `BACKEND_URL=https://sweet-story-project.onrender.com`.
2. Убедитесь, что для проекта включён **Fluid Compute**. Vercel закрывает WebSocket при достижении лимита времени функции; клиент автоматически переподключается.
3. В Spring разрешите точный origin сайта, например `https://sweetstory-sigma.vercel.app`, и проверьте авторизацию endpoint `/ws`.
4. Не задавайте `NEXT_PUBLIC_WS_URL` в Vercel: по умолчанию браузер подключается к `wss://<текущий-домен>/api/ws`.

Для локальной проверки именно Vercel Route Handler используйте Vercel CLI версии 54.14.2 или новее (`npx vercel@latest dev`), а не `next dev`. Убедитесь, что локальный `NEXT_PUBLIC_WS_URL` не переопределяет `/api/ws`.

## 2. Self-hosted deployment за Nginx

Схема: браузер ходит на один домен `https://<ваш-домен>`, nginx на хосте фронтенда отдаёт `/` в Next.js и проксирует `/ws` на удалённый Spring.

```
Браузер ──► nginx (хост фронта)
              ├── /ws → https://sweet-story-project.onrender.com/ws
              └── /   → http://127.0.0.1:3000 (Next.js)
```

Почему так: `next.config.ts` `rewrites()` не проксирует WebSocket upgrade (запрос `/ws` получает 400 от Next, до Spring не доходит), а cookie `access_token` выставляется NextAuth на домене фронта. Same-origin nginx решает оба вопроса без изменения аутентификации.

### Подготовка Next.js на хосте фронта

```bash
npm ci
npm run build
npm run start -- -p 3000   # или через systemd/pm2
```

Переменные окружения Next (`.env`/`.env.local` или systemd):

- `BACKEND_URL=https://sweet-story-project.onrender.com` — серверные запросы Next к Spring (без `:8080`).
- `NEXT_PUBLIC_WS_URL=wss://<ваш-домен>/ws` — адрес WebSocket через Nginx. В отличие от Vercel-варианта здесь нужен явный адрес, потому что серверный путь Nginx — `/ws`.
- `AUTH_SECRET` — секрет NextAuth.
- `AUTH_URL=https://<ваш-домен>` — желательно для корректных callback-ов NextAuth.
- `AUTH_TRUST_HOST=true` не обязателен: `trustHost: true` уже задан в `src/auth.ts`.

### DNS и TLS

Для этого production-конфига нужен собственный домен: домен `*.vercel.app` нельзя направить на ваш Nginx-сервер. Пока своего домена нет, используйте локальный сценарий из раздела 3 — TLS-конфиг Nginx не запускайте.

1. A-запись собственного домена указывает на IP хоста фронта.
2. Открыть порты 80 и 443.
3. Выпустить сертификат, например:

```bash
sudo apt install nginx certbot
sudo mkdir -p /var/www/certbot
sudo certbot certonly --webroot -w /var/www/certbot -d app.example.com
```

До выпуска сертификата nginx-конфиг с `ssl_certificate` не запустится: можно сначала закомментировать 443-блок или временно использовать `certbot --nginx`.

### Конфиг nginx

Скопировать `deploy/nginx/sweet-story.conf`, заменить `app.example.com` в обоих `server_name` и путях сертификата на свой домен, затем:

```bash
sudo cp deploy/nginx/sweet-story.conf /etc/nginx/sites-available/sweet-story.conf
sudo ln -s /etc/nginx/sites-available/sweet-story.conf /etc/nginx/sites-enabled/sweet-story.conf
sudo nginx -t
sudo systemctl reload nginx
```

### Проверка

```bash
# HTTP → редирект на HTTPS
curl -I http://app.example.com

# Upgrade до бэкенда (без cookie Spring может ответить 200/403, но не 400 от Next)
curl -i -N --http1.1 \
  -H "Connection: Upgrade" \
  -H "Upgrade: websocket" \
  -H "Sec-WebSocket-Version: 13" \
  -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" \
  -H "Origin: https://app.example.com" \
  https://app.example.com/ws
```

В браузере: DevTools → Network → WS. Должен быть `101 Switching Protocols`, в Request Headers — `Cookie: access_token=...`, затем STOMP `CONNECTED`.

## 3. Локальная разработка

В текущей конфигурации `BACKEND_URL` остаётся удалённым (`https://sweet-story-project.onrender.com`). Не меняйте его на localhost: он используется для обычных API-запросов Next.js. Поскольку удалённому Spring нужен cookie `access_token`, локальный браузерный WebSocket должен идти через прокси на `localhost`, а не напрямую на Render.

### WSL: локальный Nginx-прокси для WebSocket

Nginx запускается отдельно от `npm run dev`. Если он ещё не установлен в WSL:

```bash
sudo apt update
sudo apt install nginx
```

Добавьте в корневой `.env.local` строку:

```env
NEXT_PUBLIC_WS_URL=ws://localhost:8081/ws
```

Оставьте существующий `BACKEND_URL` без изменений. Затем из WSL перейдите в каталог проекта (для checkout на диске D: это `/mnt/d/GitHub/Goblins/Frontend`) и проверьте/запустите отдельный Nginx-конфиг:

```bash
cd /mnt/d/GitHub/Goblins/Frontend
nginx -t -c "$PWD/deploy/nginx/local-websocket.conf"
nginx -c "$PWD/deploy/nginx/local-websocket.conf"
```

После этого перезапустите `npm run dev` и снова откройте `http://localhost:3000/messages`. Если Firefox запущен в Windows, WSL2 обычно перенаправляет Windows `localhost` в WSL автоматически.

Проверить, что прокси слушает порт, можно командой `ss -ltn | grep 8081`. Чтобы остановить именно этот Nginx:

```bash
nginx -s quit -c "$PWD/deploy/nginx/local-websocket.conf"
```

Этот конфиг использует отдельный PID-файл, слушает только `127.0.0.1:8081` и проксирует только `/ws` в Render. Cookie передаётся Nginx на backend; Spring должен разрешать WebSocket-origin `http://localhost:3000`. В DevTools → Network → WS успешное соединение отображается как `101 Switching Protocols`. Если будет `403`, проверьте разрешённый origin на Spring; если `502`, проверьте доступность Render и DNS.

Если у вас запущен именно локальный Spring на `localhost:8080`, прокси не нужен: удалите `NEXT_PUBLIC_WS_URL` из `.env.local` — клиент подключится к `ws://localhost:8080/ws`.
