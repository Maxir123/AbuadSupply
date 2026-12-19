const {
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
} = require('../core/money');

const {
  sanitizeRichText,
  escapeRegex,
  escapeHtml,
  isSafePublicUrl,
  objectIdSchema,
} = require('../core/validate');

const {
  preventNoSQLInjection,
  containsDangerousKey,
} = require('../utils/security');

describe('core/money integer kobo primitives', () => {
  test('converts Naira strings/floats cleanly without IEEE-754 drift', () => {
    expect(KOBO_PER_NAIRA).toBe(100);
    expect(nairaToKobo(19.99)).toBe(1999);
    expect(nairaToKobo('1250.5')).toBe(125050);
    expect(nairaToKobo(0)).toBe(0);
    expect(koboToNaira(1999)).toBe(19.99);
    expect(koboToNaira(null)).toBe(0);
  });

  test('rejects invalid, NaN, or negative amounts when allowNegative is false', () => {
    expect(() => nairaToKobo('abc')).toThrow(TypeError);
    expect(() => nairaToKobo(Infinity)).toThrow(TypeError);
    expect(() => nairaToKobo(-1)).toThrow(RangeError);
    expect(nairaToKobo(-25.5, { allowNegative: true })).toBe(-2550);
  });

  test('assertIntegerKobo and validators enforce integer minor units', () => {
    expect(isValidKobo(0)).toBe(true);
    expect(isValidKobo(500000)).toBe(true);
    expect(isValidKobo(19.99)).toBe(false);
    expect(isValidKobo(-1)).toBe(false);
    expect(isValidKobo('5000')).toBe(false);

    expect(isValidSignedKobo(-5000)).toBe(true);
    expect(assertIntegerKobo(2500, 'price')).toBe(2500);
    expect(() => assertIntegerKobo(25.5, 'price')).toThrow(TypeError);
    expect(() => assertIntegerKobo(-100, 'price')).toThrow(TypeError);
    expect(assertIntegerKobo(-100, 'clawback', { allowNegative: true })).toBe(-100);
  });

  test('percentage and basis points arithmetic returns exact integers', () => {
    expect(calcPercentKobo(12345, 5)).toBe(617);
    expect(calcBasisPointsKobo(100000, 250)).toBe(2500);
    expect(() => calcPercentKobo(100.5, 5)).toThrow(TypeError);
    expect(() => calcBasisPointsKobo(1000, -1)).toThrow(TypeError);
    expect(formatNairaFromKobo(150000)).toBe('₦1,500.00');
  });

  test('koboField validator rejects floats and accepts integers', () => {
    const field = koboField({ required: true });
    expect(field.required).toBe(true);
    expect(field.min).toBe(0);
    expect(field.validate.validator(10000)).toBe(true);
    expect(field.validate.validator(100.25)).toBe(false);
    expect(field.validate.validator(-50)).toBe(false);
    expect(field.validate.validator(null)).toBe(false);

    const optSigned = koboField({ required: false, allowNegative: true });
    expect(optSigned.validate.validator(undefined)).toBe(true);
    expect(optSigned.validate.validator(-1200)).toBe(true);
  });
});

describe('core/validate XSS, SSRF, and escaping guards', () => {
  test('sanitizeRichText strips XSS vectors while preserving safe markup', () => {
    const dirty =
      '<p>Hello <strong>World</strong></p><script>alert(1)</script>' +
      '<img src="x" onerror="fetch(\'//evil\')" /><iframe src="https://evil.com"></iframe>' +
      '<a href="javascript:alert(2)">click</a>';
    const clean = sanitizeRichText(dirty);
    expect(clean).toContain('<p>Hello <strong>World</strong></p>');
    expect(clean).not.toMatch(/<script/i);
    expect(clean).not.toMatch(/onerror/i);
    expect(clean).not.toMatch(/<iframe/i);
    expect(clean).not.toMatch(/javascript:/i);
  });

  test('isSafePublicUrl blocks SSRF metadata/private IPs and accepts public HTTPS', () => {
    expect(isSafePublicUrl('https://res.cloudinary.com/demo/image/upload/v1/item.jpg')).toBe(true);
    expect(isSafePublicUrl('http://127.0.0.1:8000/secret')).toBe(false);
    expect(isSafePublicUrl('http://169.254.169.254/latest/meta-data')).toBe(false);
    expect(isSafePublicUrl('http://10.0.0.5/internal')).toBe(false);
    expect(isSafePublicUrl('http://192.168.1.10/router')).toBe(false);
    expect(isSafePublicUrl('http://172.16.0.1/admin')).toBe(false);
    expect(isSafePublicUrl('http://localhost:3000')).toBe(false);
    expect(isSafePublicUrl('ftp://example.com/file.png')).toBe(false);
  });

  test('escapeHtml, escapeRegex, and objectIdSchema work strictly', () => {
    expect(escapeHtml('<script>"test" & \'x\'</script>')).toBe(
      '&lt;script&gt;&quot;test&quot; &amp; &#39;x&#39;&lt;/script&gt;'
    );
    expect(escapeRegex('a+b(c)?')).toBe('a\\+b\\(c\\)\\?');
    expect(objectIdSchema.safeParse('507f1f77bcf86cd799439011').success).toBe(true);
    expect(objectIdSchema.safeParse('not-an-id').success).toBe(false);
  });
});

describe('utils/security NoSQL injection middleware', () => {
  test('containsDangerousKey detects MongoDB operators and prototype keys', () => {
    expect(containsDangerousKey({ email: { $ne: '' } })).toBe(true);
    expect(containsDangerousKey(JSON.parse('{"nested":{"__proto__":{}}}'))).toBe(true);
    expect(containsDangerousKey({ constructor: { prototype: {} } })).toBe(true);
    expect(containsDangerousKey({ name: 'Laptop', price: 50000 })).toBe(false);
  });

  test('preventNoSQLInjection blocks dangerous query/body and skips Paystack webhook', () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();

    preventNoSQLInjection(
      { baseUrl: '/api/products', path: '', query: { price: { $gt: 0 } }, body: {}, params: {} },
      res,
      next
    );
    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();

    const nextSafe = jest.fn();
    preventNoSQLInjection(
      { baseUrl: '/api/paystack', path: '/webhook', query: {}, body: { $bad: true }, params: {} },
      res,
      nextSafe
    );
    expect(nextSafe).toHaveBeenCalledTimes(1);
  });
});
