import 'dotenv/config';

const required = ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_ORIGIN', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');

const e = process.env;
export const config = {
  production: e.NODE_ENV === 'production',
  port: Number(e.PORT) || 4000,
  mongoUri: e.MONGODB_URI,
  jwtSecret: e.JWT_SECRET,
  origins: e.CLIENT_ORIGIN.split(',').map((s) => s.trim().replace(/\/$/, '')),
  adminEmail: (e.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: e.ADMIN_PASSWORD || '',
  trustProxy: Number(e.TRUST_PROXY ?? 1),
  cloudinary: { name: e.CLOUDINARY_CLOUD_NAME, key: e.CLOUDINARY_API_KEY, secret: e.CLOUDINARY_API_SECRET, folder: e.CLOUDINARY_FOLDER || 'titled-solar' },
};
