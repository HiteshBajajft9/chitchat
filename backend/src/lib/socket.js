import { Server } from "socket.io";
import { ENV } from "./env.js";
import express from "express";
import http from "http";
import { socketAuthMiddleware } from "../middleware/socket.auth.middleware.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [ENV.CLIENT_URL],
    credentials: true,
  },
});

// apply authentication middleware to check for valid tokens before allowing socket connections

io.use(socketAuthMiddleware);

// Send an event to every open tab/device of a user.
// Each socket joins a room named after its userId (see below), so emitting to that room
// reaches all of them. If the user is offline the room is empty and nothing is sent.
export function emitToUser(userId, event, data) {
  io.to(userId.toString()).emit(event, data);
}

// userId -> number of open connections (tabs/devices).
// A user can have several sockets at once, so they only go offline when the count hits 0.
const connectionCount = new Map();
const onlineUserIds = () => [...connectionCount.keys()];

io.on("connection", (socket) => {
  console.log("New client connected:", socket.user.username);
  //user can be accessed because of middleware that adds user info to socket object after verifying token
  const userId = socket.userId;

  socket.join(userId); // put this socket in the user's room

  const count = (connectionCount.get(userId) || 0) + 1;
  connectionCount.set(userId, count);

  if (count === 1) {
    // first connection: the user just came online, tell everyone
    io.emit("getOnlineUsers", onlineUserIds());
  } else {
    // extra tab: nothing changed for others, but this new tab still needs the list
    socket.emit("getOnlineUsers", onlineUserIds());
  }

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.user.username);
    const remaining = connectionCount.get(userId) - 1;

    if (remaining > 0) {
      connectionCount.set(userId, remaining); // other tabs still open: still online
    } else {
      connectionCount.delete(userId); // last tab closed: now offline, tell everyone
      io.emit("getOnlineUsers", onlineUserIds());
    }
  });
});

export { io, app, server };
