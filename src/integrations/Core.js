// Real OCR integration using Tesseract.js with lightweight parsing helpers
import Tesseract from 'tesseract.js';

export const InvokeLLM = async ({ prompt, response_json_schema }) => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return "OK";
};

// Normalized upload that matches current callers
// Usage: UploadFile({ file }) → { file_url }
export const UploadFile = async ({ file }) => {
  // For web apps we can use a local object URL as our 'uploaded' location
  await new Promise(resolve => setTimeout(resolve, 200));
  const url = URL.createObjectURL(file);
  return { file_url: url, filename: file.name, size: file.size };
};

// Extract structured data from the image at file_url
// Returns: { output: { vendor_name, amount, date, category, payment_method }, confidence }
export const ExtractDataFromUploadedFile = async ({ file_url, json_schema }) => {
  const { data } = await Tesseract.recognize(file_url, 'eng', { logger: () => {} });
  const text = (data?.text || '').replace(/\r/g, '');

  const parseAmount = (t) => {
    // look for lines with Total/Amount and a number, else any currency-like number
    const moneyRegexes = [
      /(?:total|amount|balance)\s*[:\-]?\s*\$?(-?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i,
      /\$\s*(-?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i
    ];
    for (const r of moneyRegexes) {
      const m = t.match(r);
      if (m) return parseFloat(m[1].replace(/,/g, '')) || 0;
    }
    return 0;
  };

  const parseDate = (t) => {
    const dateRegexes = [
      /(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/, // YYYY-MM-DD
      /(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/ // MM/DD/YYYY
    ];
    for (const r of dateRegexes) {
      const m = t.match(r);
      if (m) {
        let y, mth, d;
        if (m.length === 4 && m[1].length === 4) {
          y = m[1]; mth = m[2]; d = m[3];
        } else {
          mth = m[1]; d = m[2]; y = m[3].length === 2 ? `20${m[3]}` : m[3];
        }
        const iso = `${y}-${String(mth).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        if (!isNaN(Date.parse(iso))) return iso;
      }
    }
    return new Date().toISOString().slice(0,10);
  };

  const parseVendor = (t) => {
    // Use first non-empty line without price-like tokens
    const lines = t.split(/\n+/).map(s => s.trim()).filter(Boolean);
    for (const line of lines) {
      if (!/[\$\d]{2,}/.test(line)) return line.slice(0, 80);
    }
    return 'Unknown Vendor';
  };

  const parsePaymentMethod = (t) => {
    if (/cash/i.test(t)) return 'cash';
    if (/(visa|mastercard|amex|card|debit|credit)/i.test(t)) return 'card';
    if (/(upi|paypal|apple pay|google pay|paytm|phonepe)/i.test(t)) return 'digital';
    return 'cash';
  };

  const output = {
    vendor_name: parseVendor(text),
    amount: parseAmount(text),
    date: parseDate(text),
    category: 'other',
    payment_method: parsePaymentMethod(text)
  };

  const confidence = Math.max(0.5, Math.min(0.99, (data?.confidence || 80) / 100));
  return { output, confidence };
};
