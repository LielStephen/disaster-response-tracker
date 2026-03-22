const Volunteer = require("../models/Volunteer");

const buildPoint = (lng, lat) => ({
  type: "Point",
  coordinates: [Number(lng), Number(lat)],
});

const registerVolunteer = async (req, res) => {
  try {
    const {
      name,
      phone,
      skills,
      availabilityStatus,
      latitude,
      longitude,
      location,
      assignedLocation,
    } = req.body;

    const geoPoint =
      location ||
      buildPoint(longitude ?? req.body.lng, latitude ?? req.body.lat);

    const volunteer = await Volunteer.create({
      name,
      phone,
      skills: Array.isArray(skills)
        ? skills
        : String(skills || "")
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
      availabilityStatus,
      location: geoPoint,
      assignedLocation: assignedLocation || geoPoint,
    });

    return res.status(201).json(volunteer);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const updateVolunteerStatus = async (req, res) => {
  try {
    const volunteer = await Volunteer.findByIdAndUpdate(
      req.params.id,
      {
        availabilityStatus: req.body.availabilityStatus,
        ...(req.body.location ? { location: req.body.location } : {}),
        ...(req.body.assignedLocation
          ? { assignedLocation: req.body.assignedLocation }
          : {}),
      },
      { new: true, runValidators: true }
    );

    if (!volunteer) {
      return res.status(404).json({ message: "Volunteer not found." });
    }

    return res.json(volunteer);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const getVolunteers = async (_req, res) => {
  const volunteers = await Volunteer.find().sort({ createdAt: -1 });
  return res.json(volunteers);
};

module.exports = {
  registerVolunteer,
  updateVolunteerStatus,
  getVolunteers,
};
