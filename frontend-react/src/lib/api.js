const API_ROOT = import.meta.env.VITE_API_BASE_URL || '';

const lifetimes = new Map([
  ['/stores', 300000], ['/vendors', 60000],
  ['/salesHistory', 30000], ['/vendorItems/reference', 30000]
]);
let session;
let reads = new Map();

export async function api(path, options = {}) {
  const token = localStorage.getItem('token');
  if (session !== token) {
    reads = new Map();
    session = token;
  }
  const ttl = lifetimes.get(path.split('?')[0]);
  if (!ttl || !token || options.headers || (options.method ?? 'GET') !== 'GET') {
    return request(path, options);
  }
  const { signal } = options;
  signal?.throwIfAborted();
  // Share pending reads across components. A cancelled subscriber must
  // not cancel another subscriber's request or apply a stale response.
  const cache = reads;
  let entry = cache.get(path);
  if (!entry || entry.until <= Date.now()) {
    entry = { until: Infinity };
    entry.promise = request(path, { signal: AbortSignal.timeout(20000) })
      .then(result => {
        entry.until = Date.now() + ttl;
        return result;
      }).catch(error => {
        if (cache.get(path) === entry) cache.delete(path);
        throw error;
      });
    if (cache.size >= 128) cache.delete(cache.keys().next().value);
    cache.set(path, entry);
  }
  try {
    return await entry.promise;
  } finally {
    signal?.throwIfAborted();
  }
}

async function request(path, { method = 'GET', body, headers = {}, signal } = {}) {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_ROOT}${path}`, {
    method,
    signal,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const text = await response.text();
  let payload;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = text;
  }
  if (!response.ok) {
    const error = new Error(payload?.message || payload?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}
