const express = require("express");
const authMiddleware = require("../Middleware/authMiddleware");
const { roleMiddleware } = require("../Middleware/roleMiddleware");
const {
  createSearch,
  getMySearches,
  getSearchById,
} = require("../Controller/searchController");

const router = express.Router();

router.post("/", authMiddleware, roleMiddleware("bulk_consumer"), createSearch);
router.get("/mine", authMiddleware, roleMiddleware("bulk_consumer"), getMySearches);
router.get("/:id", authMiddleware, roleMiddleware("bulk_consumer"), getSearchById);

module.exports = router;
