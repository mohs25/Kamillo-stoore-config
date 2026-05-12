import { initDatabase } from './schema.js';
import env from '../config/env.js';

initDatabase();
console.log(`Database initialized at ${env.DB_FILE}`);
