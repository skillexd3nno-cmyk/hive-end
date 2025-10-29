// routes/quiz.js
import express from "express";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/QuizAttempt.js";
import { verifyToken, verifyTokenAndAdmin } from "../middleware/verifyToken.js";

const router = express.Router();

/** Create quiz (admin) */
router.post("/", verifyTokenAndAdmin, async (req, res) => {
  try {
    const q = new Quiz(req.body);
    const saved = await q.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ message: "Failed to create quiz", error: err });
  }
});

/** List quizzes (logged in) */
router.get("/", verifyToken, async (req, res) => {
  try {
    const quizzes = await Quiz.find({}, "-questions.answer"); // don't expose answers
    res.status(200).json(quizzes);
  } catch (err) {
    res.status(500).json(err);
  }
});

/** Get quiz by id (hide correct answers) */
router.get("/:id", verifyToken, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const safeQuiz = {
      _id: quiz._id,
      title: quiz.title,
      description: quiz.description,
      questions: quiz.questions.map(q => ({
        _id: q._id,
        question: q.question,
        options: q.options
      })),
      passThreshold: quiz.passThreshold
    };

    res.status(200).json(safeQuiz);
  } catch (err) {
    res.status(500).json(err);
  }
});

/** Submit quiz answers */
router.post("/:id/submit", verifyToken, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const { answers } = req.body;
    if (!Array.isArray(answers)) return res.status(400).json({ message: "Invalid answers format" });

    const totalQuestions = quiz.questions.length;
    let score = 0;

    const qById = new Map();
    quiz.questions.forEach((q, idx) => {
      qById.set(String(q._id), { q, idx });
      qById.set(String(idx), { q, idx });
    });

    const results = quiz.questions.map(q => ({
      questionId: q._id,
      question: q.question,
      correctAnswer: q.answer,
      userAnswer: null,
      isCorrect: false
    }));

    for (const a of answers) {
      if (!a || a.questionId === undefined || a.answer === undefined) continue;
      const key = String(a.questionId);
      const found = qById.get(key);
      if (!found) continue;
      const { q, idx } = found;
      const userAnswer = a.answer === null ? null : String(a.answer).trim();
      const correctAnswer = String(q.answer).trim();
      const isCorrect = userAnswer && userAnswer === correctAnswer;
      results[idx].userAnswer = userAnswer;
      results[idx].isCorrect = Boolean(isCorrect);
      if (isCorrect) score++;
    }

    const passThreshold = (typeof quiz.passThreshold === "number")
      ? quiz.passThreshold
      : Math.ceil(totalQuestions * 0.7);

    const passed = score >= passThreshold;

    await QuizAttempt.create({
      userId: req.user.id,
      quizId: quiz._id,
      score,
      totalQuestions,
      passed,
      results
    });

    res.status(200).json({ totalQuestions, score, passed, passThreshold, results });
  } catch (err) {
    res.status(500).json({ message: "Submit failed", error: err });
  }
});

/** Get current user's attempts */
router.get("/attempts/me", verifyToken, async (req, res) => {
  try {
    const attempts = await QuizAttempt.find({ userId: req.user.id }).populate("quizId", "title").sort({ createdAt: -1 });
    res.status(200).json(attempts);
  } catch (err) {
    res.status(500).json(err);
  }
});

/** Admin: all attempts */
router.get("/attempts", verifyTokenAndAdmin, async (req, res) => {
  try {
    const attempts = await QuizAttempt.find().populate("quizId", "title").populate("userId", "username email").sort({ createdAt: -1 });
    res.status(200).json(attempts);
  } catch (err) {
    res.status(500).json(err);
  }
});

export default router;
