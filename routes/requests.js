const express = require("express");
const router = express.Router();

const {
  getAllRequests,
  getRequestById,
  getRequestHistory,
  createRequest,
  updateRequest,
  deleteRequest,
} = require("../controllers/requestsController");
const { auth } = require("../middleware/auth");

router.use(auth);

router.get("/", getAllRequests);

router.get("/:id/history", getRequestHistory);

router.get("/:id", getRequestById);

router.post("/", createRequest);

router.put("/:id", updateRequest);

router.delete("/:id", deleteRequest);

module.exports = router;
