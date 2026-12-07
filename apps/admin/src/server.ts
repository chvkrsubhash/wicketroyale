import express from 'express';
import path from 'node:path';

const PORT = Number(process.env.ADMIN_PORT || 3001);
const API_BASE = process.env.API_URL || 'http://localhost:4000';

const app = express();
app.use(express.json({ limit: '2mb' }));

// Proxy all /api/* requests to the Wicket Royale API so httpOnly cookies stay same-origin on :3001
app.use('/api', async (req, res) => {
  try {
    const targetUrl = `${API_BASE}${req.originalUrl}`;
    const headers: Record<string, string> = {};
    if (req.headers.cookie) headers['cookie'] = req.headers.cookie;
    if (req.headers['content-type']) headers['content-type'] = String(req.headers['content-type']);

    const init: RequestInit = {
      method: req.method,
      headers,
    };
    if (!['GET', 'HEAD'].includes(req.method.toUpperCase()) && req.body !== undefined) {
      init.body = JSON.stringify(req.body);
      if (!headers['content-type']) headers['content-type'] = 'application/json';
    }

    const upstream = await fetch(targetUrl, init);
    res.status(upstream.status);

    const setCookies =
      typeof (upstream.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie === 'function'
        ? (upstream.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
        : [];
    if (setCookies.length > 0) {
      res.setHeader('set-cookie', setCookies);
    } else {
      const singleCookie = upstream.headers.get('set-cookie');
      if (singleCookie) res.setHeader('set-cookie', singleCookie);
    }

    const text = await upstream.text();
    const ct = upstream.headers.get('content-type') || 'application/json';
    res.setHeader('content-type', ct);
    res.send(text);
  } catch (err) {
    res.status(502).json({
      success: false,
      error: {
        code: 'UPSTREAM_UNAVAILABLE',
        message: err instanceof Error ? err.message : 'Unable to reach Wicket Royale API',
      },
    });
  }
});

app.use(express.static(path.resolve(__dirname, '../public')));

app.get('*', (_req, res) => {
  res.sendFile(path.resolve(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`Wicket Royale Admin Console running at http://localhost:${PORT}`);
});
