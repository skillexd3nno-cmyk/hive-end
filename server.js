// server.js
import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";

import quizRouter from "./routes/quiz.js";
import usersRouter from "./routes/users.js";          // existing
import projectsRouter from "./routes/projects.js";    // existing

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017/thehive";
mongoose.connect(MONGO_URL, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("MongoDB connected 😂😂😂😂😂😂😂😂😂"))
  .catch(err => console.error("MongoDB connection error:", err));

// Mount API routes
app.use("/api/quizzes", quizRouter);
app.use("/api/users", usersRouter);
app.use("/api/projects", projectsRouter);

// Basic health check
app.get("/api/health", (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
