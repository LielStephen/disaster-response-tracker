const express = require("express");
const {
  addHospital,
  getHospitals,
  getNearbyHospitals,
} = require("../controllers/hospitalController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/add", protect, adminOnly, addHospital);
router.get("/", getHospitals);
router.get("/nearby", getNearbyHospitals);

module.exports = router;
