const express = require("express");

const router = express.Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Green House backend is healthy",
    environment: process.env.NODE_ENV || "development",
  });
});

module.exports = router;
