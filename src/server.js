require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const db = require("./db");
const { authenticate } = require("./middleware/auth");

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN ? process.env.FRONTEND_ORIGIN.split(",").map(x => x.trim()) : true
}));
app.use(express.json({ limit: "20kb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false }));

app.get("/api/health", async (req, res, next) => {
  try { await db.query("SELECT 1"); res.json({ status: "ok", database: "connected" }); }
  catch (err) { next(err); }
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/profile", require("./routes/profile"));
app.use("/api/reports", (req, res, next) => {
  if (req.method === "GET" && req.headers.authorization) return authenticate(req, res, next);
  if (req.method === "GET") return next();
  return authenticate(req, res, next);
}, require("./routes/reports"));
app.use("/api/tips", (req, res, next) => {
  if (req.method === "GET" && !req.headers.authorization) return next();
  return authenticate(req, res, next);
}, require("./routes/tips"));
app.use("/api/admin", require("./routes/admin"));

app.use((req, res) => res.status(404).json({ error: "Endpoint not found." }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: process.env.NODE_ENV === "production" ? "An unexpected server error occurred." : err.message
  });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`GRIDWATCH GH API listening on port ${port}`));
