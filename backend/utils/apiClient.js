export async function request(url, options = {}) {
  const { method = 'GET', headers = {}, body, responseType, timeout = 15000 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const fetchOptions = {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      signal: controller.signal
    };
    if (body && method !== 'GET') {
      fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
    }
    const res = await fetch(url, fetchOptions);
    clearTimeout(timer);

    let data;
    if (responseType === 'arraybuffer') {
      data = await res.arrayBuffer();
    } else {
      const text = await res.text();
      try { data = JSON.parse(text); } catch { data = text; }
    }
    return { status: res.status, data, headers: res.headers };
  } catch (error) {
    clearTimeout(timer);
    throw error;
  }
}

export const api = {
  get: (url, opts) => request(url, { ...opts, method: 'GET' }),
  post: (url, body, opts) => request(url, { ...opts, method: 'POST', body }),
  put: (url, body, opts) => request(url, { ...opts, method: 'PUT', body }),
  delete: (url, opts) => request(url, { ...opts, method: 'DELETE' })
};

export default api;
