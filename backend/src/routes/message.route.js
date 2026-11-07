import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  getMessages,
  getUsersForSidebar,
  markMessagesAsSeen,
  searchMessages,
  sendMessage,
} from "../controllers/message.controller.js";

/** Protected messaging routes mounted under /api/messages (static paths registered before :id). */
const router = express.Router();

router.get("/users", protectRoute, getUsersForSidebar);
router.put("/seen/:id", protectRoute, markMessagesAsSeen);
router.get("/search/:id", protectRoute, searchMessages);
router.get("/:id", protectRoute, getMessages);

router.post("/send/:id", protectRoute, sendMessage);

export default router;
