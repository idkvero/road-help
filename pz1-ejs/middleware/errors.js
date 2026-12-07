const notFound = (req, res) => {
  res.status(404).render("404", {
    title: "Страница не найдена",
    url: req.originalUrl,
  });
};

const errorHandler = (err, req, res, next) => {
  console.error(`Ошибка при обработке ${req.method} ${req.originalUrl}:`, err.message);

  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || err.statusCode || 500;

  res.status(status).render(
    "500",
    {
      title: "Ошибка сервера",
      message: err.message,
    },
    (renderError, html) => {
      if (renderError) {
        return res.type("text/plain").send("Ошибка сервера");
      }

      res.send(html);
    },
  );
};

module.exports = { notFound, errorHandler };
