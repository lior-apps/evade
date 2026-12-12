export function inputDirection(keys: Set<string>, axis: { x: number; y: number }) {
  const x =
    Number(keys.has('ArrowRight') || keys.has('d') || keys.has('\uF703')) -
    Number(keys.has('ArrowLeft') || keys.has('a') || keys.has('\uF702')) +
    deadzone(axis.x);
  const y =
    Number(keys.has('ArrowDown') || keys.has('s') || keys.has('\uF701')) -
    Number(keys.has('ArrowUp') || keys.has('w') || keys.has('\uF700')) +
    deadzone(axis.y);
  const length = Math.max(1, Math.hypot(x, y));
  return { x: x / length, y: y / length };
}

function deadzone(value: number) {
  return Math.abs(value) < 0.15 ? 0 : value;
}
