// Standard error codes (conventions §7.4, API-CONTRACTS §1.5)
export const ERR = {
  UNAUTHENTICATED: ['ERR-01', 401],
  VALIDATION_ERROR: ['ERR-02', 400],
  FORBIDDEN: ['ERR-03', 403],
  NOT_FOUND: ['ERR-04', 404],
  DUPLICATE: ['ERR-05', 409],
  INVALID_STATE: ['ERR-06', 409],
  INTERVIEWER_CONFLICT: ['ERR-07', 409],
  EXTENSION_LIMIT_REACHED: ['ERR-08', 409],
  NOT_ELIGIBLE_FOR_CHECK_IN: ['ERR-09', 409],
  RATE_LIMITED: ['ERR-10', 429],
  INTERNAL_ERROR: ['ERR-11', 500],
};

export class ApiError extends Error {
  constructor(name, message, extra = {}) {
    super(message);
    this.errName = name;
    this.extra = extra;
  }
  toJSON() {
    const [code] = ERR[this.errName];
    return { error: { code, name: this.errName, message: this.message, ...this.extra } };
  }
  get status() {
    return ERR[this.errName][1];
  }
}

export const fail = (name, message, extra) => {
  throw new ApiError(name, message, extra);
};

/** Collects field errors (VAL-xx) and throws ERR-02 if any. */
export class Validator {
  constructor(message = 'Validation failed') {
    this.fields = [];
    this.message = message;
  }
  add(field, rule, message) {
    this.fields.push({ field, rule, message });
    return this;
  }
  check(cond, field, rule, message) {
    if (!cond) this.add(field, rule, message);
    return cond;
  }
  throwIfAny() {
    if (this.fields.length) fail('VALIDATION_ERROR', this.message, { fields: this.fields });
  }
}

export const isUuid = (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export const isEmail = (s) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
