"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Request extends Model {
    static associate(models) {
      Request.belongsTo(models.User, { foreignKey: "userId", as: "user" });
      Request.belongsTo(models.User, {
        foreignKey: "operatorId",
        as: "operator",
      });
      Request.hasMany(models.StatusHistory, {
        foreignKey: "requestId",
        as: "statusHistory",
      });
    }
  }
  Request.init(
    {
      description: DataTypes.STRING,
      location: DataTypes.STRING,
      status: DataTypes.STRING,
      phone: DataTypes.STRING,
      userId: DataTypes.INTEGER,
      operatorId: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "Request",
    },
  );
  return Request;
};
