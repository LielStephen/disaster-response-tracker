const Hospital = require("../models/Hospital");

const buildPoint = (lng, lat) => ({
  type: "Point",
  coordinates: [Number(lng), Number(lat)],
});

const addHospital = async (req, res) => {
  try {
    const {
      name,
      bedsAvailable,
      emergencySupportAvailable,
      contactNumber,
      latitude,
      longitude,
      location,
    } = req.body;

    const geoLocation =
      location ||
      buildPoint(
        longitude ?? req.body.lng,
        latitude ?? req.body.lat
      );

    const hospital = await Hospital.create({
      name,
      bedsAvailable,
      emergencySupportAvailable,
      contactNumber,
      location: geoLocation,
    });

    return res.status(201).json(hospital);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const getHospitals = async (_req, res) => {
  const hospitals = await Hospital.find().sort({ createdAt: -1 });
  return res.json(hospitals);
};

const getNearbyHospitals = async (req, res) => {
  const { lat, lng, distance } = req.query;

  if (!lat || !lng) {
    return res.status(400).json({ message: "lat and lng query parameters are required." });
  }

  try {
    const hospitals = await Hospital.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [Number(lng), Number(lat)],
          },
          $maxDistance: Number(distance) || 5000,
        },
      },
    });

    return res.json(hospitals);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

module.exports = {
  addHospital,
  getHospitals,
  getNearbyHospitals,
};
