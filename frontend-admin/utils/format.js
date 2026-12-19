export const KOBO_PER_NAIRA = 100;

export const koboToNaira = (kobo) => {
  const num = Number(kobo || 0);
  if (!Number.isFinite(num)) return 0;
  return num / KOBO_PER_NAIRA;
};

export const nairaToKobo = (naira) => {
  const num = Number(naira || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * KOBO_PER_NAIRA);
};

/**
 * Formats integer kobo into Naira currency display string (1 NGN = 100 kobo).
 */
export const formatNaira = (amountKobo, options = {}) => {
  const kobo = Math.round(Number(amountKobo || 0));
  const naira = koboToNaira(kobo);
  const hasRemainder = Math.abs(kobo % 100) !== 0;
  const minimumFractionDigits =
    options.minimumFractionDigits !== undefined ? options.minimumFractionDigits : hasRemainder ? 2 : 0;
  const maximumFractionDigits =
    options.maximumFractionDigits !== undefined ? options.maximumFractionDigits : 2;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(naira);
};
