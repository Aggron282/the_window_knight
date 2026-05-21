const  mongoose = require( "mongoose");

const jobSchema = new mongoose.Schema({
  clientName: { type: String, required: true },
  location:   { type: String, required: true },
  date:       { type: Date,   required: true },
  time:       { type: String, required: true },
  price:      { type: Number, required: true },
  email:      { type: String },
  phone_number: { type: String },
  recurrence: {
    type: String,
    enum: ["One-Time", "Bi-Weekly", "Monthly"],
    default: "One-Time"
  },
  status: {
    type: String,
    enum: ["pending", "completed", "failed"],
    default: "pending"
  },
  // NEW:
  paid: { type: Boolean, default: false },

  notes:     { type: String },
  createdAt: { type: Date, default: Date.now }
});


module.exports =  mongoose.model("Job", jobSchema);
