const router = require("express").Router();
const db = require("../db");
const { authenticate } = require("../middleware/auth");

router.patch("/", authenticate, async (req, res, next) => {
  try {
    const { name, area, backup_setup } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: "Name is required." });
    const result = await db.query(
      `UPDATE users SET name=$1, area=$2, backup_setup=$3, updated_at=NOW()
       WHERE id=$4
       RETURNING id, name, email, area, backup_setup, role`,
      [name.trim(), (area || "").trim(), backup_setup || "None", req.user.id]
    );
    res.json({ user: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
