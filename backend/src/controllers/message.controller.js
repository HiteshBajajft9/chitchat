import Message from "../models/Message.js";
import User from "../models/User.js";
import cloudinary from "../lib/cloudinary.js";
import { emitToUser } from "../lib/socket.js";

export const getContacts = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select(
      "username email profilePicture"
    );
    res.status(200).json({ contacts: filteredUsers });
  } catch (error) {
    console.error("Error fetching contacts:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getChatByUserId = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const otherUserId = req.params.userId;

    // Pagination: return the latest 50 messages; pass ?before=<date> to load older ones
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const before = req.query.before ? new Date(req.query.before) : null;

    const query = {
      $or: [
        { senderId: loggedInUserId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: loggedInUserId },
      ],
    };
    if (before && !isNaN(before)) query.createdAt = { $lt: before };

    const messages = await Message.find(query)
      .sort({ createdAt: -1 }) // newest first, so the index can be used
      .limit(limit)
      .lean();

    res.status(200).json(messages.reverse()); // oldest-to-newest for the chat UI
  } catch (error) {
    console.error("Error fetching chat:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const receiverId = req.params.userId;
    const senderId = req.user._id;

    if (!text && !image) {
      return res.status(400).json({ message: "Message text or image is required" });
    }
    if (senderId.toString() === receiverId.toString()) {
      return res.status(400).json({ message: "You cannot send a message to yourself" });
    }
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: "Receiver not found" });
    }

    let imageUrl;
    if (image) {
      //upload to cloudinary and get the url
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId: senderId,
      receiverId: receiverId,
      text,
      image: imageUrl,
    });

    await newMessage.save();

    // deliver live to every tab the receiver has open (does nothing if they're offline)
    emitToUser(receiverId, "newMessage", newMessage);

    // also send it to the sender's own tabs, so their other open tabs show it too.
    // clientId is the temporary id the sending tab gave its optimistic copy: echoing it back
    // lets that tab swap the copy for this message instead of showing it twice.
    const { clientId } = req.body;
    emitToUser(senderId, "newMessage", {
      ...newMessage.toObject(),
      clientId: typeof clientId === "string" ? clientId.slice(0, 64) : undefined,
    });

    res.status(201).json({ message: "Message sent successfully", newMessage });
  } catch (error) {
    console.error("Error sending message:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getChats = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;

    // Ask MongoDB for just the unique partner ids instead of loading every message.
    // Each query matches an index on Message, so MongoDB can answer it from the index
    // without reading the messages themselves:
    //   people I sent to      -> index { senderId, receiverId, ... }
    //   people who sent to me -> index { receiverId, senderId }
    const [sentTo, receivedFrom] = await Promise.all([
      Message.distinct("receiverId", { senderId: loggedInUserId }),
      Message.distinct("senderId", { receiverId: loggedInUserId }),
    ]);

    // merge both lists, removing anyone who appears in both
    const chatPartners = [...new Set([...sentTo, ...receivedFrom].map((id) => id.toString()))];

    const chats = await User.find({ _id: { $in: chatPartners } }).select(
      "username email profilePicture"
    );

    res.status(200).json(chats);
  } catch (error) {
    console.error("Error fetching chats:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
