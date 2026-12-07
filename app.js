require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const requestsRouter = require("./routes/requests");
const authRouter = require("./routes/auth");
const rateLimit = require("express-rate-limit");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: "Слишком много попыток входа, попробуйте позже" },
  standardHeaders: true,
});

const app = express();

app.set("trust proxy", 1);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0) {
        return callback(null, true);
      }

      return callback(null, allowedOrigins.includes(origin));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "100kb" }));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/requests", requestsRouter);
app.use("/auth", loginLimiter, authRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Маршрут не найден" });
});

app.use((err, req, res, next) => {
  console.error(err);

  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Слишком большой объем данных" });
  }

  res.status(500).json({ error: "Внутренняя ошибка сервера" });
});

module.exports = app;
