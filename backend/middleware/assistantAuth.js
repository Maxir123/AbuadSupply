/**
 * requireAssistantToken — lightweight header-token guard for read-only
 * assistant routes.  No Clerk session needed; the token is shared between
 * the Express backend and the Python voice assistant via their respective
 * .env files (ASSISTANT_API_TOKEN).
 */
const requireAssistantToken = (req, res, next) => {
  const token = req.headers["x-assistant-token"];
  if (!token || token !== process.env.ASSISTANT_API_TOKEN) {
    return res.status(401).json({ error: "Unauthorized — invalid assistant token" });
  }
  next();
};

module.exports = { requireAssistantToken };
