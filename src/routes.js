import { readFileSync } from 'node:fs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAdmin } from './auth.js';
import { config } from './config.js';
import { Category, DailyView, Message, Product, Project, Service, Setting } from './models.js';
import * as schemas from './schemas.js';
import { HttpError, parse, signUpload, uniqueSlug, wrap } from './utils.js';

export const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
export const router = Router();

const found = (doc) => { if (!doc) throw new HttpError(404, 'Not found'); return doc; };
const limit = (max) => rateLimit({ windowMs: 15 * 60_000, limit: max, message: { message: 'Too many requests. Try again later.' } });

/** Public read, admin write. */
function crud(path, Model, schema, { slugFrom, visible = () => ({}), check, beforeRemove } = {}) {
  router.get(`/${path}`, wrap(async (req, res) => res.json(await Model.find(visible(req)).sort({ createdAt: -1 }))));

  router.post(`/${path}`, requireAdmin, wrap(async (req, res) => {
    const data = parse(schema, req.body);
    await check?.(data);
    if (slugFrom) data.slug = await uniqueSlug(Model, data[slugFrom]);
    res.status(201).json(await Model.create(data));
  }));

  // Slugs never change after creation, so shared links keep working.
  router.patch(`/${path}/:id`, requireAdmin, wrap(async (req, res) => {
    const data = parse(schema.partial(), req.body);
    await check?.(data);
    res.json(found(await Model.findByIdAndUpdate(req.params.id, { $set: data }, { new: true })));
  }));

  router.delete(`/${path}/:id`, requireAdmin, wrap(async (req, res) => {
    await beforeRemove?.(req.params.id);
    found(await Model.findByIdAndDelete(req.params.id));
    res.status(204).end();
  }));
}

crud('products', Product, schemas.product, {
  slugFrom: 'name',
  visible: (req) => (req.admin ? {} : { published: true }),
  check: async (d) => { if (d.categoryId && !(await Category.exists({ _id: d.categoryId }))) throw new HttpError(400, 'Unknown category'); },
});
crud('categories', Category, schemas.category, {
  slugFrom: 'name',
  beforeRemove: async (id) => { if (await Product.exists({ categoryId: id })) throw new HttpError(409, 'Move or delete the products in this category first'); },
});
crud('projects', Project, schemas.project);
crud('services', Service, schemas.service, { slugFrom: 'title' });

router.post('/products/:id/view', limit(120), wrap(async (req, res) => {
  const hit = await Product.findOneAndUpdate({ _id: req.params.id, published: true }, { $inc: { views: 1 } }, { timestamps: false });
  if (hit && !req.admin) await DailyView.updateOne({ _id: new Date().toISOString().slice(0, 10) }, { $inc: { count: 1 } }, { upsert: true });
  res.status(204).end();
}));

router.post('/messages', limit(10), wrap(async (req, res) => {
  const doc = await Message.create({ ...parse(schemas.newMessage, req.body), status: 'new' });
  res.status(201).json(doc);
}));
router.get('/messages', requireAdmin, wrap(async (_req, res) => res.json(await Message.find().sort({ createdAt: -1 }).limit(1000))));
router.patch('/messages/:id', requireAdmin, wrap(async (req, res) => {
  res.json(found(await Message.findByIdAndUpdate(req.params.id, { $set: parse(schemas.messagePatch, req.body) }, { new: true })));
}));
router.delete('/messages/:id', requireAdmin, wrap(async (req, res) => {
  found(await Message.findByIdAndDelete(req.params.id));
  res.status(204).end();
}));

for (const name of ['content', 'branding']) {
  router.get(`/${name}`, wrap(async (_req, res) => {
    const doc = await Setting.findById(name);
    res.json({ ...seed[name], ...doc?.data });
  }));
  router.put(`/${name}`, requireAdmin, wrap(async (req, res) => {
    const data = parse(schemas[name], req.body);
    await Setting.findByIdAndUpdate(name, { $set: { data } }, { upsert: true });
    res.json(data);
  }));
}

router.get('/analytics', requireAdmin, wrap(async (_req, res) => {
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86_400_000).toISOString().slice(0, 10));
  const [daily, top, contact, quote] = await Promise.all([
    DailyView.find({ _id: { $in: days } }),
    Product.find({ views: { $gt: 0 } }).sort({ views: -1 }).limit(5),
    Message.countDocuments({ type: 'contact' }),
    Message.countDocuments({ type: 'quote' }),
  ]);
  res.json({
    views: days.map((d) => ({ label: d.slice(5), value: daily.find((x) => x.id === d)?.count ?? 0 })),
    topProducts: top.map((p) => ({ id: p.id, views: p.views })),
    sources: [{ label: 'Contact messages', value: contact }, { label: 'Quote requests', value: quote }],
  });
}));

/** The browser uploads straight to Cloudinary; the API secret never leaves the server. */
router.post('/media/signature', requireAdmin, (req, res, next) => {
  try {
    const { resourceType } = parse(schemas.upload, req.body);
    const c = config.cloudinary;
    const params = {
      allowed_formats: resourceType === 'video' ? 'mp4,mov,webm' : 'jpg,jpeg,png,webp,ico',
      folder: c.folder,
      timestamp: Math.floor(Date.now() / 1000),
    };
    res.json({
      url: `https://api.cloudinary.com/v1_1/${c.name}/${resourceType}/upload`,
      fields: { ...params, api_key: c.key, signature: signUpload(params, c.secret) },
    });
  } catch (e) { next(e); }
});
