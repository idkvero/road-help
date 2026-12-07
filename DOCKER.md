# Запуск курсового проекта в Docker

Приложение состоит из четырёх контейнеров: PostgreSQL, backend (Express + Sequelize),
realtime-сервер (Socket.IO + Sequelize) и frontend (React, собранный Vite, раздаётся Nginx).
Обе части работают с одной базой PostgreSQL: заявки и пользователи в таблицах Requests и Users,
история чата — в таблице Messages.

## Состав

| Файл | Назначение |
|---|---|
| `Dockerfile` | образ backend, многоэтапной сборки не требует |
| `client/Dockerfile` | многоэтапная сборка React: builder на Node, затем Nginx |
| `client/nginx.conf` | раздача собранной статики |
| `server-socket/Dockerfile` | образ realtime-сервера |
| `docker-compose.yml` | пять сервисов, тома, healthcheck |
| `.env` | переменные окружения для compose |

## Запуск

```bash
cp .env.example .env
docker compose up --build -d
```

Приложение откроется на `http://localhost:8080`.

Проверка:

```bash
docker compose ps
docker compose logs -f backend
curl http://localhost:3000/health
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
| http://localhost:3000/health | проверка backend |
| http://localhost:3000/requests | REST API (нужен токен) |
| http://localhost:3002 | Socket.IO |

## Дополнительные требования

1. **Переменные окружения** — значения вынесены в `.env`: строка подключения к базе
   `DATABASE_URL`, секрет `JWT_SECRET`, пароли, порты и адрес клиента.
   В `docker-compose.yml` они подставляются через `${ИМЯ}`, поэтому секреты не попадают в файл
   конфигурации:

   ```
   DATABASE_URL=postgresql://roadhelp:roadhelp_pass@db:5432/road_help
   JWT_SECRET=225c6350...
   ```

   Проверка подстановки: `docker compose config`.

2. **Healthcheck backend** — в `server.js` добавлен эндпоинт `/health`, возвращающий
   `{ "status": "ok" }`. Docker проверяет его каждые 10 секунд, frontend стартует только после
   `condition: service_healthy`:

   ```yaml
   healthcheck:
     test: ["CMD", "node", "-e", "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
     interval: 10s
   ```

   Проверка: `docker ps` показывает `Up (healthy)`, ответ эндпоинта — `curl http://localhost:3000/health`.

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
