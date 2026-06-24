export function requireApiKey(req, res, next) {
  const configuredKey = process.env.API_KEY;

  if (!configuredKey) {
    next();
    return;
  }

  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';

  if (token !== configuredKey) {
    res.status(401).json({ error: 'Invalid or missing API key.' });
    return;
  }

  next();
}
