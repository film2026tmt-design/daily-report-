import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared department account identity
const SHARED_USERNAME = 'WAREHOUSE';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours (one full warehouse shift)
const MAX_LOGIN_ATTEMPTS = 8;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MIN_SETUP_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

// Signing secret sourced from server env with an in-memory random fallback
const SESSION_SECRET = process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length > 0
  ? process.env.SESSION_SECRET.trim()
  : crypto.randomBytes(32).toString('hex');

interface PasswordRecord {
  salt: string;
  hash: string;
}

interface SessionPayload {
  sub: string;
  jti: string;
  iat: number;
  exp: number;
}

interface FailedAttemptEntry {
  count: number;
  firstAttemptAt: number;
  lockedUntil: number;
}

// One-time in-memory admin setup hash used only when process.env.WAREHOUSE_PASSWORD is not set
let claimedPasswordRecord: PasswordRecord | null = null;
let cachedEnvSourceValue: string | null = null;
let cachedEnvPasswordRecord: PasswordRecord | null = null;

// Server-side revocation list and rate-limit buckets
const revokedTokens = new Map<string, number>();
const failedAttempts = new Map<string, FailedAttemptEntry>();

function hashPassword(password: string, saltHex?: string): Promise<PasswordRecord> {
  return new Promise((resolve, reject) => {
    const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({ salt, hash: derivedKey.toString('hex') });
    });
  });
}

async function verifyPassword(password: string, record: PasswordRecord): Promise<boolean> {
  const candidate = await hashPassword(password, record.salt);
  const expectedBuf = Buffer.from(record.hash, 'hex');
  const candidateBuf = Buffer.from(candidate.hash, 'hex');
  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}

function getEnvPassword(): string {
  const raw = process.env.WAREHOUSE_PASSWORD;
  if (typeof raw !== 'string') return '';
  // Strip accidental trailing CR/LF from secret paste without altering password characters
  const cleaned = raw.replace(/[\r\n]+$/, '');
  return cleaned.length > 0 ? cleaned : '';
}

function isEnvPasswordConfigured(): boolean {
  return getEnvPassword().length > 0;
}

async function getActivePasswordRecord(): Promise<{ source: 'env' | 'setup' | 'none'; record: PasswordRecord | null }> {
  const envPass = getEnvPassword();
  if (envPass) {
    if (cachedEnvSourceValue !== envPass || !cachedEnvPasswordRecord) {
      cachedEnvPasswordRecord = await hashPassword(envPass);
      cachedEnvSourceValue = envPass;
    }
    return { source: 'env', record: cachedEnvPasswordRecord };
  }
  if (claimedPasswordRecord) {
    return { source: 'setup', record: claimedPasswordRecord };
  }
  return { source: 'none', record: null };
}

function toBase64Url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function signPayload(encodedPayload: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(encodedPayload).digest('base64url');
}

function createSessionToken(username: string): { token: string; expiresAt: number } {
  const now = Date.now();
  const payload: SessionPayload = {
    sub: username,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = signPayload(encodedPayload);
  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt: payload.exp,
  };
}

function pruneExpiredState(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) {
      revokedTokens.delete(jti);
    }
  }
  for (const [ip, entry] of failedAttempts.entries()) {
    const expiredWindow = now - entry.firstAttemptAt > LOCKOUT_WINDOW_MS;
    if (expiredWindow && entry.lockedUntil <= now) {
      failedAttempts.delete(ip);
    }
  }
}

function verifySessionToken(token: string): SessionPayload | null {
  pruneExpiredState();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, receivedSig] = parts;
  if (!encodedPayload || !receivedSig) return null;

  const expectedSig = signPayload(encodedPayload);
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const receivedBuf = Buffer.from(receivedSig, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, receivedBuf)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as Partial<SessionPayload>;
    if (
      typeof decoded.sub !== 'string' ||
      typeof decoded.jti !== 'string' ||
      typeof decoded.iat !== 'number' ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }
    if (decoded.sub !== SHARED_USERNAME) return null;
    if (decoded.exp <= Date.now()) return null;
    if (revokedTokens.has(decoded.jti)) return null;

    return decoded as SessionPayload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return null;
  const match = /^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(header.trim());
  return match ? match[1] : null;
}

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  pruneExpiredState();
  const entry = failedAttempts.get(ip);
  if (!entry) return { allowed: true, retryAfterSec: 0 };
  const now = Date.now();
  if (entry.lockedUntil > now) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const existing = failedAttempts.get(ip);
  if (!existing || now - existing.firstAttemptAt > LOCKOUT_WINDOW_MS) {
    failedAttempts.set(ip, { count: 1, firstAttemptAt: now, lockedUntil: 0 });
    return;
  }
  const nextCount = existing.count + 1;
  failedAttempts.set(ip, {
    count: nextCount,
    firstAttemptAt: existing.firstAttemptAt,
    lockedUntil: nextCount >= MAX_LOGIN_ATTEMPTS ? now + LOCKOUT_WINDOW_MS : 0,
  });
}

function clearFailedLogins(ip: string): void {
  failedAttempts.delete(ip);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Baseline security headers (without X-Frame-Options to remain iframe-compatible)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Ensure JSON parse errors return clean Thai responses
  app.use((err: Error & { status?: number }, _req: Request, res: Response, next: NextFunction) => {
    if (err && err.status === 400) {
      res.status(400).json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' });
      return;
    }
    next(err);
  });

  // Lightweight health check for deployment readiness
  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, service: 'warehouse-auth' });
  });

  // Check whether the shared password has been configured on the backend
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const source = isEnvPasswordConfigured() ? 'env' : claimedPasswordRecord ? 'setup' : 'none';
    res.json({
      configured: source !== 'none',
      source,
      username: SHARED_USERNAME,
    });
  });

  // First-run admin setup route (locked automatically once claimed or when WAREHOUSE_PASSWORD env is set)
  app.post('/api/auth/setup', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    if (isEnvPasswordConfigured() || claimedPasswordRecord) {
      res.status(403).json({ error: 'รหัสผ่านกลางถูกตั้งค่าไว้แล้ว ไม่สามารถตั้งค่าซ้ำได้' });
      return;
    }

    const body = (req.body ?? {}) as { password?: unknown; confirmPassword?: unknown };
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

    if (password.length < MIN_SETUP_PASSWORD_LENGTH) {
      res.status(400).json({ error: `รหัสผ่านต้องมีอย่างน้อย ${MIN_SETUP_PASSWORD_LENGTH} ตัวอักษร` });
      return;
    }
    if (password.length > MAX_PASSWORD_LENGTH) {
      res.status(400).json({ error: 'รหัสผ่านยาวเกินกำหนด' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน' });
      return;
    }

    try {
      const record = await hashPassword(password);
      // Synchronous double-check after awaiting scrypt to prevent race claims
      if (isEnvPasswordConfigured() || claimedPasswordRecord) {
        res.status(403).json({ error: 'รหัสผ่านกลางถูกตั้งค่าไว้แล้ว' });
        return;
      }
      claimedPasswordRecord = record;
      const { token, expiresAt } = createSessionToken(SHARED_USERNAME);
      res.status(201).json({
        token,
        expiresAt,
        user: {
          username: SHARED_USERNAME,
          role: 'warehouse_staff',
        },
      });
    } catch {
      res.status(500).json({ error: 'เกิดข้อผิดพลาดในการบันทึกการตั้งค่ารหัสผ่าน' });
    }
  });

  // Shared warehouse account login route
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.allowed) {
      const mins = Math.ceil(rateCheck.retryAfterSec / 60);
      res.status(429).json({
        error: `ลองเข้าสู่ระบบผิดเกินจำนวนที่กำหนด กรุณารอประมาณ ${mins} นาทีแล้วลองใหม่อีกครั้ง`,
      });
      return;
    }

    const body = (req.body ?? {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim().toUpperCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password || password.length > MAX_PASSWORD_LENGTH) {
      res.status(400).json({ error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน' });
      return;
    }

    const { source, record } = await getActivePasswordRecord();
    if (source === 'none' || !record) {
      res.status(503).json({ error: 'ผู้ดูแลระบบยังไม่ได้ตั้งค่ารหัสผ่านกลาง กรุณากำหนดรหัสผ่านก่อนเข้าสู่ระบบ' });
      return;
    }

    try {
      const usernameMatches = username === SHARED_USERNAME;
      const passwordMatches = await verifyPassword(password, record);

      if (!usernameMatches || !passwordMatches) {
        recordFailedLogin(ip);
        res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง' });
        return;
      }

      clearFailedLogins(ip);
      const { token, expiresAt } = createSessionToken(SHARED_USERNAME);
      res.json({
        token,
        expiresAt,
        user: {
          username: SHARED_USERNAME,
          role: 'warehouse_staff',
        },
      });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถตรวจสอบข้อมูลเข้าสู่ระบบได้ในขณะนี้' });
    }
  });

  // Verify current session token on the server
  app.get('/api/auth/me', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'ไม่ได้เข้าสู่ระบบ' });
      return;
    }
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
      return;
    }
    res.json({
      expiresAt: payload.exp,
      user: {
        username: payload.sub,
        role: 'warehouse_staff',
      },
    });
  });

  // Revoke session token on logout
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const token = extractBearerToken(req);
    if (token) {
      const payload = verifySessionToken(token);
      if (payload) {
        revokedTokens.set(payload.jti, payload.exp);
      }
    }
    res.json({ ok: true });
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'ไม่พบ API ที่ร้องขอ' });
  });

  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distPath, 'index.html');

  const mountStaticDist = () => {
    app.use(express.static(distPath));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(distIndexPath);
    });
  };

  if (IS_PROD) {
    mountStaticDist();
  } else {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (err) {
      if (fs.existsSync(distIndexPath)) {
        console.warn('Vite dev middleware unavailable, serving built dist/ assets instead.');
        mountStaticDist();
      } else {
        throw err;
      }
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    const mode = isEnvPasswordConfigured() ? 'env' : 'first-run-setup';
    console.log(`Warehouse dashboard server running on http://0.0.0.0:${PORT} (auth mode: ${mode})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
