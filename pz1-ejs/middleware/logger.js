const { RequestLog } = require("../db");

const logger = async (req, res, next) => {
  const startedAt = Date.now();

  try {
    const log = await RequestLog.create({
      method: req.method,
      url: req.originalUrl,
    });

    res.on("finish", () => {
      log
        .update({
          status: res.statusCode,
          durationMs: Date.now() - startedAt,
        })
        .catch((error) => {
          console.error(`Не удалось обновить журнал запросов: ${error.message}`);
        });
    });

    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = logger;
