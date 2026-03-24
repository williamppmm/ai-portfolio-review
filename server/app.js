import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import analyzeRouter from './routes/analyze.js';
import pricesRouter  from './routes/prices.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT      = join(__dirname, '..');
const PORT      = process.env.PORT || 3000;

const app = express();

app.use(express.json({ limit: '2mb' }));

// Serve static frontend files from project root
app.use(express.static(ROOT));

// API routes
app.use('/api/analyze', analyzeRouter);
app.use('/api/prices',  pricesRouter);

// Catch-all: serve index.html for any unknown route
app.get('*', (req, res) => {
  res.sendFile(join(ROOT, 'index.html'));
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Error interno' });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  ▣ Portfolio Review corriendo en http://localhost:${PORT}\n`);
});
