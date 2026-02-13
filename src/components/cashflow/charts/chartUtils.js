import { format } from 'date-fns';

export const formatCurrency = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
  const num = Number(value);
  const sign = num < 0 ? "-" : "";
  return `${sign}$${Math.abs(num).toLocaleString()}`;
};

export const colorUtils = {
  clamp01: (x) => Math.max(0, Math.min(1, x)),
  hexToRgb: (hex) => {
    const h = String(hex).replace("#", "").trim();
    const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    const n = parseInt(full, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  },
  rgbToHex: ({ r, g, b }) => {
    const to2hex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    return `#${to2hex(r)}${to2hex(g)}${to2hex(b)}`;
  },
  lerp: (a, b, t) => a + (b - a) * t,
  lerpColor: (from, to, t) => {
    const tt = colorUtils.clamp01(t);
    const a = colorUtils.hexToRgb(from);
    const b = colorUtils.hexToRgb(to);
    return colorUtils.rgbToHex({
      r: colorUtils.lerp(a.r, b.r, tt),
      g: colorUtils.lerp(a.g, b.g, tt),
      b: colorUtils.lerp(a.b, b.b, tt),
    });
  },
  getProfitColor: (intensity) => {
    const t = colorUtils.clamp01(intensity);
    const greenLight = "#86efac";
    const greenMedium = "#10b981";
    const greenDark = "#047857";
    if (t < 0.5) return colorUtils.lerpColor(greenLight, greenMedium, t * 2);
    return colorUtils.lerpColor(greenMedium, greenDark, (t - 0.5) * 2);
  },
  getLossColor: (intensity) => {
    const t = colorUtils.clamp01(intensity);
    const redLight = "#fca5a5";
    const redMedium = "#f87171";
    const redDark = "#b91c1c";
    if (t < 0.5) return colorUtils.lerpColor(redLight, redMedium, t * 2);
    return colorUtils.lerpColor(redMedium, redDark, (t - 0.5) * 2);
  }
};

export const processChartData = (forecastData) => {
  const baseForecast = forecastData?.forecasts?.base || {};
  const points = baseForecast.forecast || forecastData?.forecast || [];
  if (!Array.isArray(points) || !points.length) return [];

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const isWeekly = forecastData?.period === 'weekly';
  const isMonthly = forecastData?.period === 'monthly';
  const isHalfYearly = forecastData?.period === 'half-yearly';
  const isYearly = forecastData?.period === 'yearly';

  let runningBalance = 0;
  let lastMonthKey = null;
  let tickCounter = 0;

  const base = points
    .filter(p => {
      if (!p.date) return true;
      const pDate = new Date(p.date);
      // Include any date today or in the future, OR any date within the current month/year
      return pDate >= today || (pDate.getFullYear() === today.getFullYear() && pDate.getMonth() === today.getMonth());
    })
    .map((p) => {
      const dateObj = p.date ? new Date(p.date) : new Date();
      let label = isWeekly ? format(dateObj, 'EEEE, MMM d') : (isMonthly || isHalfYearly) ? format(dateObj, 'MMM d, yyyy') : format(dateObj, 'MMMM yyyy');
      let monthLabel = (isWeekly || isMonthly || isHalfYearly) ? format(dateObj, 'MMM d') : format(dateObj, 'MMM yyyy');

      return {
        xKey: format(dateObj, 'yyyy-MM-dd'),
        date: dateObj,
        label,
        monthLabel,
        monthKey: format(dateObj, 'yyyy-MM'),
        inflow: Number(p.income ?? p.inflow ?? 0),
        outflow: Number(p.expenses ?? p.outflow ?? 0),
        net: Number(p.netCashFlow ?? p.net ?? 0),
        rawBalance: Number(p.endingBalance ?? p.runningBalance ?? p.balance ?? p.startingBalance ?? 0)
      };
    });

  const hasBalanceSeries = base.some(d => Number.isFinite(d.rawBalance) && d.rawBalance !== 0);

  const withBalance = base.map((d) => {
    const balance = hasBalanceSeries ? d.rawBalance : (runningBalance += d.net);
    return { ...d, balance };
  });

  const balances = withBalance.map(d => d.balance);
  const minBalance = Math.min(...balances);
  const maxBalance = Math.max(...balances);
  const span = maxBalance - minBalance || 1;

  const raw = withBalance.map((d) => ({
    ...d,
    balancePos: d.balance >= 0 ? d.balance : null,
    balanceNeg: d.balance < 0 ? d.balance : null,
    balanceLinePos: d.balance >= 0 ? d.balance : null,
    balanceLineNeg: d.balance < 0 ? d.balance : null,
    showMonthTick: false,
  }));

  // Simplified crossing points logic and ticks for the extracted version
  raw.forEach((d) => {
    if (forecastData?.period === 'yearly' || forecastData?.period === 'half-yearly') d.showMonthTick = true;
    else if (isMonthly && (tickCounter % 5 === 0 || d.monthKey !== lastMonthKey)) d.showMonthTick = true;
    else if (isWeekly) d.showMonthTick = true;
    if (d.monthKey) lastMonthKey = d.monthKey;
    tickCounter++;
  });

  return raw;
};
