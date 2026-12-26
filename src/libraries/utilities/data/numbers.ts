export function isPrime(value: number): boolean {
  if (value < 2 || !Number.isInteger(value)) return false;

  for (let divisor = 2; divisor * divisor <= value; divisor++) {
    if (value % divisor === 0) return false;
  }

  return true;
}
