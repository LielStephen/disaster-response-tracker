const express = require("express");
const { generateTriage } = require("../controllers/aiController");

const router = express.Router();

router.post("/triage", generateTriage);

module.exports = router;
