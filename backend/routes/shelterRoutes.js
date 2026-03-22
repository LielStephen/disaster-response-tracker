const express = require("express");
const {
  addShelter,
  getShelters,
  getNearestShelters,
} = require("../controllers/shelterController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/add", protect, adminOnly, addShelter);
router.get("/", getShelters);
router.get("/nearest", getNearestShelters);

module.exports = router;
