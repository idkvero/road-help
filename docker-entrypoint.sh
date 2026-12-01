#!/bin/sh
set -e

echo "Ожидание базы данных ${DB_HOST}:${DB_PORT}..."
until pg_isready -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" > /dev/null 2>&1; do
  sleep 2
done

echo "Применение миграций..."
npx sequelize-cli db:migrate --env production

echo "Заполнение демонстрационными данными..."
npx sequelize-cli db:seed:all --env production || echo "Сиды уже применены"

echo "Запуск сервера..."
exec node server.js
