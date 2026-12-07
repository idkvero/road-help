"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class StatusHistory extends Model {
    static associate(models) {
      StatusHistory.belongsTo(models.Request, { foreignKey: "requestId" });
      StatusHistory.belongsTo(models.User, { foreignKey: "userId" });
    }
  }
  StatusHistory.init(
    {
      requestId: DataTypes.INTEGER,
      userId: DataTypes.INTEGER,
      fromStatus: DataTypes.STRING,
      toStatus: DataTypes.STRING,
    },
    {
      sequelize,
      modelName: "StatusHistory",
      tableName: "StatusHistory",
    },
  );
  return StatusHistory;
};
