// Small client for the Veris Compare API. Needs Node 20 or later and no packages.
const BASE = 'https://compare.verisinfra.com/v1/compare';

class VerisError extends Error {
  constructor(status, code, detail) {
    super(detail?.message ?? code);
    this.name = 'VerisError';
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

class VerisCompare {
  constructor({ licenseKey }) {
    if (!licenseKey) throw new Error('Set VERIS_LICENSE_KEY first');
    this.licenseKey = licenseKey;
  }

  async #request(path, init = {}) {
    const res = await fetch(BASE + path, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${this.licenseKey}` },
      signal: AbortSignal.timeout(30_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Errors look like { "detail": { "error": "FACE_NOT_DETECTED" } }
      throw new VerisError(res.status, data.detail?.error ?? `HTTP_${res.status}`, data.detail);
    }
    return data;
  }

  /** captured and reference are Buffers holding a JPEG or PNG, up to 5 MB each. */
  compare({ captured, reference, useCase = 'kyc_onboarding' }) {
    const form = new FormData();
    form.append('captured', new Blob([captured]), 'captured.jpg');
    form.append('reference', new Blob([reference]), 'reference.jpg');
    form.append('use_case', useCase);
    return this.#request('/files', { method: 'POST', body: form });
  }

  quota() {
    return this.#request('/quota');
  }
}

module.exports = { VerisCompare, VerisError };
