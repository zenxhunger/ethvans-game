// Camera coordinates are in station units, independent of CSS display size.
export function cameraFor(player, phase, width = 1100, height = 590) {
  const zoom = phase === 'playing' && player ? 2.2 : 1;
  const visibleWidth = width / zoom;
  const visibleHeight = height / zoom;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  return {
    zoom,
    x: zoom === 1 ? 0 : clamp(player.x - visibleWidth / 2, 0, width - visibleWidth),
    y: zoom === 1 ? 0 : clamp(player.y - visibleHeight / 2, 0, height - visibleHeight),
  };
}
