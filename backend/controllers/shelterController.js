const Shelter = require("../models/Shelter");

const buildPoint = (lng, lat) => ({
  type: "Point",
  coordinates: [Number(lng), Number(lat)],
});

const addShelter = async (req, res) => {
  try {
    const {
      name,
      capacity,
      currentOccupancy,
      resourcesAvailable,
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

    const shelter = await Shelter.create({
      name,
      capacity,
      currentOccupancy,
      resourcesAvailable,
      location: geoLocation,
    });

    return res.status(201).json(shelter);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const getShelters = async (_req, res) => {
  const shelters = await Shelter.find().sort({ createdAt: -1 });
  return res.json(shelters);
};

const getNearestShelters = async (req, res) => {
  const { lat, lng } = req.query;

  if (!lat || !lng) {
    return res.status(400).json({ message: "lat and lng query parameters are required." });
  }

  try {
    const shelters = await Shelter.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [Number(lng), Number(lat)],
          },
          $maxDistance: 5000,
        },
      },
    });

    return res.json(shelters);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

module.exports = {
  addShelter,
  getShelters,
  getNearestShelters,
};
