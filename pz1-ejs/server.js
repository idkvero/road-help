const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");

const data = require("./data");
const limits = require("./limits.json");
const { connect } = require("./db");
const logger = require("./middleware/logger");
const { auth, requireAuth } = require("./middleware/auth");
const { notFound, errorHandler } = require("./middleware/errors");

const app = express();
const port = process.env.PORT || 3005;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.locals.limits = limits;

app.use(express.static(path.join(__dirname, "public")));
app.use(logger);
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());
app.use(auth);

app.get("/", (req, res) => {
  res.render("index", {
    title: "Заявки на помощь",
    requests: data.getAll(),
    stats: data.getStats(),
    statusLabels: data.STATUS_LABELS,
  });
});

app.get("/item/:id", (req, res) => {
  const request = data.getById(req.params.id);

  if (!request) {
    return res.status(404).render("404", {
      title: "Заявка не найдена",
      url: req.originalUrl,
    });
  }

  res.render("item", {
    title: `Заявка № ${request.id}`,
    request,
    statusLabels: data.STATUS_LABELS,
  });
});

app.get("/add", requireAuth, (req, res) => {
  res.render("add", {
    title: "Новая заявка",
    statuses: data.STATUSES,
    statusLabels: data.STATUS_LABELS,
    errors: [],
    values: {},
  });
});

app.post("/add", requireAuth, (req, res) => {
  const { description, location, status, phone } = req.body;

  const descriptionText = typeof description === "string" ? description.trim() : "";
  const locationText = typeof location === "string" ? location.trim() : "";
  const phoneText = typeof phone === "string" ? phone.trim() : "";

  const errors = [];

  if (!descriptionText) {
    errors.push("Укажите описание проблемы");
  } else if (descriptionText.length > limits.description) {
    errors.push(`Описание не должно превышать ${limits.description} символов`);
  }

  if (!locationText) {
    errors.push("Укажите адрес");
  } else if (locationText.length > limits.location) {
    errors.push(`Адрес не должен превышать ${limits.location} символов`);
  }

  if (phoneText.length > limits.phone) {
    errors.push(`Телефон не должен превышать ${limits.phone} символов`);
  }

  if (errors.length > 0) {
    return res.status(400).render("add", {
      title: "Новая заявка",
      statuses: data.STATUSES,
      statusLabels: data.STATUS_LABELS,
      errors,
      values: {
        description: descriptionText,
        location: locationText,
        status,
        phone: phoneText,
      },
    });
  }

  const created = data.add({
    description: descriptionText,
    location: locationText,
    status,
    phone: phoneText,
  });

  res.redirect(`/item/${created.id}`);
});

app.get("/login", (req, res) => {
  res.render("login", { title: "Вход" });
});

app.use(notFound);
app.use(errorHandler);

connect()
  .then(() => {
    console.log("Таблица журнала запросов готова");
  })
  .catch((error) => {
    console.error(`Не удалось подключиться к базе данных: ${error.message}`);
  });

app.listen(port, () => {
  console.log(`PZ1 app running on http://localhost:${port}`);
});
