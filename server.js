require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const requestsRouter = require("./routes/requests");
const authRouter = require("./routes/auth");

app.use("/requests", requestsRouter);
app.use("/auth", authRouter);

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

const port = process.env.PORT || 3000;

app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    error: "Внутренняя ошибка сервера",
  });
});

const server = app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

server.on("close", () => {
  console.log("SERVER CLOSED");
});

server.on("error", (err) => {
  console.error("SERVER ERROR:", err);
});
