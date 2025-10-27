const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => console.log("MongoDB Connected"))
    .catch((err) => console.error(err));

// Message Schema
const MessageSchema = new mongoose.Schema({
    chatId: String,
    senderId: String,
    receiverId: String,
    text: String,
    createdAt: { type: Date, default: Date.now },
});
const Message = mongoose.model("Message", MessageSchema);

// HTTP Server
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
    cors: {
        origin: "*", // later তুমি frontend domain দিতে পারো
        methods: ["GET", "POST"],
    },
});

// Socket Events
io.on("connection", (socket) => {
    console.log("🟢 User connected:", socket.id);

    socket.on("join_room", (chatId) => {
        socket.join(chatId);
        console.log(`User joined room: ${chatId}`);
    });

    socket.on("send_message", async (data) => {
        const { chatId, senderId, receiverId, text } = data;
        const message = new Message({ chatId, senderId, receiverId, text });
        await message.save();

        io.to(chatId).emit("receive_message", message);
    });

    socket.on("disconnect", () => {
        console.log("🔴 User disconnected:", socket.id);
    });
});

// Express route (for test)
app.get("/", (req, res) => {
    res.send("Chat server is running 🚀");
});

// Port config
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
