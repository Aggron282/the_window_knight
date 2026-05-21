const mongoose = require("mongoose");

const jobVisitSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  date: { type: Date, required: true },
  time: { type: String, required: true },
  status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
  paid: { type: Boolean, default: false },
  notes: String
});

module.exports = mongoose.model("JobVisit", jobVisitSchema);
