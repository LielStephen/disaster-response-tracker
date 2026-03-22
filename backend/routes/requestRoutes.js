const express = require("express");
const {
  createEmergencyRequest,
  getEmergencyRequests,
} = require("../controllers/requestController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/create", protect, createEmergencyRequest);
router.get("/", getEmergencyRequests);

module.exports = router;
