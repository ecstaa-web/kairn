/** Supprime espaces, tirets et points. */
export function normalizeSiren(input: string): string {
  return input.replace(/[\s.-]/g, "");
}

function luhnSum(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum;
}

/**
 * Valide un SIREN : exactement 9 chiffres et clé de Luhn.
 * Note : l'exception « somme multiple de 5 » de La Poste ne concerne que ses SIRET ;
 * son SIREN (356000000) respecte la clé de Luhn.
 */
export function isValidSiren(input: string): boolean {
  const siren = normalizeSiren(input);
  if (!/^\d{9}$/.test(siren) || /^0+$/.test(siren)) return false;
  return luhnSum(siren) % 10 === 0;
}
