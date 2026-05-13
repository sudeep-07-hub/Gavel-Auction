/**
 * Formats a number as Indian Rupee with ₹ symbol and proper grouping.
 * Example: formatPrice(100000) → "₹1,00,000"
 * Example: formatPrice(8500) → "₹8,500"
 */
export function formatPrice(amount) {
  if (amount === null || amount === undefined || amount === 0) return 'No bids yet';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Formats a timestamp relative to now.
 * Example: "2 minutes ago", "just now", "3 hours ago"
 */
export function timeAgo(dateString) {
  const diff = Date.now() - new Date(dateString).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
