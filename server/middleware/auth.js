import jwt from "jsonwebtoken";
import User from "../models/User.js";

const JWT_SECRET = () => process.env.JWT_SECRET || "kosh-dev-secret-change-in-production";

export function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, JWT_SECRET(), { expiresIn: "7d" });
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) return res.status(401).json({ error: "Authentication required" });

    const payload = jwt.verify(token, JWT_SECRET());
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ error: "User session no longer exists" });

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session token" });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (token) {
      const payload = jwt.verify(token, JWT_SECRET());
      const user = await User.findById(payload.sub);
      if (user) req.user = user;
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}
