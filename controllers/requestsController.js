const { Op } = require("sequelize");
const { Request, StatusHistory, User } = require("../models");

const STATUSES = ["new", "in_progress", "completed"];

const isAdmin = (user) => user.role === "admin";

const getAllRequests = async (req, res) => {
  const { search } = req.query;

  const where = {};

  if (!isAdmin(req.user)) {
    where.userId = req.user.id;
  }

  if (search) {
    where.description = { [Op.iLike]: `%${search}%` };
  }

  const requests = await Request.findAll({
    where,
    order: [["id", "DESC"]],
    include: [
      { model: User, as: "operator", attributes: ["email", "role"] },
    ],
  });

  res.status(200).json(requests);
};

const getRequestById = async (req, res) => {
  const id = Number(req.params.id);

  const request = await Request.findByPk(id, {
    include: [
      { model: User, as: "operator", attributes: ["email", "role"] },
      {
        model: StatusHistory,
        as: "statusHistory",
        include: [{ model: User, as: "User", attributes: ["email", "role"] }],
      },
    ],
    order: [[{ model: StatusHistory, as: "statusHistory" }, "createdAt", "ASC"]],
  });

  if (!request) {
    return res.status(404).json({
      error: "Заявка не найдена",
    });
  }

  if (!isAdmin(req.user) && request.userId !== req.user.id) {
    return res.status(403).json({
      error: "Это заявка другого пользователя",
    });
  }

  res.status(200).json(request);
};

const getRequestHistory = async (req, res) => {
  const id = Number(req.params.id);

  const request = await Request.findByPk(id);

  if (!request) {
    return res.status(404).json({ error: "Заявка не найдена" });
  }

  if (!isAdmin(req.user) && request.userId !== req.user.id) {
    return res.status(403).json({ error: "Это заявка другого пользователя" });
  }

  const history = await StatusHistory.findAll({
    where: { requestId: id },
    include: [{ model: User, as: "User", attributes: ["email", "role"] }],
    order: [["createdAt", "ASC"]],
  });

  res.status(200).json(history);
};

const PHONE_PATTERN = /^\+?[0-9()\-\s]{5,20}$/;

const createRequest = async (req, res) => {
  const { description, location, status, phone } = req.body;

  if (!description || !description.trim()) {
    return res.status(400).json({
      error: "Необходимо указать описание",
    });
  }

  if (!location || !location.trim()) {
    return res.status(400).json({
      error: "Необходимо указать локацию",
    });
  }

  if (description.length > 500) {
    return res.status(400).json({
      error: "Описание не должно превышать 500 символов",
    });
  }

  if (location.length > 300) {
    return res.status(400).json({
      error: "Адрес не должен превышать 300 символов",
    });
  }

  if (phone && !PHONE_PATTERN.test(phone)) {
    return res.status(400).json({
      error: "Телефон указан некорректно",
    });
  }

  const newRequest = await Request.create({
    description: description.trim(),
    location: location.trim(),
    status: isAdmin(req.user) && STATUSES.includes(status) ? status : "new",
    phone: phone ? phone.trim() : null,
    userId: req.user.id,
  });

  await StatusHistory.create({
    requestId: newRequest.id,
    userId: req.user.id,
    fromStatus: null,
    toStatus: newRequest.status,
  });

  res.status(201).json(newRequest);
};

const updateRequest = async (req, res) => {
  const id = Number(req.params.id);

  const { description, location, status, phone } = req.body;

  if (!description || !location) {
    return res.status(400).json({
      error: "Необходимо указать описание и локацию",
    });
  }

  if (phone && !PHONE_PATTERN.test(phone)) {
    return res.status(400).json({
      error: "Телефон указан некорректно",
    });
  }

  const request = await Request.findByPk(id);

  if (!request) {
    return res.status(404).json({
      error: "Заявка не найдена",
    });
  }

  if (!isAdmin(req.user) && request.userId !== req.user.id) {
    return res.status(403).json({
      error: "Это заявка другого пользователя",
    });
  }

  const previousStatus = request.status;

  const nextStatus =
    isAdmin(req.user) && STATUSES.includes(status) ? status : request.status;

  await request.update({
    description,
    location,
    status: nextStatus,
    phone: phone ? phone.trim() : request.phone,
  });

  if (nextStatus !== previousStatus) {
    await StatusHistory.create({
      requestId: request.id,
      userId: req.user.id,
      fromStatus: previousStatus,
      toStatus: nextStatus,
    });
  }

  res.status(200).json(request);
};

const assignOperator = async (req, res) => {
  const id = Number(req.params.id);

  const request = await Request.findByPk(id);

  if (!request) {
    return res.status(404).json({ error: "Заявка не найдена" });
  }

  const { operatorId } = req.body;

  if (operatorId) {
    const operator = await User.findByPk(Number(operatorId));

    if (!operator || operator.role !== "admin") {
      return res.status(400).json({ error: "Исполнителем может быть только диспетчер" });
    }
  }

  const previousStatus = request.status;
  const operatorIdValue = operatorId ? Number(operatorId) : null;

  await request.update({ operatorId: operatorIdValue });

  if (operatorIdValue && previousStatus === "new") {
    await request.update({ status: "in_progress" });

    await StatusHistory.create({
      requestId: request.id,
      userId: req.user.id,
      fromStatus: previousStatus,
      toStatus: "in_progress",
    });
  }

  res.status(200).json(request);
};

const deleteRequest = async (req, res) => {
  const id = Number(req.params.id);

  const request = await Request.findByPk(id);

  if (!request) {
    return res.status(404).json({
      error: "Заявка не найдена",
    });
  }

  if (!isAdmin(req.user) && request.userId !== req.user.id) {
    return res.status(403).json({
      error: "Это заявка другого пользователя",
    });
  }

  await request.destroy();

  res.status(200).json({
    message: "Заявка удалена",
  });
};

module.exports = {
  getAllRequests,
  getRequestById,
  getRequestHistory,
  assignOperator,
  createRequest,
  updateRequest,
  deleteRequest,
};
