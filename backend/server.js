import app from './app.js';
import env from './config/env.js';
import { startDeliverySyncJob, stopDeliverySyncJob } from './jobs/deliverySyncJob.js';

const server = app.listen(env.PORT, env.HOST, () => {
  console.log(`Local ERP API running at http://${env.HOST}:${env.PORT}`);
  startDeliverySyncJob();
});

process.on('SIGTERM', () => {
  stopDeliverySyncJob();
  server.close(() => process.exit(0));
});
