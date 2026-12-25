import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ANDROID_ROOT = path.resolve(__dirname, 'android');

function walkFiles(dir: string, baseDir: string = dir): Array<{ path: string; absPath: string; size: number }> {
  if (!fs.existsSync(dir)) return [];
  const results: Array<{ path: string; absPath: string; size: number }> = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(abs, baseDir));
    } else if (entry.isFile()) {
      const stat = fs.statSync(abs);
      results.push({
        path: path.relative(baseDir, abs).replace(/\\/g, '/'),
        absPath: abs,
        size: stat.size,
      });
    }
  }
  return results;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  // List all generated Android Studio project files
  app.get('/api/android-files', (_req, res) => {
    try {
      const files = walkFiles(ANDROID_ROOT).map(({ path: p, size }) => ({ path: p, size }));
      res.json({ files });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to read Android project directory' });
    }
  });

  // Read single Android project file safely (path traversal protected)
  app.get('/api/android-file', (req, res) => {
    const rel = String(req.query.path ?? '');
    if (!rel || rel.includes('..') || path.isAbsolute(rel)) {
      res.status(400).json({ error: 'Invalid file path' });
      return;
    }
    const target = path.resolve(ANDROID_ROOT, rel);
    if (!target.startsWith(ANDROID_ROOT + path.sep) || !fs.existsSync(target)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    try {
      const content = fs.readFileSync(target, 'utf8');
      res.json({ path: rel, content });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to read file' });
    }
  });

  // Stream downloadable Android Studio project ZIP
  app.get('/api/download-android-zip', async (_req, res) => {
    try {
      const zip = new JSZip();
      const files = walkFiles(ANDROID_ROOT);
      for (const file of files) {
        const data = fs.readFileSync(file.absPath);
        zip.file(`ChessVisionAI-Android/${file.path}`, data);
      }
      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="ChessVisionAI-Android.zip"');
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to build ZIP' });
    }
  });

  // Vite dev middleware vs production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.wasm')) {
            res.setHeader('Content-Type', 'application/wasm');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ChessVision AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
