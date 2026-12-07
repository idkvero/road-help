process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_secret_key";

const request = require("supertest");
const app = require("../app");
const { User, Request, sequelize } = require("../models");

let token;
let adminToken;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  await User.create({
    email: "user@test.com",
    passwordHash: "$2b$10$abcdefghijklmnopqrstuv",
    role: "user",
  });

  const userLogin = await request(app)
    .post("/auth/login")
    .send({ email: "user@test.com", password: "wrong" });

  expect(userLogin.status).toBe(401);

  const bcrypt = require("bcrypt");
  const hash = await bcrypt.hash("123456", 10);

  await User.update(
    { passwordHash: hash },
    { where: { email: "user@test.com" } },
  );

  const ok = await request(app)
    .post("/auth/login")
    .send({ email: "user@test.com", password: "123456" });

  token = ok.body.token;

  await User.create({
    email: "admin@test.com",
    passwordHash: hash,
    role: "admin",
  });

  const admin = await request(app)
    .post("/auth/login")
    .send({ email: "admin@test.com", password: "123456" });

  adminToken = admin.body.token;
});

afterAll(async () => {
  await sequelize.close();
});

describe("Служебный эндпоинт", () => {
  test("GET /health отвечает 200 и статусом ok", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("несуществующий маршрут даёт 404", async () => {
    const res = await request(app).get("/nope");

    expect(res.status).toBe(404);
  });
});

describe("Аутентификация", () => {
  test("регистрация нового пользователя возвращает 201", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "new@test.com", password: "123456" });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe("new@test.com");
    expect(res.body.role).toBe("user");
  });

  test("повторная регистрация — 409", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "new@test.com", password: "123456" });

    expect(res.status).toBe(409);
  });

  test("регистрация с коротким паролем — 400", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "short@test.com", password: "123" });

    expect(res.status).toBe(400);
  });

  test("вход с неверным паролем — 401", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "user@test.com", password: "wrong" });

    expect(res.status).toBe(401);
  });

  test("вход возвращает JWT", async () => {
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });
});

describe("Заявки и права доступа", () => {
  test("без токена список заявок недоступен — 401", async () => {
    const res = await request(app).get("/requests");

    expect(res.status).toBe(401);
  });

  test("с токеном заявка создаётся — 201", async () => {
    const res = await request(app)
      .post("/requests")
      .set("Authorization", `Bearer ${token}`)
      .send({ description: "Спустило колесо", location: "Минск" });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("new");
  });

  test("создание без описания — 400", async () => {
    const res = await request(app)
      .post("/requests")
      .set("Authorization", `Bearer ${token}`)
      .send({ location: "Минск" });

    expect(res.status).toBe(400);
  });

  test("пользователь видит только свои заявки", async () => {
    const res = await request(app)
      .get("/requests")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.every((item) => item.userId === res.body[0].userId)).toBe(true);
  });

  test("пользователь не может менять статус — статус остаётся new", async () => {
    const created = await Request.create({
      description: "Тестовая",
      location: "Минск",
      status: "new",
      userId: 1,
    });

    const res = await request(app)
      .put(`/requests/${created.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        description: "Обновлено",
        location: "Минск",
        status: "completed",
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("new");
  });

  test("администратор может менять статус", async () => {
    const created = await Request.create({
      description: "Для админа",
      location: "Минск",
      status: "new",
      userId: 1,
    });

    const res = await request(app)
      .put(`/requests/${created.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        description: "Для админа",
        location: "Минск",
        status: "completed",
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("completed");
  });

  test("несуществующая заявка — 404", async () => {
    const res = await request(app)
      .get("/requests/999999")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(404);
  });

  test("доступ с испорченным токеном — 401", async () => {
    const res = await request(app)
      .get("/requests")
      .set("Authorization", "Bearer broken.token.value");

    expect(res.status).toBe(401);
  });
});

describe("Назначение исполнителя", () => {
  test("админ берёт заявку: статус становится in_progress", async () => {
    const created = await request(app)
      .post("/requests")
      .set("Authorization", `Bearer ${token}`)
      .send({ description: "Нужен эвакуатор", location: "Минск" });

    const res = await request(app)
      .patch(`/requests/${created.body.id}/operator`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ operatorId: 2 });

    expect(res.status).toBe(200);
    expect(res.body.operatorId).toBe(2);
    expect(res.body.status).toBe("in_progress");
  });

  test("пользователь не может назначить исполнителя — 403", async () => {
    const res = await request(app)
      .patch("/requests/1/operator")
      .set("Authorization", `Bearer ${token}`)
      .send({ operatorId: 2 });

    expect(res.status).toBe(403);
  });

  test("назначение не-админа исполнителем — 400", async () => {
    const res = await request(app)
      .patch("/requests/1/operator")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ operatorId: 1 });

    expect(res.status).toBe(400);
  });

  test("в списке приходит исполнитель", async () => {
    const res = await request(app)
      .get("/requests")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const withOperator = res.body.find((item) => item.operator);

    expect(withOperator).toBeTruthy();
    expect(withOperator.operator.role).toBe("admin");
  });
});
