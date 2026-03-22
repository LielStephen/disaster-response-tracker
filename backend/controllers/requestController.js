const EmergencyRequest = require("../models/EmergencyRequest");

const buildPoint = (lng, lat) => ({
  type: "Point",
  coordinates: [Number(lng), Number(lat)],
});

const createEmergencyRequest = async (req, res) => {
  try {
    const {
      requestType,
      description,
      urgencyLevel,
      status,
      latitude,
      longitude,
      location,
    } = req.body;

    const request = await EmergencyRequest.create({
      requestType,
      description,
      urgencyLevel,
      status,
      location:
        location ||
        buildPoint(longitude ?? req.body.lng, latitude ?? req.body.lat),
    });

    return res.status(201).json(request);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const getEmergencyRequests = async (_req, res) => {
  const requests = await EmergencyRequest.find().sort({ createdAt: -1 });
  return res.json(requests);
};

module.exports = {
  createEmergencyRequest,
  getEmergencyRequests,
};
