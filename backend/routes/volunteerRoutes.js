const express = require("express");
const {
  registerVolunteer,
  updateVolunteerStatus,
  getVolunteers,
} = require("../controllers/volunteerController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", registerVolunteer);
router.patch("/update-status/:id", protect, adminOnly, updateVolunteerStatus);
router.get("/", getVolunteers);

module.exports = router;
