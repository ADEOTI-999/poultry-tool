const requireLogin = require("../middleware/auth");

const express = require("express");
const mongoose = require("mongoose");
const Records = require("../models/records");
const router = express.Router();
router.use(requireLogin); // every route below now requires login

// Rejects malformed ids before they reach MongoDB
const validateId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "Invalid id" });
  }
  next();
};
async function compute(data, userId, beforeDate) {
  const batch_no = String(data.batch_no).trim();
  const filter = { batch_no, user: userId };
  if (beforeDate) filter.createdAt = { $lt: beforeDate };
  const prev = await Records.findOne(filter).sort({ createdAt: -1 });

  const original_birds = prev
    ? prev.original_birds
    : Number(data.original_birds);
  const birdsBefore = prev ? prev.number_of_birds : original_birds;
  const opening_stock = prev
    ? prev.opening_stock + prev.todays_production - prev.eggs_supplied
    : 0;

  const number_of_birds = birdsBefore - Number(data.mortality);

  const percentage_production =
    number_of_birds > 0
      ? (Number(data.todays_production) / number_of_birds) * 100
      : 0;

  return {
    batch_no,
    original_birds,
    opening_stock,
    number_of_birds,
    percentage_production,
  };
}
// GET all records (newest first)
router.get("/", async (req, res) => {
  try {
    const records = await Records.find({ user: req.session.userId }).sort({
      createdAt: 1,
    });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET one record by id
router.get("/:id", validateId, async (req, res) => {
  try {
    const record = await Records.findOne({
      _id: req.params.id,
      user: req.session.userId,
    });
    if (!record) return res.status(404).json({ message: "Record not found" });
    res.json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST
router.post("/", async (req, res) => {
  try {
    const { todays_production, eggs_supplied, mortality } = req.body;
    const computed = await compute(req.body, req.session.userId);
    const record = new Records({
      ...computed,
      user: req.session.userId,
      todays_production,
      eggs_supplied,
      mortality,
    });
    res.status(201).json(await record.save());
  } catch (err) {
    res
      .status(err.name === "ValidationError" ? 400 : 500)
      .json({ message: err.message });
  }
});

// PATCH
router.patch("/:id", validateId, async (req, res) => {
  try {
    const record = await Records.findOne({
      _id: req.params.id,
      user: req.session.userId,
    });
    if (!record) return res.status(404).json({ message: "Record not found" });

    const merged = { ...record.toObject(), ...req.body };
    const computed = await compute(
      merged,
      req.session.userId,
      record.createdAt,
    );

    record.set({
      ...computed,
      todays_production: merged.todays_production,
      eggs_supplied: merged.eggs_supplied,
      mortality: merged.mortality,
    });
    res.json(await record.save());
  } catch (err) {
    res
      .status(err.name === "ValidationError" ? 400 : 500)
      .json({ message: err.message });
  }
});

// DELETE a record
router.delete("/:id", validateId, async (req, res) => {
  try {
    const deleted = await Records.findOneAndDelete({
      _id: req.params.id,
      user: req.session.userId,
    });
    if (!deleted) return res.status(404).json({ message: "Record not found" });
    res.json({ message: "Record deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
