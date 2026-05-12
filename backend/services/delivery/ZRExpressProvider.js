import BaseProvider from './BaseProvider.js';
import api from '../../utils/apiClient.js';

export default class ZRExpressProvider extends BaseProvider {
  constructor(config) {
    super(config);
    this.baseUrl = this.apiConfig?.api_url || 'https://api.zrexpress.dz/api/v1';
    this.apiKey = this.apiConfig?.api_key || '';
  }

  _headers() {
    return { 'X-API-Key': this.apiKey };
  }

  async createShipment(order) {
    const payload = {
      recipient_name: order.customer_name,
      recipient_phone: order.customer_phone,
      wilaya: order.wilaya,
      municipality: order.municipality,
      address: order.delivery_address || '',
      weight_kg: order.total_weight ? Math.ceil(order.total_weight / 1000) : 1,
      items_count: (order.items || []).reduce((s, i) => s + i.quantity, 1),
      delivery_type: order.delivery_type === 'office' ? 'office' : 'home',
      amount: Math.round(order.shipping_cost || 0)
    };

    const res = await api.post(`${this.baseUrl}/orders`, payload, { headers: this._headers() });
    const d = res.data?.data || res.data || {};
    return {
      tracking_number: d.tracking_number || d.reference,
      barcode: d.barcode,
      label_url: d.label_url || d.sticker_url,
      status: d.status || 'pending'
    };
  }

  async getShipmentStatus(trackingNumber) {
    const res = await api.get(`${this.baseUrl}/orders/${trackingNumber}/status`, { headers: this._headers() });
    const d = res.data?.data || res.data || {};
    return { status: d.status || 'unknown' };
  }

  async getLabel(trackingNumber, format = 'pdf') {
    const res = await api.get(`${this.baseUrl}/orders/${trackingNumber}/label`, {
      headers: this._headers(),
      responseType: 'arraybuffer'
    });
    return { data: res.data, format };
  }
}
