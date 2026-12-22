const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { authenticate } = require("../middleware/auth");

function makeToken(user) {
  return jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
}

function publicUser(row) {
  return {
    id: row.id, name: row.name, email: row.email,
    area: row.area, backup_setup: row.backup_setup, role: row.role
  };
}

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, area = "", backup_setup = "None" } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: "Name, email and password are required." });
    }
    if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });
    const hash = await bcrypt.hash(password, 12);
    const result = await db.query(
      `INSERT INTO users (name, email, password_hash, area, backup_setup)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, area, backup_setup, role`,
      [name.trim(), email.trim().toLowerCase(), hash, area.trim(), backup_setup]
    );
    const user = result.rows[0];
    res.status(201).json({ user: publicUser(user), token: makeToken(user) });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "An account with this email already exists." });
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required." });
    const result = await db.query("SELECT * FROM users WHERE email = $1", [email.trim().toLowerCase()]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }
    res.json({ user: publicUser(user), token: makeToken(user) });
  } catch (err) { next(err); }
});

router.get("/me", authenticate, (req, res) => res.json({ user: req.user }));

module.exports = router;
