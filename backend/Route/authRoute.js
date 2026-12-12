const express = require("express");
const authMiddleware = require("../Middleware/authMiddleware");
const {
  register,
  operatorRegister,
  login,
  getMe,
} = require("../Controller/authController");

const router = express.Router();

router.post("/register", register);
router.post("/operator/register", operatorRegister);
router.post("/login", login);
router.get("/me", authMiddleware, getMe);

module.exports = router;
