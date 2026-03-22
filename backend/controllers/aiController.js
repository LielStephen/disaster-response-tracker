const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";

const extractText = (response) => {
  const text = response?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  return text;
};

const parseJsonResponse = (text) => {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  return JSON.parse(cleaned);
};

const generateTriage = async (req, res) => {
  const { requestType, description, urgencyLevel, latitude, longitude } = req.body;

  if (!description || !requestType) {
    return res.status(400).json({ message: "requestType and description are required." });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ message: "Gemini API key is missing on the backend." });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const prompt = [
    "You are an emergency response triage assistant for a disaster management dashboard.",
    "Analyze the incident details and return only valid JSON.",
    "Use this exact schema:",
    '{"summary":"", "recommendedUrgency":"low|medium|high|critical", "recommendedActions":["", "", ""], "responderNote":""}',
    `Request type: ${requestType}`,
    `Description: ${description}`,
    `Current urgency selected by user: ${urgencyLevel || "medium"}`,
    `Latitude: ${latitude ?? "unknown"}`,
    `Longitude: ${longitude ?? "unknown"}`,
    "Keep the summary under 40 words and the responder note under 60 words.",
  ].join("\n");

  try {
    const response = await fetch(`${GEMINI_API_URL}/${model}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        message: data?.error?.message || "Gemini request failed.",
      });
    }

    const parsed = parseJsonResponse(extractText(data));
    return res.json(parsed);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to generate AI triage." });
  }
};

module.exports = { generateTriage };
