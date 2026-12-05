/** Loads the starting catalogue into empty collections. Safe to run again. */
import mongoose from 'mongoose';
import { config } from './config.js';
import { Category, Product, Project, Service } from './models.js';
import { seed } from './routes.js';

await mongoose.connect(config.mongoUri);
for (const [key, Model] of [['categories', Category], ['products', Product], ['projects', Project], ['services', Service]]) {
  if (await Model.exists({})) { console.log(`${key}: already has data, skipped`); continue; }
  await Model.insertMany(seed[key].map(({ id, ...rest }) => ({ _id: id, ...rest })));
  console.log(`${key}: added ${seed[key].length}`);
}
await mongoose.disconnect();
