function cleanStr(val: unknown): string {
  if (val === null || val === undefined) {
    return '';
  }
  return String(val).trim();
}

function formatOneDecimalTrimmed(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatEv(raw?: string | number | null): string {
  const s = cleanStr(raw);
  if (!s) {
    return '';
  }

  // Keep already-formatted fraction strings (e.g. "+2/3 ev", "-1 1/3 ev")
  const existingFrac = s.match(/^([+-]?)(\d+\s+)?(\d+\/\d+)\s*(?:ev)?$/i);
  if (existingFrac) {
    const sign = existingFrac[1];
    const whole = existingFrac[2] ? `${existingFrac[2].trim()} ` : '';
    return `${sign}${whole}${existingFrac[3]} ev`;
  }

  const num = Number(s.replace(/\s*ev$/i, '').trim());
  if (!Number.isFinite(num)) {
    return s;
  }

  const abs = Math.abs(num);
  if (abs < 0.05) {
    return '0 ev';
  }

  const sign = num > 0 ? '+' : '-';
  const whole = Math.floor(abs);
  const frac = abs - whole;

  if (frac < 0.05) {
    return `${sign}${whole} ev`;
  }
  if (1 - frac < 0.05) {
    return `${sign}${whole + 1} ev`;
  }

  const wholePrefix = whole > 0 ? `${whole} ` : '';
  if (Math.abs(frac - 1 / 3) <= 0.05) {
    return `${sign}${wholePrefix}1/3 ev`;
  }
  if (Math.abs(frac - 0.5) <= 0.05) {
    return `${sign}${wholePrefix}1/2 ev`;
  }
  if (Math.abs(frac - 2 / 3) <= 0.05) {
    return `${sign}${wholePrefix}2/3 ev`;
  }

  return `${sign}${formatOneDecimalTrimmed(abs)} ev`;
}

export function formatFNumber(raw?: string | number | null): string {
  const s = cleanStr(raw);
  if (!s) {
    return '';
  }

  const num = Number(s.replace(/^[fƒ][\s/]*/i, '').trim());
  if (!Number.isFinite(num) || num <= 0) {
    return s;
  }

  return `ƒ ${formatOneDecimalTrimmed(num)}`;
}

export function formatFocalLength(raw?: string | number | null): string {
  const s = cleanStr(raw);
  if (!s) {
    return '';
  }

  const num = Number(s.replace(/\s*mm$/i, '').trim());
  if (!Number.isFinite(num) || num <= 0) {
    return s;
  }

  return `${Math.round(num)} mm`;
}

export function formatExposureTime(raw?: string | number | null): string {
  const s = cleanStr(raw);
  if (!s) {
    return '';
  }

  const stripped = s.replace(/\s*s$/i, '').trim();
  const fracMatch = stripped.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  let num: number;

  if (fracMatch) {
    const numerator = Number(fracMatch[1]);
    const denominator = Number(fracMatch[2]);
    if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
      return s;
    }
    if (Math.abs(numerator - 1) < 1e-6 && Math.abs(denominator - Math.round(denominator)) < 1e-6 && denominator >= 2) {
      return `1/${Math.round(denominator)}s`;
    }
    num = numerator / denominator;
  } else {
    num = Number(stripped);
  }

  if (!Number.isFinite(num) || num <= 0) {
    return s;
  }

  if (num < 1) {
    const inv = 1 / num;
    const denom = Math.round(inv);
    if (denom >= 2 && (num < 0.35 || Math.abs(inv - denom) / inv < 0.08)) {
      return `1/${denom}s`;
    }
    return `${formatOneDecimalTrimmed(num)}s`;
  }

  return `${formatOneDecimalTrimmed(num)}s`;
}

export function formatIso(raw?: string | number | null): string {
  const s = cleanStr(raw);
  if (!s) {
    return '';
  }

  const num = Number(s.replace(/^iso\s*/i, '').trim());
  if (!Number.isFinite(num) || num <= 0) {
    return s;
  }

  return `ISO ${Math.round(num)}`;
}
