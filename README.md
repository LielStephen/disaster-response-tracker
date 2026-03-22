# Disaster Response Resource Tracker

A full-stack disaster management application built with Node.js, Express.js, MongoDB, Mongoose, JWT authentication, and a Leaflet/OpenStreetMap frontend. It supports GPS-based location tracking, geospatial resource discovery, and map-based emergency request creation.

## Project Structure

```text
disaster-response-tracker/
├── package.json
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/authMiddleware.js
│   ├── models/
│   ├── routes/
│   ├── .env
│   ├── package.json
│   └── server.js
└── frontend/
    ├── index.html
    ├── map.js
    ├── styles.css
    └── api.js
```

## Setup Steps

1. Open a terminal inside `disaster-response-tracker`.
2. Run `npm install`.
3. Update `backend/.env` with your MongoDB connection string.
4. Start the backend with `npm run dev`.
5. Open `frontend/index.html` in a browser.

## How To Run Backend

```bash
cd disaster-response-tracker
npm install
npm run dev
```

The root `package.json` forwards the command to `backend/package.json`, and the API starts on `http://localhost:5000`.

## How To Run Frontend

Open `disaster-response-tracker/frontend/index.html` in any modern browser. The frontend talks to the backend at `http://localhost:5000/api`.

## JWT Demo Login

Use the default admin credentials from `.env`:

- Email: `admin@disastertracker.com`
- Password: `admin123`

Call `POST /api/auth/login` to receive a JWT token and send it as:

```http
Authorization: Bearer YOUR_TOKEN
```

## Sample API Requests

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@disastertracker.com",
  "password": "admin123"
}
```

### Add Shelter

```http
POST /api/shelters/add
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "name": "Central Relief Camp",
  "capacity": 300,
  "currentOccupancy": 180,
  "resourcesAvailable": {
    "food": true,
    "water": true,
    "medicine": true
  },
  "latitude": 28.6139,
  "longitude": 77.2090
}
```

### Find Nearest Shelters

```http
GET /api/shelters/nearest?lat=28.6139&lng=77.2090
```

### Add Hospital

```http
POST /api/hospitals/add
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "name": "Metro Emergency Hospital",
  "bedsAvailable": 42,
  "emergencySupportAvailable": true,
  "contactNumber": "+91-9876543210",
  "latitude": 28.6180,
  "longitude": 77.2150
}
```

### Register Volunteer

```http
POST /api/volunteers/register
Content-Type: application/json

{
  "name": "Asha Kumar",
  "phone": "+91-9988776655",
  "skills": ["first aid", "evacuation"],
  "availabilityStatus": "available",
  "latitude": 28.6150,
  "longitude": 77.2105
}
```

### Create Emergency Request

```http
POST /api/requests/create
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "requestType": "Medical Assistance",
  "description": "Multiple injured residents need immediate transport.",
  "urgencyLevel": "critical",
  "latitude": 28.6200,
  "longitude": 77.2200
}
```

## Example GPS Usage Instructions

1. Open the frontend in the browser.
2. Click `Use My GPS Location`.
3. Allow the browser Geolocation API permission request.
4. Click `Find Nearby Shelters` or `Find Nearby Hospitals`.
5. Click on the map to auto-fill latitude and longitude for a new emergency request.
6. Submit the request after logging in to store it in MongoDB.

## Notes

- Every schema includes a GeoJSON `Point` field, with `2dsphere` geospatial indexing.
- Nearby shelter lookup uses `$near`, `$geometry`, and `$maxDistance` for a 5 km radius query.
- Protected routes require a JWT token obtained from the login endpoint.
