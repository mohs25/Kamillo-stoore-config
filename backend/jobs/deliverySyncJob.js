import * as deliveryActionService from '../services/deliveryActionService.js';

let intervalId = null;

export const startDeliverySyncJob = (intervalMs = 10 * 60 * 1000) => {
  if (intervalId) return;
  console.log(`[DeliverySync] Starting sync job every ${intervalMs / 1000 / 60} minutes`);
  intervalId = setInterval(async () => {
    try {
      const results = await deliveryActionService.syncAllPendingStatuses();
      const successCount = results.filter((r) => r.success).length;
      const failCount = results.filter((r) => !r.success).length;
      if (results.length > 0) {
        console.log(`[DeliverySync] Synced ${results.length} orders (${successCount} success, ${failCount} failed)`);
      }
    } catch (error) {
      console.error('[DeliverySync] Sync error:', error.message);
    }
  }, intervalMs);
};

export const stopDeliverySyncJob = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
};
