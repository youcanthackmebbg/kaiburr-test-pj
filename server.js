// server.js
const express = require("express");
const bodyParser = require("body-parser");
const { exec } = require("child_process");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
const PORT = 8080;

// ===== Middleware =====
app.use(cors());
app.use(bodyParser.json());

// ===== MongoDB Connection =====
mongoose
  .connect("mongodb://localhost:27017/tasksdb", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB error:", err));

// ===== Schemas =====
const TaskExecutionSchema = new mongoose.Schema({
  startTime: Date,
  endTime: Date,
  output: String,
});

const TaskSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  owner: String,
  command: String,
  taskExecutions: [TaskExecutionSchema],
});

const Task = mongoose.model("Task", TaskSchema);

// ===== Routes =====

// GET /tasks  (all or by id)
app.get("/tasks", async (req, res) => {
  const { id } = req.query;
  try {
    if (id) {
      const task = await Task.findOne({ id });
      if (!task) return res.status(404).send("Task not found");
      return res.json(task);
    }
    const tasks = await Task.find();
    res.json(tasks);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// PUT /tasks (create or update)
app.put("/tasks", async (req, res) => {
  const { id, name, owner, command } = req.body;
  if (!id || !command) return res.status(400).send("id and command required");
  try {
    const task = await Task.findOneAndUpdate(
      { id },
      { id, name, owner, command },
      { upsert: true, new: true }
    );
    res.json(task);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// DELETE /task/:id
app.delete("/task/:id", async (req, res) => {
  try {
    const deleted = await Task.findOneAndDelete({ id: req.params.id });
    if (!deleted) return res.status(404).send("Task not found");
    res.sendStatus(204);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// GET /search?name=foo
app.get("/search", async (req, res) => {
  const { name } = req.query;
  if (!name) return res.status(400).send("Missing name");
  try {
    const found = await Task.find({
      name: { $regex: name, $options: "i" },
    });
    if (found.length === 0) return res.status(404).send("No tasks found");
    res.json(found);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// PUT /execute/:id
app.put("/execute/:id", async (req, res) => {
  try {
    const task = await Task.findOne({ id: req.params.id });
    if (!task) return res.status(404).send("Task not found");

    const startTime = new Date();
    exec(task.command, async (error, stdout, stderr) => {
      const endTime = new Date();
      const execution = {
        startTime,
        endTime,
        output: error ? stderr || error.message : stdout,
      };
      task.taskExecutions.push(execution);
      await task.save();
      res.json(execution);
    });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// ===== Start server =====
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
