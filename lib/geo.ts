export type Coordinate = { latitude: number; longitude: number };

export function roundNestCoordinate(value: number) {
  return Math.round(value * 10) / 10;
}

export function makeRoute(origin: Coordinate, destination: Coordinate) {
  const dx = destination.longitude - origin.longitude;
  const dy = destination.latitude - origin.latitude;
  const bend = Math.min(1.1, Math.max(0.12, Math.abs(dx) * 0.08 + Math.abs(dy) * 0.06));
  return [
    origin,
    { latitude: origin.latitude + dy * 0.30 + bend * 0.20, longitude: origin.longitude + dx * 0.30 },
    { latitude: origin.latitude + dy * 0.66 + bend * 0.12, longitude: origin.longitude + dx * 0.66 },
    destination,
  ];
}

export function interpolateRoute(route: Coordinate[], progress: number): Coordinate {
  if (progress <= 0) return route[0];
  if (progress >= 1) return route[route.length - 1];
  const scaled = progress * (route.length - 1);
  const index = Math.floor(scaled);
  const local = scaled - index;
  const start = route[index];
  const end = route[Math.min(index + 1, route.length - 1)];
  return {
    latitude: start.latitude + (end.latitude - start.latitude) * local,
    longitude: start.longitude + (end.longitude - start.longitude) * local,
  };
}

export function messageProgress(sentAt: string, arrivesAt: string, now = Date.now()) {
  const sent = new Date(sentAt).getTime();
  const arrives = new Date(arrivesAt).getTime();
  if (now <= sent) return 0;
  if (now >= arrives) return 1;
  return (now - sent) / Math.max(1, arrives - sent);
}

export function formatRemaining(arrivesAt: string, now = Date.now()) {
  const seconds = Math.max(0, Math.ceil((new Date(arrivesAt).getTime() - now) / 1000));
  if (seconds <= 0) return 'Arrived';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.ceil(seconds / 60)}m`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.ceil((seconds % 3600) / 60);
  if (hours < 48) return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours ? `${days}d ${remHours}h` : `${days}d`;
}
