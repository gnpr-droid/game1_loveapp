// Blends two names into a couple name, e.g. Grace + Carlos → "Gralos".

function firstWord(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

/** Front half of the first name + back half of the second. */
export function shipName(name1: string, name2: string): string {
  const a = firstWord(name1);
  const b = firstWord(name2);
  if (!a || !b) return capitalize(a || b);
  return capitalize(a.slice(0, Math.ceil(a.length / 2)) + b.slice(Math.floor(b.length / 2)));
}
