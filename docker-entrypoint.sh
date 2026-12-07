#!/bin/sh
set -e

if [ -n "${DB_HOST}" ]; then
  echo "Ожидание базы данных ${DB_HOST}:${DB_PORT}..."
  until pg_isready -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" > /dev/null 2>&1; do
    sleep 2
  done
fi

if [ -n "${DATABASE_URL}" ] && [ "${RUN_MIGRATIONS}" != "false" ]; then
  echo "Применение миграций..."
  npx sequelize-cli db:migrate --env production

  echo "Заполнение демонстрационными данными..."
  npx sequelize-cli db:seed:all --env production || echo "Сиды уже применены"
fi

echo "Запуск сервера..."
exec node server.js
