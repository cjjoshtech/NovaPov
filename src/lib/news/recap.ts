/** Weekly recap window: Saturday 21:00 to Sunday 04:00 West Africa Time (UTC+1) = Sat 20:00 to Sun 03:00 UTC. */
export function isRecapWindow(now: Date): boolean {
  const day = now.getUTCDay();
  const hour = now.getUTCHours();
  return (day === 6 && hour >= 20) || (day === 0 && hour < 3);
}
