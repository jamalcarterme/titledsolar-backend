import { createHash, randomBytes } from 'node:crypto';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function parse(schema, body) {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new HttpError(400, `${issue.path.join('.') || 'body'}: ${issue.message}`);
}

export const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';

export async function uniqueSlug(Model, name) {
  const base = slugify(name);
  return (await Model.exists({ slug: base })) ? `${base}-${randomBytes(3).toString('hex')}` : base;
}

/** Cloudinary signed upload: SHA-1 of the sorted parameters followed by the API secret. */
export function signUpload(params, secret) {
  const payload = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  return createHash('sha1').update(payload + secret).digest('hex');
}
