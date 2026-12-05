import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';

const { Schema, model } = mongoose;

function define(name, fields) {
  const schema = new Schema({ _id: { type: String, default: () => randomUUID() }, ...fields }, {
    timestamps: true, minimize: false,
    toJSON: { transform: (_doc, ret) => { ret.id = ret._id; delete ret._id; delete ret.__v; return ret; } },
  });
  return model(name, schema);
}

const str = { type: String, default: '' };
const slug = { type: String, required: true, unique: true };

export const Product = define('Product', {
  name: String, slug, categoryId: { type: String, index: true }, summary: str, description: str,
  price: { type: Number, default: null }, availability: String, stock: { type: Number, default: 0 },
  images: [String], specs: [{ _id: false, label: String, value: String }],
  published: Boolean, featured: Boolean, views: { type: Number, default: 0 }, seoTitle: str, seoDescription: str,
});
export const Category = define('Category', { name: String, slug, description: str, image: str });
export const Project = define('Project', { title: String, category: String, description: str, location: str, completedOn: str, images: [String], videos: [String], featured: Boolean });
export const Service = define('Service', { title: String, slug, summary: str, description: str, points: [String], image: str });
export const Message = define('Message', { name: String, phone: String, email: str, subject: String, body: String, type: { type: String }, status: String });
export const Setting = define('Setting', { data: Schema.Types.Mixed });
export const Admin = define('Admin', { email: { type: String, unique: true }, passwordHash: String, name: str, tokenVersion: { type: Number, default: 0 } });
export const DailyView = define('DailyView', { count: { type: Number, default: 0 } }); // _id = YYYY-MM-DD
