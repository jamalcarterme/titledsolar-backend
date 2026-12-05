import mongoose from 'mongoose';
import { app } from './app.js';
import { saveAdmin } from './auth.js';
import { config } from './config.js';
import { Admin } from './models.js';

try {
  await mongoose.connect(config.mongoUri);
  if (!(await Admin.exists({}))) {
    await saveAdmin(config.adminEmail, config.adminPassword);
    console.log('First admin account created');
  }
  app.listen(config.port, () => console.log(`API listening on port ${config.port}`));
} catch (error) {
  console.error('Startup failed:', error.message);
  process.exit(1);
}
