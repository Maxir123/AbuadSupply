/**
 * Integer-kobo monetary arithmetic & Mongoose schema field helpers.
 * Spec §14/§15: ALL money values across DB schemas, ledgers, commissions,
 * and payment gateways MUST be stored as integer minor units (kobo, 1 NGN = 100 kobo).
 */

const KOBO_PER_NAIRA = 100;

function isValidKobo(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isValidSignedKobo(value) {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

/**
 * Convert a Naira number/string into exact integer kobo.
 * Throws if NaN, Infinity, or negative when allowNegative is false.
 */
function nairaToKobo(naira, { allowNegative = false } = {}) {
  const num = Number(naira);
  if (!Number.isFinite(num)) {
    throw new TypeError(`Invalid monetary amount: ${naira}`);
  }
  const kobo = Math.round(num * KOBO_PER_NAIRA);
  if (!allowNegative && kobo < 0) {
    throw new RangeError(`Monetary amount cannot be negative: ${naira}`);
  }
  return kobo;
}

function koboToNaira(kobo) {
  const num = Number(kobo || 0);
  if (!Number.isFinite(num)) return 0;
  return num / KOBO_PER_NAIRA;
}

function assertIntegerKobo(value, fieldName = 'amountKobo', { allowNegative = false } = {}) {
  const ok = allowNegative ? isValidSignedKobo(value) : isValidKobo(value);
  if (!ok) {
    throw new TypeError(`${fieldName} must be a${allowNegative ? 'n' : ' non-negative'} integer in kobo (got ${value})`);
  }
  return value;
}

/**
 * Percentage calculation rounded to nearest integer kobo (no float dust).
 */
function calcPercentKobo(baseKobo, percent) {
  assertIntegerKobo(baseKobo, 'baseKobo');
  const pct = Number(percent);
  if (!Number.isFinite(pct) || pct < 0) {
    throw new TypeError(`Invalid percentage: ${percent}`);
  }
  return Math.round((baseKobo * pct) / 100);
}

/**
 * Basis points calculation (1% = 100 bps, 100% = 10000 bps) floored to integer kobo.
 */
function calcBasisPointsKobo(baseKobo, bps) {
  assertIntegerKobo(baseKobo, 'baseKobo');
  const basis = Number(bps);
  if (!Number.isFinite(basis) || basis < 0) {
    throw new TypeError(`Invalid basis points: ${bps}`);
  }
  return Math.floor((baseKobo * basis) / 10000);
}

function formatNairaFromKobo(kobo) {
  const naira = koboToNaira(kobo);
  return `₦${naira.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Mongoose schema definition builder for integer kobo fields.
 */
function koboField({ required = false, defaultValue = undefined, allowNegative = false, index = false } = {}) {
  const def = {
    type: Number,
    validate: {
      validator(v) {
        if (v === null || v === undefined) return !required;
        return allowNegative ? isValidSignedKobo(v) : isValidKobo(v);
      },
      message: (props) => `${props.path} must be an integer amount in kobo (got ${props.value})`,
    },
  };
  if (!allowNegative) def.min = 0;
  if (required) def.required = true;
  if (defaultValue !== undefined) def.default = defaultValue;
  if (index) def.index = true;
  return def;
}

module.exports = {
  KOBO_PER_NAIRA,
  isValidKobo,
  isValidSignedKobo,
  nairaToKobo,
  koboToNaira,
  assertIntegerKobo,
  calcPercentKobo,
  calcBasisPointsKobo,
  formatNairaFromKobo,
  koboField,
};
