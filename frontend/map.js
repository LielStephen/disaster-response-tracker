const statusBox = document.getElementById("status-box");
const requestLatInput = document.getElementById("request-lat");
const requestLngInput = document.getElementById("request-lng");
const aiResponseBox = document.getElementById("ai-response-box");
const recommendationBox = document.getElementById("recommendation-box");
const authBox = document.getElementById("auth-box");

const map = L.map("map").setView([20.5937, 78.9629], 5);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

const layers = {
  shelters: L.layerGroup().addTo(map),
  hospitals: L.layerGroup().addTo(map),
  requests: L.layerGroup().addTo(map),
  volunteers: L.layerGroup().addTo(map),
  guidance: L.layerGroup().addTo(map),
};

let userMarker = null;
let currentPosition = null;

function setStatus(message) {
  statusBox.textContent = message;
}

function setAiResponse(message) {
  aiResponseBox.textContent = message;
}

function setRecommendation(message) {
  recommendationBox.textContent = message;
}

function setAuthMessage(message) {
  authBox.textContent = message;
}

function buildIcon(type) {
  return L.divIcon({
    className: "",
    html: `<div class="custom-marker ${type}"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -12],
  });
}

function buildRecommendationIcon() {
  return L.divIcon({
    className: "",
    html: '<div class="recommendation-pin"></div>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -12],
  });
}

function addMarker(group, [lng, lat], type, html) {
  return L.marker([lat, lng], { icon: buildIcon(type) }).bindPopup(html).addTo(group);
}

function updateUserMarker(lat, lng) {
  if (userMarker) {
    userMarker.setLatLng([lat, lng]);
  } else {
    userMarker = L.marker([lat, lng], { icon: buildIcon("user") })
      .bindPopup("You are here")
      .addTo(map);
  }
}

function clearGuidance() {
  layers.guidance.clearLayers();
}

function toRadians(value) {
  return (value * Math.PI) / 180;
}

function getDistanceKm(pointA, pointB) {
  const earthRadiusKm = 6371;
  const latDelta = toRadians(pointB.lat - pointA.lat);
  const lngDelta = toRadians(pointB.lng - pointA.lng);
  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(toRadians(pointA.lat)) *
      Math.cos(toRadians(pointB.lat)) *
      Math.sin(lngDelta / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function inferPreferredResourceType(requestType, description) {
  const content = `${requestType} ${description}`.toLowerCase();
  const hospitalTerms = [
    "medical",
    "injury",
    "injured",
    "bleeding",
    "ambulance",
    "doctor",
    "hospital",
    "medicine",
    "health",
    "burn",
    "fracture",
  ];
  const shelterTerms = [
    "shelter",
    "hide",
    "safe place",
    "food",
    "water",
    "evacuate",
    "evacuation",
    "stay",
    "homeless",
    "flood",
    "storm",
    "family",
    "camp",
  ];

  if (hospitalTerms.some((term) => content.includes(term))) {
    return "hospital";
  }

  if (shelterTerms.some((term) => content.includes(term))) {
    return "shelter";
  }

  return "either";
}

function normalizeResource(resource, type) {
  const [lng, lat] = resource.location.coordinates;
  return {
    id: resource._id,
    type,
    name: resource.name,
    lat,
    lng,
    data: resource,
  };
}

function chooseNearestResource(requestPoint, shelters, hospitals, preference) {
  const shelterOptions = shelters.map((item) => normalizeResource(item, "shelter"));
  const hospitalOptions = hospitals.map((item) => normalizeResource(item, "hospital"));

  let candidates = [];

  if (preference === "hospital") {
    candidates = hospitalOptions.length ? hospitalOptions : shelterOptions;
  } else if (preference === "shelter") {
    candidates = shelterOptions.length ? shelterOptions : hospitalOptions;
  } else {
    candidates = [...shelterOptions, ...hospitalOptions];
  }

  if (!candidates.length) {
    return null;
  }

  return candidates
    .map((candidate) => ({
      ...candidate,
      distanceKm: getDistanceKm(requestPoint, {
        lat: candidate.lat,
        lng: candidate.lng,
      }),
    }))
    .sort((left, right) => left.distanceKm - right.distanceKm)[0];
}

function showResourceGuidance(requestPoint, match) {
  clearGuidance();

  const requestLatLng = [requestPoint.lat, requestPoint.lng];
  const resourceLatLng = [match.lat, match.lng];
  const label = match.type === "hospital" ? "Nearest hospital" : "Nearest shelter";
  const resourceDetails =
    match.type === "hospital"
      ? `Beds available: ${match.data.bedsAvailable}<br/>Emergency support: ${
          match.data.emergencySupportAvailable ? "Available" : "Unavailable"
        }<br/>Contact: ${match.data.contactNumber}`
      : `Capacity: ${match.data.capacity}<br/>Occupancy: ${match.data.currentOccupancy}<br/>Food: ${
          match.data.resourcesAvailable.food ? "Yes" : "No"
        }<br/>Water: ${match.data.resourcesAvailable.water ? "Yes" : "No"}<br/>Medicine: ${
          match.data.resourcesAvailable.medicine ? "Yes" : "No"
        }`;

  L.polyline([requestLatLng, resourceLatLng], {
    color: "#4ea7a0",
    weight: 4,
    opacity: 0.85,
    dashArray: "10 8",
  }).addTo(layers.guidance);

  L.circleMarker(requestLatLng, {
    radius: 10,
    color: "#f6b15f",
    weight: 3,
    fillColor: "#f6b15f",
    fillOpacity: 0.35,
  })
    .bindPopup("Emergency request location")
    .addTo(layers.guidance);

  L.marker(resourceLatLng, { icon: buildRecommendationIcon() })
    .bindPopup(`<strong>${label}</strong><br/>${match.name}<br/>Distance: ${match.distanceKm.toFixed(2)} km<br/>${resourceDetails}`)
    .addTo(layers.guidance)
    .openPopup();

  map.fitBounds([requestLatLng, resourceLatLng], {
    padding: [40, 40],
  });
}

async function getBrowserLocation() {
  if (!navigator.geolocation) {
    setStatus("Geolocation is not supported in this browser.");
    return;
  }

  setStatus("Detecting your GPS location...");

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      currentPosition = { lat: latitude, lng: longitude };
      updateUserMarker(latitude, longitude);
      map.setView([latitude, longitude], 13);
      requestLatInput.value = latitude;
      requestLngInput.value = longitude;
      setStatus(`GPS located at ${latitude.toFixed(5)}, ${longitude.toFixed(5)}. Loading resources...`);
      await refreshAllMarkers();
    },
    (error) => {
      setStatus(`Unable to retrieve GPS location: ${error.message}`);
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

function renderShelters(items) {
  layers.shelters.clearLayers();

  items.forEach((shelter) => {
    const [lng, lat] = shelter.location.coordinates;
    addMarker(
      layers.shelters,
      [lng, lat],
      "shelter",
      `<strong>${shelter.name}</strong><br/>Capacity: ${shelter.capacity}<br/>Occupancy: ${shelter.currentOccupancy}<br/>Food: ${shelter.resourcesAvailable.food ? "Yes" : "No"}<br/>Water: ${shelter.resourcesAvailable.water ? "Yes" : "No"}<br/>Medicine: ${shelter.resourcesAvailable.medicine ? "Yes" : "No"}`
    );
  });
}

function renderHospitals(items) {
  layers.hospitals.clearLayers();

  items.forEach((hospital) => {
    const [lng, lat] = hospital.location.coordinates;
    addMarker(
      layers.hospitals,
      [lng, lat],
      "hospital",
      `<strong>${hospital.name}</strong><br/>Beds available: ${hospital.bedsAvailable}<br/>Emergency support: ${hospital.emergencySupportAvailable ? "Available" : "Unavailable"}<br/>Contact: ${hospital.contactNumber}`
    );
  });
}

function renderRequests(items) {
  layers.requests.clearLayers();

  items.forEach((request) => {
    const [lng, lat] = request.location.coordinates;
    addMarker(
      layers.requests,
      [lng, lat],
      "request",
      `<strong>${request.requestType}</strong><br/>Urgency: ${request.urgencyLevel}<br/>Status: ${request.status}<br/>${request.description}`
    );
  });
}

function renderVolunteers(items) {
  layers.volunteers.clearLayers();

  items.forEach((volunteer) => {
    const [lng, lat] = volunteer.assignedLocation.coordinates;
    addMarker(
      layers.volunteers,
      [lng, lat],
      "volunteer",
      `<strong>${volunteer.name}</strong><br/>Phone: ${volunteer.phone}<br/>Status: ${volunteer.availabilityStatus}<br/>Skills: ${volunteer.skills.join(", ") || "None listed"}`
    );
  });
}

async function refreshAllMarkers() {
  try {
    const [shelters, hospitals, requests, volunteers] = await Promise.all([
      apiClient.getShelters(),
      apiClient.getHospitals(),
      apiClient.getRequests(),
      apiClient.getVolunteers(),
    ]);

    renderShelters(shelters);
    renderHospitals(hospitals);
    renderRequests(requests);
    renderVolunteers(volunteers);

    setStatus("Map refreshed with latest shelters, hospitals, volunteers, and emergency requests.");
    return { shelters, hospitals, requests, volunteers };
  } catch (error) {
    setStatus(error.message);
    return null;
  }
}

async function findNearbyShelters() {
  if (!currentPosition) {
    setStatus("Detect your GPS location before searching for nearby shelters.");
    return;
  }

  try {
    const shelters = await apiClient.getNearestShelters(currentPosition.lat, currentPosition.lng);
    renderShelters(shelters);
    setStatus(`Found ${shelters.length} nearby shelter(s) within 5 km.`);
  } catch (error) {
    setStatus(error.message);
  }
}

async function findNearbyHospitals() {
  if (!currentPosition) {
    setStatus("Detect your GPS location before searching for nearby hospitals.");
    return;
  }

  try {
    const hospitals = await apiClient.getNearbyHospitals(currentPosition.lat, currentPosition.lng);
    renderHospitals(hospitals);
    setStatus(`Found ${hospitals.length} nearby hospital(s).`);
  } catch (error) {
    setStatus(error.message);
  }
}

async function generateAiTriage() {
  try {
    setStatus("Generating Gemini response...");
    setAiResponse("Gemini is analyzing the request...");

    const response = await apiClient.generateAiTriage({
      requestType: document.getElementById("request-type").value,
      description: document.getElementById("request-description").value,
      urgencyLevel: document.getElementById("urgency-level").value,
      latitude: Number(requestLatInput.value),
      longitude: Number(requestLngInput.value),
    });

    document.getElementById("urgency-level").value = response.recommendedUrgency || "medium";
    setAiResponse(
      `Summary: ${response.summary}\n\nRecommended urgency: ${response.recommendedUrgency}\n\nRecommended actions:\n- ${response.recommendedActions.join("\n- ")}\n\nResponder note: ${response.responderNote}`
    );
    setStatus("Gemini response generated successfully.");
  } catch (error) {
    setAiResponse(`Gemini error: ${error.message}`);
    setStatus(error.message);
  }
}

async function recommendNearestHelp(requestPoint, requestType, description) {
  const data = await refreshAllMarkers();

  if (!data) {
    return;
  }

  const preference = inferPreferredResourceType(requestType, description);
  const match = chooseNearestResource(requestPoint, data.shelters, data.hospitals, preference);

  if (!match) {
    clearGuidance();
    setRecommendation("No shelters or hospitals are available in the database yet, so the app cannot point to a nearby helper.");
    return;
  }

  showResourceGuidance(requestPoint, match);

  const readableType = match.type === "hospital" ? "hospital" : "shelter";
  setRecommendation(
    `Nearest recommended ${readableType}: ${match.name}\nDistance from request: ${match.distanceKm.toFixed(2)} km\nReason: ${
      preference === "either"
        ? "it is the closest available help point."
        : `the request looks best matched to a ${preference}.`
    }`
  );
  setStatus(`Emergency request saved. Highlighted the nearest ${readableType} on the map.`);
}

document.getElementById("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const name = document.getElementById("name").value.trim();

  if (!/@vitapstudent\.ac\.in$/i.test(email)) {
    setAuthMessage("Use a VIT-AP student email ending with @vitapstudent.ac.in.");
    setStatus("Only VIT-AP student emails are allowed.");
    return;
  }

  try {
    const result = await apiClient.login({
      name,
      email,
    });

    apiClient.setToken(result.token);
    setAuthMessage(`Logged in as ${result.user.email} (${result.user.role}).`);
    setStatus(`Logged in as ${result.user.email}. Protected actions are ready.`);
  } catch (error) {
    setAuthMessage(`Login failed: ${error.message}`);
    setStatus(error.message);
  }
});

document.getElementById("request-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const requestType = document.getElementById("request-type").value;
  const description = document.getElementById("request-description").value;
  const urgencyLevel = document.getElementById("urgency-level").value;
  const latitude = Number(requestLatInput.value);
  const longitude = Number(requestLngInput.value);

  try {
    await apiClient.createEmergencyRequest({
      requestType,
      description,
      urgencyLevel,
      latitude,
      longitude,
    });

    event.target.reset();
    setAiResponse("Gemini response will appear here.");

    if (currentPosition) {
      requestLatInput.value = currentPosition.lat;
      requestLngInput.value = currentPosition.lng;
    }

    await recommendNearestHelp({ lat: latitude, lng: longitude }, requestType, description);
  } catch (error) {
    setStatus(error.message);
  }
});

document.getElementById("locate-btn").addEventListener("click", getBrowserLocation);
document.getElementById("shelters-btn").addEventListener("click", findNearbyShelters);
document.getElementById("hospitals-btn").addEventListener("click", findNearbyHospitals);
document.getElementById("refresh-btn").addEventListener("click", refreshAllMarkers);
document.getElementById("ai-triage-btn").addEventListener("click", generateAiTriage);

map.on("click", (event) => {
  const { lat, lng } = event.latlng;
  requestLatInput.value = lat.toFixed(6);
  requestLngInput.value = lng.toFixed(6);
  setStatus(`Pinned emergency request coordinates at ${lat.toFixed(5)}, ${lng.toFixed(5)}.`);
});

setRecommendation("Submit an emergency request to see the nearest helpful location.");
setAuthMessage("Not logged in yet.");
refreshAllMarkers();
