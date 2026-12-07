const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Message = sequelize.define(
    "Message",
    {
      requestId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      author: {
        type: DataTypes.STRING(60),
        allowNull: false,
      },
      text: {
        type: DataTypes.STRING(1000),
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: "message",
      },
    },
    {
      tableName: "Messages",
      indexes: [{ fields: ["requestId", "createdAt"] }],
    },
  );

  return Message;
};
