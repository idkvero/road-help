const { Sequelize, DataTypes } = require("sequelize");
const config = require("./config/database.json");

const sequelize = new Sequelize({
  dialect: "postgres",
  host: process.env.PGHOST || config.host,
  port: Number(process.env.PGPORT || config.port),
  database: process.env.PGDATABASE || config.database,
  username: process.env.PGUSER || config.username,
  password: process.env.PGPASSWORD || config.password,
  logging: false,
});

const RequestLog = sequelize.define(
  "RequestLog",
  {
    method: DataTypes.STRING,
    url: DataTypes.STRING,
    status: DataTypes.INTEGER,
    durationMs: DataTypes.INTEGER,
  },
  {
    tableName: config.table,
  },
);

const connect = () => sequelize.sync();

module.exports = { sequelize, RequestLog, connect };
