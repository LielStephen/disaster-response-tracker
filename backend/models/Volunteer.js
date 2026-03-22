const mongoose = require("mongoose");

const pointField = {
  type: {
    type: String,
    enum: ["Point"],
    required: true,
  },
  coordinates: {
    type: [Number],
    required: true,
    validate: {
      validator: (value) => Array.isArray(value) && value.length === 2,
      message: "Coordinates must be [longitude, latitude].",
    },
  },
};

const volunteerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
    },
    availabilityStatus: {
      type: String,
      enum: ["available", "assigned", "offline"],
      default: "available",
    },
    location: pointField,
    assignedLocation: pointField,
  },
  { timestamps: true }
);

volunteerSchema.index({ location: "2dsphere" });
volunteerSchema.index({ assignedLocation: "2dsphere" });

module.exports = mongoose.model("Volunteer", volunteerSchema);
