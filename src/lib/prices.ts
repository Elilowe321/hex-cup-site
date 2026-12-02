// Prices, in cents. They come from the server's database (see shop.ts), which
// fills these in when the site opens. To change a price, change it in the
// database, not here.
export const PRICES = {
  cup: 0,
  plugs: 0, // one set, however many holes are empty
  shipping: 0, // flat rate
  charms: {} as Record<string, number>, // each charm by id
};

let sample = true;
/** True while the server says prices are only samples; the site then labels them. */
export function samplePrices(): boolean {
  return sample;
}
export function setSamplePrices(value: boolean): void {
  sample = value;
}

export function money(cents: number): string {
  return '$' + (cents / 100).toFixed(2);
}
