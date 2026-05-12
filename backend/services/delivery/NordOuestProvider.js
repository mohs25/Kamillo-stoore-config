import BaseProvider from './BaseProvider.js';
import api from '../../utils/apiClient.js';

export default class NordOuestProvider extends BaseProvider {
  constructor(config) {
    super(config);
    this.baseUrl = this.apiConfig?.api_url || 'https://api.nordetouest.com/api/v1';
    this.apiKey = this.apiConfig?.api_key || '';
  }

  _headers() {
    return { Authorization: `Bearer ${this.apiKey}` };
  }

  async createShipment(order) {
    const payload = {
      client_nom: order.customer_name,
      client_telephone: order.customer_phone,
      wilaya: order.wilaya,
      commune: order.municipality,
      adresse: order.delivery_address || '',
      poids: order.total_weight ? Math.ceil(order.total_weight / 1000) : 1,
      nombre_colis: (order.items || []).reduce((s, i) => s + i.quantity, 1),
      type_livraison: order.delivery_type === 'office' ? 'bureau' : 'domicile',
      prix: Math.round(order.shipping_cost || 0)
    };

    const res = await api.post(`${this.baseUrl}/shipments`, payload, { headers: this._headers() });
    const d = res.data?.data || res.data || {};
    return {
      tracking_number: d.tracking || d.reference || d.id,
      barcode: d.barcode,
      label_url: d.label_url,
      status: d.status || 'pending'
    };
  }

  async getShipmentStatus(trackingNumber) {
    const res = await api.get(`${this.baseUrl}/shipments/${trackingNumber}`, { headers: this._headers() });
    const d = res.data?.data || res.data || {};
    return { status: d.status || 'unknown' };
  }

  async getLabel(trackingNumber, format = 'pdf') {
    const res = await api.get(`${this.baseUrl}/shipments/${trackingNumber}/label`, {
      headers: this._headers(),
      responseType: 'arraybuffer'
    });
    return { data: res.data, format };
  }
}
