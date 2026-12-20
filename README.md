# CritiqueCore — ЛР6

Node.js 22.22+.

Установлення: `npm ci`.
У першому терміналі: `npm run api:dev`.
У другому: `npm run dev`.
Відкрити http://localhost:5176.

Початкова база порожня. Зареєструй власний акаунт, створи тему та додай відповідь. Дані зберігає tools/dev-api.mjs у tools/data/db.json (не додається до Git). Сесії зберігаються в пам’яті сервера й потребують нового входу після його перезапуску. Це локальний допоміжний сервер для демонстрації фронтенду, не production-бекенд ЛР7.

API: GET /api/auth/me, POST /api/auth/register, /api/auth/login, /api/auth/logout; GET/POST /api/topics; GET /api/topics/:id; POST /api/topics/:id/comments та /resolve. Авторизація — HttpOnly cookie. Клієнт перевіряє HTTP-статус і показує помилку сервера. Для іншого API використовуй VITE_API_URL або API_PROXY_TARGET за зразком .env.example; сервер повинен підтримувати цей контракт.

useResource — GET та скасування запиту; useMutation — POST і стан надсилання; useAuth — вхід, реєстрація, вихід; AuthProvider — поточний користувач. Реальні дані не зашиті в компоненти. Пошук виконується на сервері. Перевірки коду: npm run check.
