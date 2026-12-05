import { z } from 'zod';

const text = (min = 0, max = 200) => z.string().trim().min(min).max(max);
// Site-relative path or https only: blocks javascript:, data: and similar.
const asset = z.string().max(1000).regex(/^(\/(?![/\\])|https:\/\/)/, 'Must be an uploaded file or https URL');
const optionalAsset = asset.or(z.literal(''));
const link = z.string().max(500).regex(/^https?:\/\//i, 'Must start with http').or(z.literal(''));
const email = z.string().trim().email().max(200).or(z.literal(''));
const phone = z.string().trim().regex(/^\+?[\d\s-]{10,16}$/, 'Invalid phone number');
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const product = z.object({
  name: text(2), categoryId: text(1), summary: text(5, 400), description: text(5, 5000),
  price: z.number().positive().nullable(), availability: z.enum(['in_stock', 'out_of_stock', 'on_request']), stock: z.number().int().min(0),
  images: z.array(asset).min(1).max(20), specs: z.array(z.object({ label: text(1), value: text(1) })).max(50),
  published: z.boolean(), featured: z.boolean(), seoTitle: text(0, 70), seoDescription: text(0, 160),
});
export const category = z.object({ name: text(2), description: text(5, 1000), image: asset });
export const project = z.object({
  title: text(2), category: text(2), description: text(5, 3000), location: text(), completedOn: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  images: z.array(asset).min(1).max(40), videos: z.array(asset).max(10), featured: z.boolean(),
});
export const service = z.object({ title: text(2), summary: text(5, 400), description: text(5, 3000), points: z.array(text(1)).max(20), image: asset });

export const newMessage = z.object({
  name: text(2, 100), phone, email, subject: text(2, 200), body: text(10, 1500), type: z.enum(['contact', 'quote']),
});
export const messagePatch = z.object({ status: z.enum(['new', 'read', 'resolved']) });

export const content = z.object({
  heroHeading: text(2), heroDescription: text(2, 600), heroVideo: optionalAsset, heroImage: asset,
  aboutTitle: text(2), aboutBody: text(2, 5000), aboutImage: asset, mission: text(2, 1000), vision: text(2, 1000),
  servicesHeading: text(2), servicesIntro: text(2, 600), ctaHeading: text(2), ctaText: text(2, 600),
  footerText: text(2, 600), facebookName: text(), facebookUrl: link, instagramUrl: link, seoTitle: text(2, 70), seoDescription: text(2, 170),
});
export const branding = z.object({
  companyName: text(2), shortName: text(2), phone, whatsapp: phone, address: text(2, 400), email,
  logo: optionalAsset, favicon: optionalAsset, primary: hex, secondary: hex, accent: hex,
});

export const login = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) });
export const upload = z.object({ resourceType: z.enum(['image', 'video']) });
