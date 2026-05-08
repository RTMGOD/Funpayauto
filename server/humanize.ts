/**
 * Humanization utilities to mimic natural human behavior
 * Prevents detection as bot/automation by FunPay
 */

/**
 * Random delay between min and max milliseconds
 * Simulates human reaction time
 */
export function randomDelay(minMs: number = 500, maxMs: number = 3000): Promise<void> {
  const delay = minMs + Math.random() * (maxMs - minMs);
  return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Gaussian distribution delay (more realistic human behavior)
 * Most delays cluster around average, with occasional longer pauses
 */
export function gaussianDelay(meanMs: number = 2000, stdDevMs: number = 800): Promise<void> {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random(); // Converting [0,1) to (0,1)
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  const delay = Math.max(500, meanMs + z * stdDevMs); // Min 500ms
  return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Random variation for prices (±5-15%)
 * Makes prices look less like bot-generated
 */
export function varyPrice(basePrice: number, variationPercent: number = 10): number {
  const variation = (Math.random() - 0.5) * 2 * variationPercent;
  const newPrice = basePrice * (1 + variation / 100);
  return Math.round(newPrice * 100) / 100; // Round to 2 decimals
}

/**
 * Random variation for descriptions
 * Adds natural typos, formatting variations, emoji placement
 */
export function varyDescription(desc: string): string {
  // 10% chance to add minor formatting variation
  if (Math.random() < 0.1) {
    // Add extra space or line break
    const lines = desc.split("\n");
    if (lines.length > 1 && Math.random() < 0.5) {
      const randomIdx = Math.floor(Math.random() * lines.length);
      lines.splice(randomIdx, 0, "");
    }
    return lines.join("\n");
  }

  // 5% chance to swap emoji positions
  if (Math.random() < 0.05) {
    // Simple emoji detection
    const emojis = desc.split("").filter((char) => /[\ud83c-\ud83e][\udc00-\udfff]|[\ud83d][\ude00-\ude4f]/g.test(char));
    if (emojis.length === 0) return desc;
    if (emojis.length > 1) {
      const idx1 = Math.floor(Math.random() * emojis.length);
      let idx2 = Math.floor(Math.random() * emojis.length);
      while (idx2 === idx1) idx2 = Math.floor(Math.random() * emojis.length);
      [emojis[idx1], emojis[idx2]] = [emojis[idx2], emojis[idx1]];
    }
  }

  return desc;
}

/**
 * Random action timing pattern
 * Simulates user pausing between actions
 */
export function getHumanizedActionTiming(): {
  preActionDelay: number;
  postActionDelay: number;
  typingDelay: number;
} {
  return {
    preActionDelay: 500 + Math.random() * 2000, // Before clicking
    postActionDelay: 1000 + Math.random() * 3000, // After action completes
    typingDelay: 50 + Math.random() * 150, // Per character
  };
}

/**
 * Random user agent variations
 * Prevents fingerprinting
 */
export function getRandomUserAgent(): string {
  const agents = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edge/120.0.0.0",
  ];
  return agents[Math.floor(Math.random() * agents.length)];
}

/**
 * Random request headers to look like real browser
 */
export function getHumanizedHeaders(): Record<string, string> {
  return {
    "User-Agent": getRandomUserAgent(),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    "Accept-Language": "ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7",
    "Accept-Encoding": "gzip, deflate, br",
    "DNT": Math.random() > 0.5 ? "1" : "0",
    "Connection": "keep-alive",
    "Upgrade-Insecure-Requests": "1",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Cache-Control": "max-age=0",
  };
}

/**
 * Batch action with human-like pacing
 * Adds realistic delays between items
 */
export async function processBatchWithHumanPacing<T, R>(
  items: T[],
  processor: (item: T) => Promise<R>,
  options?: {
    minDelayMs?: number;
    maxDelayMs?: number;
    randomFailureRate?: number; // 0-1, chance of simulated "human error"
  }
): Promise<R[]> {
  const results: R[] = [];
  const minDelay = options?.minDelayMs ?? 1000;
  const maxDelay = options?.maxDelayMs ?? 5000;
  const failureRate = options?.randomFailureRate ?? 0;

  for (let i = 0; i < items.length; i++) {
    // Simulate occasional human mistakes (retry logic)
    if (Math.random() < failureRate) {
      await randomDelay(500, 1500); // Pause to "notice" mistake
      // Retry
    }

    const result = await processor(items[i]);
    results.push(result);

    // Add delay between items (except after last)
    if (i < items.length - 1) {
      await randomDelay(minDelay, maxDelay);
    }
  }

  return results;
}

/**
 * Random session behavior
 * Simulates user taking breaks, checking other things
 */
export function shouldTakeLongBreak(): boolean {
  // 10% chance every action to take a longer break (5-15 min)
  return Math.random() < 0.1;
}

export function getLongBreakDuration(): number {
  // 5-15 minutes in milliseconds
  return (5 + Math.random() * 10) * 60 * 1000;
}

/**
 * Randomize publish timing
 * Don't publish all lots at same time
 */
export function getRandomPublishTiming(
  totalLots: number,
  baseDelaySeconds: number
): number[] {
  const timings: number[] = [];
  let currentTime = 0;

  for (let i = 0; i < totalLots; i++) {
    // Add base delay + random variation (±30%)
    const variation = baseDelaySeconds * 0.3;
    const delay = baseDelaySeconds + (Math.random() - 0.5) * 2 * variation;
    currentTime += delay;

    // Occasionally add longer pause (simulating user break)
    if (Math.random() < 0.05) {
      currentTime += (2 + Math.random() * 3) * 60; // 2-5 min break
    }

    timings.push(currentTime);
  }

  return timings;
}

/**
 * Randomize description selection from variants
 * Don't always pick first variant
 */
export function pickRandomVariant<T>(variants: T[]): T {
  if (variants.length === 0) throw new Error("No variants provided");
  // Bias towards first few but not always
  const weights = variants.map((_, i) => Math.pow(0.8, i));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * totalWeight;

  for (let i = 0; i < variants.length; i++) {
    random -= weights[i];
    if (random <= 0) return variants[i];
  }

  return variants[variants.length - 1];
}

/**
 * Randomize category selection
 * Don't always use same category
 */
export function shouldRotateCategory(currentCategoryId: string, allCategoryIds: string[]): string {
  // 20% chance to switch category (simulating user exploring)
  if (Math.random() < 0.2 && allCategoryIds.length > 1) {
    const filtered = allCategoryIds.filter((id) => id !== currentCategoryId);
    return filtered[Math.floor(Math.random() * filtered.length)];
  }
  return currentCategoryId;
}
