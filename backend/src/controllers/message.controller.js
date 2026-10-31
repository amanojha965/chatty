import mongoose from "mongoose";
import User from "../models/user.model.js";
import Message from "../models/message.model.js";

import cloudinary, { isCloudinaryConfigured } from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

const BASE64_IMAGE_REGEX = /^data:image\/(png|jpe?g|gif|webp);base64,([A-Za-z0-9+/=]+)$/i;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_MESSAGE_TEXT_LENGTH = 5000;
const MAX_SEARCH_QUERY_LENGTH = 100;
const MAX_SEARCH_RESULTS = 100;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const markConversationMessagesSeen = async (senderId, receiverId) => {
  const seenAt = new Date();
  const result = await Message.updateMany(
    { senderId, receiverId, seen: { $ne: true } },
    { $set: { seen: true, seenAt } }
  );

  if (result.modifiedCount > 0) {
    const senderRoom = getReceiverSocketId(senderId);
    if (senderRoom) {
      io.to(senderRoom).emit("messagesSeen", {
        receiverId: receiverId.toString(),
        seenAt,
      });
    }
  }

  return { modifiedCount: result.modifiedCount, seenAt };
};

/** Lists all registered contacts excluding the currently authenticated user. */
export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } })
      .select("-password")
      .sort({ fullName: 1 })
      .lean();

    res.status(200).json(filteredUsers);
  } catch (error) {
    console.error("Error in getUsersForSidebar:", error.message);
    res.status(500).json({ message: "Internal server error", error: "Internal server error" });
  }
};

/** Fetches chronological message history with a contact and marks incoming messages seen. */
export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userToChatId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    await markConversationMessagesSeen(userToChatId, myId);

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    })
      .sort({ createdAt: 1 })
      .lean();

    res.status(200).json(messages);
  } catch (error) {
    console.error("Error in getMessages controller:", error.message);
    res.status(500).json({ message: "Internal server error", error: "Internal server error" });
  }
};

/** Searches case-insensitively across message text within a two-user conversation. */
export const searchMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userToChatId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const queryText = typeof req.query?.q === "string" ? req.query.q.trim() : "";
    if (!queryText) {
      return res.status(400).json({ message: "Search query is required" });
    }

    if (queryText.length > MAX_SEARCH_QUERY_LENGTH) {
      return res.status(400).json({ message: "Search query cannot exceed 100 characters" });
    }

    const escapedQuery = escapeRegex(queryText);

    const matches = await Message.find({
      $and: [
        {
          $or: [
            { senderId: myId, receiverId: userToChatId },
            { senderId: userToChatId, receiverId: myId },
          ],
        },
        { text: { $regex: escapedQuery, $options: "i" } },
      ],
    })
      .sort({ createdAt: 1 })
      .limit(MAX_SEARCH_RESULTS)
      .lean();

    res.status(200).json(matches);
  } catch (error) {
    console.error("Error in searchMessages controller:", error.message);
    res.status(500).json({ message: "Internal server error", error: "Internal server error" });
  }
};

/** Marks unread messages from a given sender as seen and notifies them over Socket.IO. */
export const markMessagesAsSeen = async (req, res) => {
  try {
    const { id: senderId } = req.params;
    const myId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(senderId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (String(senderId) === String(myId)) {
      return res.status(200).json({ modifiedCount: 0, seenAt: null });
    }

    const result = await markConversationMessagesSeen(senderId, myId);

    res.status(200).json(result);
  } catch (error) {
    console.error("Error in markMessagesAsSeen controller:", error.message);
    res.status(500).json({ message: "Internal server error", error: "Internal server error" });
  }
};

/** Validates and saves a text/image message, then emits it to active user sessions. */
export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(receiverId)) {
      return res.status(400).json({ message: "Invalid receiver ID" });
    }

    const receiverExists = await User.exists({ _id: receiverId });
    if (!receiverExists) {
      return res.status(404).json({ message: "Recipient user not found" });
    }

    const trimmedText = typeof text === "string" ? text.trim() : "";

    if (!trimmedText && !image) {
      return res.status(400).json({ message: "Message text or image is required" });
    }

    if (trimmedText.length > MAX_MESSAGE_TEXT_LENGTH) {
      return res.status(400).json({ message: "Message cannot exceed 5000 characters" });
    }

    let imageUrl;
    if (image) {
      if (typeof image !== "string") {
        return res.status(400).json({ message: "Invalid image payload" });
      }

      const match = image.match(BASE64_IMAGE_REGEX);
      if (!match) {
        return res.status(400).json({
          message: "Invalid image format. Only PNG, JPEG, WebP, and GIF images are allowed",
        });
      }

      const base64Data = match[2];
      const estimatedBytes = Math.ceil((base64Data.length * 3) / 4);
      if (estimatedBytes > MAX_IMAGE_BYTES) {
        return res.status(400).json({ message: "Image size must be less than 5MB" });
      }

      if (!isCloudinaryConfigured()) {
        return res.status(503).json({
          message: "Image upload service is not configured",
        });
      }

      const uploadResponse = await cloudinary.uploader.upload(image, {
        folder: "chatty/messages",
        resource_type: "image",
      });
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text: trimmedText || undefined,
      image: imageUrl,
    });

    await newMessage.save();

    const receiverRoom = getReceiverSocketId(receiverId);
    if (receiverRoom) {
      io.to(receiverRoom).emit("newMessage", newMessage);
    }

    const senderRoom = getReceiverSocketId(senderId.toString());
    if (senderRoom && senderRoom !== receiverRoom) {
      io.to(senderRoom).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.error("Error in sendMessage controller:", error.message);
    res.status(500).json({ message: "Failed to send message", error: "Internal server error" });
  }
};
