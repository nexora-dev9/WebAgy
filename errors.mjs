export class WebAgyError extends Error {
  constructor(code, message, status = 'failed') {
    super(message);
    Object.assign(this, { code, status });
  }
}

export function denied(code, message) {
  return new WebAgyError(code, message, 'denied');
}
