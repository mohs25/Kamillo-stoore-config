import BaseProvider from './BaseProvider.js';
import api from '../../utils/apiClient.js';

export default class YalidineProvider extends BaseProvider {
  constructor(config) {
    super(config);
    this.baseUrl = this.apiConfig?.api_url || 'https://api.yalidine.app/v1';
    this.apiKey = this.apiConfig?.api_key || '';
  }

  _headers() {
    return { 'X-API-Key': this.apiKey };
  }

  async createShipment(order) {
    const payload = {
      to_name: order.customer_name,
      to_phone: order.customer_phone,
      to_wilaya: order.wilaya,
      to_commune: order.municipality,
      to_address: order.delivery_address || '',
      weight: order.total_weight ? Math.ceil(order.total_weight / 1000) : 1,
      product_type_id: 2,
      product_list: (order.items || []).map((item) => ({
        product_name: item.product_name,
        quantity: item.quantity,
        price: item.unit_price
      })),
      price: Math.round(order.shipping_cost || 0),
      delivery_type: order.delivery_type === 'office' ? 2 : 1
    };

    const res = await api.post(`${this.baseUrl}/shipments`, payload, { headers: this._headers() });
    const d = res.data?.data || res.data || {};
    return {
      tracking_number: d.tracking || d.id,
      barcode: d.barcode,
      label_url: d.label_url || d.label_pdf,
      status: d.status || 'pending'
    };
  }

  async getShipmentStatus(trackingNumber) {
    const res = await api.get(`${this.baseUrl}/shipments/${trackingNumber}`, { headers: this._headers() });
    const d = res.data?.data || res.data || {};
    return { status: d.status || 'unknown' };
  }

  async getLabel(trackingNumber, format = 'pdf') {
    const endpoint = format === 'thermal' ? 'label/thermal' : 'label';
    const res = await api.get(`${this.baseUrl}/shipments/${trackingNumber}/${endpoint}`, {
      headers: this._headers(),
      responseType: 'arraybuffer'
    });
    return { data: res.data, format };
  }

  async cancelShipment(trackingNumber) {
    await api.delete(`${this.baseUrl}/shipments/${trackingNumber}`, { headers: this._headers() });
    return { success: true };
  }
}
