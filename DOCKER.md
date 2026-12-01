# Запуск курсового проекта в Docker

Приложение состоит из пяти контейнеров: PostgreSQL, MongoDB, backend (Express + Sequelize),
realtime-сервер (Socket.IO + Mongoose) и frontend (React, собранный Vite, раздаётся Nginx).

## Состав

| Файл | Назначение |
|---|---|
| `Dockerfile` | образ backend, многоэтапной сборки не требует |
| `client/Dockerfile` | многоэтапная сборка React: builder на Node, затем Nginx |
| `client/nginx.conf` | раздача статики, прокси на backend и Socket.IO |
| `server-socket/Dockerfile` | образ realtime-сервера |
| `docker-compose.yml` | пять сервисов, тома, сети, healthcheck |
| `.env` | переменные окружения для compose |

## Запуск

```bash
cp .env.docker.example .env
docker compose up --build -d
```

Приложение откроется на `http://localhost:8080`.

Проверка:

```bash
docker compose ps
docker compose logs -f backend
curl http://localhost:8080/api/health
```

Остановка:

```bash
docker compose down
```

Остановка с удалением данных базы:

```bash
docker compose down -v
```

## Учётные записи

| Email | Пароль | Роль |
|---|---|---|
| admin@mail.com | 123456 | администратор |
| user1@mail.com | 123456 | водитель |
| user2@mail.com | 123456 | водитель |

## Адреса

| Адрес | Что открывается |
|---|---|
| http://localhost:8080 | интерфейс приложения |
| http://localhost:8080/api/health | проверка backend |
| http://localhost:8080/api/requests | REST API (нужен токен) |
| http://localhost:8080/socket.io/ | Socket.IO |

Порты backend (3000), realtime (3002), PostgreSQL (5432) и MongoDB (27017) наружу не публикуются:
доступ к ним идёт только по внутренней сети Docker.

## Дополнительные требования

1. **Переменные окружения** — строка подключения, секрет JWT и параметры базы задаются в `.env`,
   подставляются в сервисы через `environment`.
2. **Healthcheck backend** — эндпоинт `/health` в `server.js`, проверяется командой `node -e fetch(...)`
   каждые 10 секунд; frontend стартует только после `service_healthy`.
3. **Healthcheck базы и MongoDB** — `pg_isready` и `db.adminCommand('ping')`, от них зависит запуск
   backend и realtime.
4. **Тома для логов** — `backend-logs` и `realtime-logs` подключены к `/logs` в контейнерах.
5. **Тома для данных** — `pgdata` и `mongodata` сохраняют базу между перезапусками.
6. **Изоляция сетей** — базы находятся только во внутренней сети `internal`, к внешней `external`
   подключены frontend, backend и realtime.
7. **Reverse-proxy** — Nginx раздаёт собранный React и проксирует `/api` на backend,
   `/socket.io` на realtime.

## Миграции и тестовые данные

При старте контейнера backend `docker-entrypoint.sh` ждёт готовности базы, применяет миграции
(`sequelize-cli db:migrate`) и заполняет демонстрационные данные (`db:seed:all`).
Сиды идемпотентны: повторный запуск не создаёт дубликаты.

## Доступ к образам

Базовые образы берутся с Docker Hub. Если Docker Hub недоступен, зеркало задаётся в
`/etc/docker/daemon.json`:

```json
{
  "registry-mirrors": ["https://mirror.gcr.io", "https://dockerhub.timeweb.cloud"]
}
```

Альтернативно базовый образ можно заменить при сборке:

```bash
docker compose build --build-arg NODE_IMAGE=registry.gitlab.com/<user>/<repo>/node:20-alpine
```
