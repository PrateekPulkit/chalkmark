import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { initDatabase } from './db.js';
import { apiRouter } from './routes.js';
import { registerMcpRoutes } from './mcp.js';

initDatabase();

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.use('/api', apiRouter);
registerMcpRoutes(app);

// Serve built React frontend in production
const clientDist = path.join(process.cwd(), 'dist', 'client');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/mcp')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const port = Number(process.env.PORT || 3001);
app.listen(port, () => {
  console.log(`Chalkmark server running on http://localhost:${port}`);
  console.log(`Remote MCP endpoint: http://localhost:${port}/mcp`);
});
