import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

const adminAuth = getAuth();

interface AuthedRequest extends Request {
  user?: DecodedIdToken;
}

const CHENNAI_LOCALITIES = [
  { name: 'T. Nagar', lat: 13.0418, lng: 80.2341, pincode: '600017' },
  { name: 'Adyar', lat: 13.0012, lng: 80.2565, pincode: '600020' },
  { name: 'Anna Nagar', lat: 13.085, lng: 80.2101, pincode: '600040' },
  { name: 'Velachery', lat: 12.9815, lng: 80.218, pincode: '600042' },
  { name: 'Mylapore', lat: 13.0368, lng: 80.2676, pincode: '600004' },
  { name: 'Nungambakkam', lat: 13.0569, lng: 80.2425, pincode: '600034' },
  { name: 'Kodambakkam', lat: 13.0521, lng: 80.2255, pincode: '600024' },
  { name: 'Thiruvanmiyur', lat: 12.983, lng: 80.2594, pincode: '600041' },
  { name: 'Guindy', lat: 13.0067, lng: 80.2206, pincode: '600032' },
  { name: 'Porur', lat: 13.0382, lng: 80.1565, pincode: '600116' },
  { name: 'Tambaram', lat: 12.9249, lng: 80.1, pincode: '600045' },
  { name: 'Chromepet', lat: 12.9516, lng: 80.1462, pincode: '600044' },
  { name: 'Perambur', lat: 13.1187, lng: 80.2332, pincode: '600011' },
  { name: 'Royapettah', lat: 13.054, lng: 80.2641, pincode: '600014' },
  { name: 'Sholinganallur', lat: 12.901, lng: 80.2279, pincode: '600119' },
  { name: 'Besant Nagar', lat: 13.0002, lng: 80.2668, pincode: '600090' },
  { name: 'Vadapalani', lat: 13.05, lng: 80.2121, pincode: '600026' },
  { name: 'Alwarpet', lat: 13.0335, lng: 80.2544, pincode: '600018' },
];

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

function detectImageType(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', true);
  app.use(express.json({ limit: '4mb' }));

  app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'nearby-price', city: 'Chennai' });
  });

  app.get('/api/chennai-areas', (_req: Request, res: Response) => {
    res.json({ areas: CHENNAI_LOCALITIES });
  });

  app.get('/api/geocode', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQuery || rawQuery.length < 2 || rawQuery.length > 120) {
      res.status(400).json({ error: 'Please provide a search query between 2 and 120 characters.' });
      return;
    }

    const qLower = rawQuery.toLowerCase();
    const localMatches = CHENNAI_LOCALITIES.filter(
      (loc) =>
        loc.name.toLowerCase().includes(qLower) ||
        loc.pincode.includes(qLower)
    ).map((loc) => ({
      displayName: `${loc.name}, Chennai, Tamil Nadu ${loc.pincode}`,
      area: loc.name,
      lat: loc.lat,
      lng: loc.lng,
    }));

    try {
      const searchUrl = new URL('https://nominatim.openstreetmap.org/search');
      searchUrl.searchParams.set('format', 'json');
      searchUrl.searchParams.set('limit', '5');
      searchUrl.searchParams.set('countrycodes', 'in');
      searchUrl.searchParams.set('q', `${rawQuery}, Chennai, Tamil Nadu, India`);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const upstream = await fetch(searchUrl.toString(), {
        headers: {
          'User-Agent': 'NearbyPrice-Chennai/1.0',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (upstream.ok) {
        const data = (await upstream.json()) as Array<{
          display_name: string;
          lat: string;
          lon: string;
        }>;
        const results = data.map((item) => ({
          displayName: item.display_name,
          area: item.display_name.split(',')[0]?.trim() || rawQuery,
          lat: Number(item.lat),
          lng: Number(item.lon),
        }));
        if (results.length > 0) {
          res.json({ results });
          return;
        }
      }
    } catch {
      // Fallback gracefully to local Chennai directory below
    }

    res.json({ results: localMatches });
  });

  app.post('/api/upload', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { dataBase64, mimeType } = req.body as {
        dataBase64?: string;
        mimeType?: string;
      };

      if (typeof dataBase64 !== 'string' || !dataBase64) {
        res.status(400).json({ error: 'Image payload is required.' });
        return;
      }

      const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
      if (mimeType && !allowedMimes.has(mimeType)) {
        res.status(400).json({ error: 'Only JPG, PNG, and WEBP images are supported.' });
        return;
      }

      const cleaned = dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      const buffer = Buffer.from(cleaned, 'base64');

      if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
        res.status(400).json({ error: 'Image size must be under 2 MB.' });
        return;
      }

      const detected = detectImageType(buffer);
      if (!detected) {
        res.status(400).json({ error: 'Invalid image file format.' });
        return;
      }

      const fileName = `${crypto.randomUUID()}${detected.ext}`;
      const targetPath = path.resolve(uploadsDir, fileName);
      if (!targetPath.startsWith(uploadsDir + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      await fs.promises.writeFile(targetPath, buffer);
      res.json({ url: `/uploads/${fileName}` });
    } catch {
      res.status(500).json({ error: 'Failed to process image upload.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Nearby Price server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
