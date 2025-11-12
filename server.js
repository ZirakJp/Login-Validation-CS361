import express from "express";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import axios from "axios";

dotenv.config();
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 5002;
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
const PROFILE_BASE = process.env.PROFILE_SERVICE_BASE;
const ACCESS_TTL = Number(process.env.ACCESS_TOKEN_TTL_SECONDS) || 900;

const failed = new Map();

// helper to fetch user record from profile service
async function getUser(username) {
  const res = await axios.get(`${PROFILE_BASE}/users/${encodeURIComponent(username)}`);
  return res.data;
}

function createToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TTL });
}

// POST /login
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: "missing_credentials" });

  try {
    const user = await getUser(username);
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: "invalid_credentials" });

    const token = createToken({ sub: user.id, roles: user.roles });
    const { exp } = jwt.decode(token);
    res.status(200).json({ accessToken: token, expiresAt: new Date(exp * 1000).toISOString() });
  } catch (err) {
    res.status(401).json({ error: "invalid_credentials" });
  }
});

// GET /auth/verify
app.get("/auth/verify", (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "missing_token" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ sub: decoded.sub, roles: decoded.roles, exp: decoded.exp });
  } catch {
    res.status(401).json({ error: "invalid_or_expired_token" });
  }
});

app.listen(PORT, () => console.log(`✅ Login Verification running on port ${PORT}`));
