import BaseProvider from './BaseProvider.js';
import api from '../../utils/apiClient.js';

export default class EMSProvider extends BaseProvider {
  constructor(config) {
    super(config);
    this.baseUrl = this.apiConfig?.api_url || 'https://api.ems.dz/v1';
    this.username = this.apiConfig?.username || '';
    this.password = this.apiConfig?.password || '';
    this.token = null;
  }

  _headers() {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  async _authenticate() {
    if (this.token) return;
    const res = await api.post(`${this.baseUrl}/auth/login`, {
      username: this.username,
      password: this.password
    });
    this.token = res.data?.token || res.data?.access_token;
  }

  async createShipment(order) {
    await this._authenticate();
    const payload = {
      destinataire_nom: order.customer_name,
      destinataire_telephone: order.customer_phone,
      wilaya: order.wilaya,
      commune: order.municipality,
      adresse: order.delivery_address || '',
      poids_kg: order.total_weight ? Math.ceil(order.total_weight / 1000) : 1,
      nature_colis: 'marchandise',
      montant: Math.round(order.shipping_cost || 0)
    };

    const res = await api.post(`${this.baseUrl}/expeditions`, payload, { headers: this._headers() });
    const d = res.data?.data || res.data || {};
    return {
      tracking_number: d.numero_suivi || d.reference,
      barcode: d.code_barres,
      label_url: d.etiquette_url,
      status: d.statut || 'pending'
    };
  }

  async getShipmentStatus(trackingNumber) {
    await this._authenticate();
    const res = await api.get(`${this.baseUrl}/suivi/${trackingNumber}`, { headers: this._headers() });
    const d = res.data?.data || res.data || {};
    return { status: d.statut || d.status || 'unknown' };
  }

  async getLabel(trackingNumber, format = 'pdf') {
    await this._authenticate();
    const res = await api.get(`${this.baseUrl}/expeditions/${trackingNumber}/etiquette`, {
      headers: this._headers(),
      responseType: 'arraybuffer'
    });
    return { data: res.data, format };
  }
}
