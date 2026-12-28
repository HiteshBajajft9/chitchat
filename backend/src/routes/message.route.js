import express from 'express';
import mongoose from 'mongoose';
import { getContacts , getChatByUserId , sendMessage, getChats } from '../controllers/message.controller.js';
import { protectRoute } from '../middleware/auth.middleware.js';
import { arcjetProtection } from '../middleware/arcjet.middleware.js';

const router = express.Router();

router.use(arcjetProtection,protectRoute); // Apply authentication middleware to all routes in this router

// Runs before any route below that has :userId in its path.
// A malformed id would make Mongoose throw a CastError (500), so reject it here with a 400.
router.param("userId", (req, res, next, userId) => {
  if (!mongoose.isValidObjectId(userId)) {
    return res.status(400).json({ message: "Invalid user id" });
  }
  next();
});

router.get("/contacts", getContacts);
router.get("/chats", getChats);
router.get("/chats/:userId",getChatByUserId);
router.post("/send/:userId",  sendMessage);
// router.delete("/delete/:messageId", deleteMessage);

export default router;