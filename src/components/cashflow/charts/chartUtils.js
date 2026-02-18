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
  const isDaily = forecastData?.period === 'daily';
  const isWeekly = forecastData?.period === 'weekly';
  const isMonthly = forecastData?.period === 'monthly';
  const isHalfYearly = forecastData?.period === 'half-yearly';
  const isYearly = forecastData?.period === 'yearly';

  let runningBalance = 0;
  let lastMonthKey = null;
  let tickCounter = 0;

  const base = points
    .filter(p => {
      if (!p.date) return false;
      // Get local date components for robust comparison
      const datePart = p.date.split('T')[0];
      const [y, m, d] = datePart.split('-').map(Number);
      const pDate = new Date(y, m - 1, d);
      
      const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      
      // Include only dates strictly after today (starting from tomorrow)
      return pDate > todayLocal;
    })
    .map((p) => {
      const datePart = p.date ? p.date.split('T')[0] : format(new Date(), 'yyyy-MM-dd');
      const [y, m, d] = datePart.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      
      let label = isDaily ? format(dateObj, 'MMM d, yyyy') : isWeekly ? format(dateObj, 'EEEE, MMM d') : (isMonthly || isHalfYearly) ? format(dateObj, 'MMM d, yyyy') : format(dateObj, 'MMMM yyyy');
      let monthLabel = isDaily ? ((d === 1 || tickCounter === 0) ? format(dateObj, 'MMM d') : format(dateObj, 'd')) : (isWeekly || isMonthly || isHalfYearly) ? format(dateObj, 'MMM d') : format(dateObj, 'MMM yyyy');

      const inflow = Number(p.predictedIncome ?? p.income ?? p.inflow ?? 0);
      const outflow = Number(p.predictedExpenses ?? p.expenses ?? p.outflow ?? 0);
      
      // Use explicit net if provided and non-zero, otherwise calculate from inflow/outflow
      let net = 0;
      if (p.netCashFlow !== undefined && p.netCashFlow !== null) net = Number(p.netCashFlow);
      else if (p.net !== undefined && p.net !== null) net = Number(p.net);
      
      if (net === 0 && (inflow !== 0 || outflow !== 0)) {
        net = inflow - outflow;
      }

      return {
        xKey: datePart,
        date: dateObj,
        label,
        monthLabel,
        monthKey: `${y}-${String(m).padStart(2, '0')}`,
        inflow,
        outflow,
        net,
        startingBalance: p.startingBalance !== undefined ? Number(p.startingBalance) : null,
        endingBalance: p.endingBalance !== undefined ? Number(p.endingBalance) : null,
        rawBalance: p.endingBalance !== undefined && p.endingBalance !== null ? Number(p.endingBalance) : 
                   (p.runningBalance !== undefined && p.runningBalance !== null ? Number(p.runningBalance) : 
                   (p.balance !== undefined && p.balance !== null ? Number(p.balance) : 
                   (p.startingBalance !== undefined && p.startingBalance !== null ? Number(p.startingBalance) : null)))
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
    else if (isWeekly || isDaily) d.showMonthTick = true;
    if (d.monthKey) lastMonthKey = d.monthKey;
    tickCounter++;
  });

  return raw;
};
