export default class BaseProvider {
  constructor(config = {}) {
    this.name = config.name || 'unknown';
    this.providerType = config.provider_type;
    this.apiConfig = this._parseConfig(config.api_config);
    this.enabled = Boolean(this.apiConfig?.api_key);
  }

  _parseConfig(raw) {
    if (!raw) return {};
    if (typeof raw === 'object') return raw;
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }

  async createShipment(order) {
    throw new Error(`createShipment not implemented for ${this.name}`);
  }

  async getShipmentStatus(trackingNumber) {
    throw new Error(`getShipmentStatus not implemented for ${this.name}`);
  }

  async getLabel(trackingNumber, format = 'pdf') {
    throw new Error(`getLabel not implemented for ${this.name}`);
  }

  async cancelShipment(trackingNumber) {
    throw new Error(`cancelShipment not implemented for ${this.name}`);
  }

  _buildOrderPayload(order) {
    return {
      customer_name: order.customer_name,
      phone: order.customer_phone,
      wilaya: order.wilaya,
      municipality: order.municipality,
      address: order.delivery_address,
      weight: order.total_weight,
      pieces_count: order.pieces_count || 1,
      delivery_type: order.delivery_type || 'home',
      price: order.shipping_cost || 0,
      notes: order.notes || ''
    };
  }
}
