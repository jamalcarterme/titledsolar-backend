/** Creates or resets the admin named by ADMIN_EMAIL / ADMIN_PASSWORD. */
import mongoose from 'mongoose';
import { saveAdmin } from './auth.js';
import { config } from './config.js';

await mongoose.connect(config.mongoUri);
await saveAdmin(config.adminEmail, config.adminPassword);
console.log(`Admin saved: ${config.adminEmail}`);
await mongoose.disconnect();
