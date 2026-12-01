"use strict";

const bcrypt = require("bcrypt");

const USERS = [
  { email: "admin@mail.com", role: "admin" },
  { email: "user1@mail.com", role: "user" },
  { email: "user2@mail.com", role: "user" },
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const [existing] = await queryInterface.sequelize.query(
      `SELECT COUNT(*)::int AS count FROM "Users"`,
    );

    if (existing[0].count > 0) {
      return;
    }

    const passwordHash = await bcrypt.hash("123456", 10);

    await queryInterface.bulkInsert(
      "Users",
      USERS.map((user) => ({
        ...user,
        passwordHash,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("Users", {
      email: USERS.map((user) => user.email),
    });
  },
};
