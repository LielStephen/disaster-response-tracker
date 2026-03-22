const jwt = require("jsonwebtoken");

const vitStudentEmailPattern = /^[a-z0-9._%+-]+@vitapstudent\.ac\.in$/i;

const login = async (req, res) => {
  const { name, email, password } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required." });
  }

  const adminEmail = process.env.ADMIN_EMAIL || "admin@disastertracker.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123";

  if (email === adminEmail) {
    if (!password || password !== adminPassword) {
      return res.status(401).json({ message: "Invalid admin credentials." });
    }

    const token = jwt.sign(
      { email: adminEmail, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      message: "Admin login successful.",
      token,
      user: {
        email: adminEmail,
        role: "admin",
      },
    });
  }

  if (!vitStudentEmailPattern.test(email)) {
    return res.status(401).json({
      message: "Only VIT-AP student email addresses ending with @vitapstudent.ac.in are allowed.",
    });
  }

  const token = jwt.sign(
    {
      email,
      name: name || email.split("@")[0],
      role: "student",
    },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );

  return res.json({
    message: "VIT-AP student login successful.",
    token,
    user: {
      email,
      name: name || email.split("@")[0],
      role: "student",
    },
  });
};

module.exports = { login };
