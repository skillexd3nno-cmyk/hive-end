// routes/projects.js
import express from "express";
import Project from "../models/Project.js";
import { verifyToken, verifyTokenAndAuthorization, verifyTokenAndAdmin } from "../middleware/verifyToken.js";

const router = express.Router();

// ✅ Create a new project (any logged-in user)
router.post("/", verifyToken, async (req, res) => {
  const newProject = new Project({
    title: req.body.title,
    description: req.body.description,
    createdBy: req.user.id, // take from JWT
  });

  try {
    const savedProject = await newProject.save();
    res.status(201).json(savedProject);
  } catch (err) {
    res.status(500).json(err);
  }
});

// ✅ Update project (only project creator or admin)
router.put("/:id", verifyToken, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) return res.status(404).json("Project not found!");
    if (project.createdBy !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json("You are not allowed to update this project!");
    }

    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );

    res.status(200).json(updatedProject);
  } catch (err) {
    res.status(500).json(err);
  }
});

// ✅ Delete project (only project creator or admin)
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) return res.status(404).json("Project not found!");
    if (project.createdBy !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json("You are not allowed to delete this project!");
    }

    await Project.findByIdAndDelete(req.params.id);
    res.status(200).json("Project deleted!");
  } catch (err) {
    res.status(500).json(err);
  }
});

// ✅ Get single project (any logged-in user)
router.get("/:id", verifyToken, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    res.status(200).json(project);
  } catch (err) {
    res.status(500).json(err);
  }
});

// ✅ Get all projects (admin only)
router.get("/", verifyTokenAndAdmin, async (req, res) => {
  try {
    const projects = await Project.find();
    res.status(200).json(projects);
  } catch (err) {
    res.status(500).json(err);
  }
});

export default router;