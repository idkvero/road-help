# Деплой курсового проекта (бесплатно)

Схема: backend и PostgreSQL — на Render, frontend — на Netlify.
Модуль реального времени (Socket.IO + MongoDB) остаётся локальным: бесплатные тарифы
не дают managed MongoDB, доступную из Беларуси (MongoDB Atlas заблокирован).

```
Пользователь
     │
     ▼
Netlify (React, статика)  ──/api/*──►  Render (Express, Docker)  ──►  Render PostgreSQL
```

## Что понадобится

- аккаунт GitHub (репозиторий `road-help` уже там);
- аккаунт Render — регистрация через GitHub, карта не нужна;
- аккаунт Netlify — регистрация через GitHub, карта не нужна.

## Шаг 1. Backend и база на Render

1. Зайти на https://dashboard.render.com → **New** → **Blueprint**.
2. Подключить репозиторий `road-help`, ветку `lab28`.
3. Render прочитает `render.yaml` и покажет два ресурса: `road-help-backend` и `road-help-db`.
4. В поле `ALLOWED_ORIGINS` вписать адрес будущего сайта Netlify (можно указать позже,
   после шага 2 — тогда нужно будет обновить переменную и перезапустить сервис).
   Пример: `https://road-help.netlify.app`
5. Нажать **Apply**. Render соберёт Docker-образ (5–10 минут).

После сборки адрес backend будет вида `https://road-help-backend.onrender.com`.
Проверка: открыть `https://road-help-backend.onrender.com/health` — должно вернуться
`{"status":"ok"}`.

При старте контейнер сам применяет миграции и заливает демонстрационные данные,
поэтому учётные записи появятся автоматически:

| Email | Пароль | Роль |
|---|---|---|
| admin@mail.com | 123456 | администратор |
| user1@mail.com | 123456 | пользователь |
| user2@mail.com | 123456 | пользователь |

## Шаг 2. Frontend на Netlify

1. В файле `netlify.toml` заменить адрес в блоке `[[redirects]]` для `/api/*`
   на свой адрес Render из шага 1.
2. Зайти на https://app.netlify.com → **Add new site** → **Import an existing project**.
3. Выбрать GitHub → репозиторий `road-help`, ветку `lab28`.
4. Netlify прочитает `netlify.toml`: база сборки `client`, команда `npm ci && npm run build`,
   публикуемая папка `dist`. Нажать **Deploy**.
5. Получить адрес вида `https://road-help.netlify.app`.
6. Вернуться в Render → сервис `road-help-backend` → **Environment** →
   в переменные `ALLOWED_ORIGINS` и `CLIENT_ORIGIN` вписать адрес Netlify → **Save**.
   Сервис перезапустится сам.

## Шаг 3. Проверка

1. Открыть адрес Netlify — должна появиться страница входа.
2. Войти как `admin@mail.com` / `123456` — загрузится список заявок.
3. Открыть тот же адрес на телефоне: вёрстка адаптивная, а по HTTPS работает GPS
   в окне «Выбрать на карте».
4. Проверить в Postman: `POST https://road-help-backend.onrender.com/auth/login`
   с телом `{"email":"admin@mail.com","password":"123456"}` возвращает токен.

## Ограничения бесплатного тарифа Render

- сервис засыпает после 15 минут без запросов, первое обращение после сна — 30–60 секунд;
- база бесплатного тарифа удаляется через 30 дней после создания (для сдачи достаточно);
- лимит 750 часов работы сервиса в месяц.

## Что остаётся локальным

Чат по заявкам (Socket.IO + MongoDB) разворачивается командой `docker compose up` на
компьютере. В записке это описывается как реализованный и проверенный модуль с
пояснением, что для него нужен managed MongoDB, недоступный бесплатно.

## Обновление после изменений в коде

Оба сервиса подключены к ветке `lab28`. Достаточно выполнить `git push` — Render и
Netlify пересоберут проект автоматически.
