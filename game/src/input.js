export function connectFlightControls(canvas, action, pointer) {
  const keys = new Set();
  function keyName(event) {
    return event.key.toLowerCase() === ' ' ? 'space' : event.key.toLowerCase();
  }
  addEventListener('keydown', event => {
    const key = keyName(event);
    if (key === 'tab' || key === 'space' || key.startsWith('arrow')) event.preventDefault();
    keys.add(key);
    if (!event.repeat) action(key);
  });
  addEventListener('keyup', event => keys.delete(keyName(event)));
  addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', event => {
    const bounds = canvas.getBoundingClientRect();
    pointer((event.clientX - bounds.left) * 1280 / bounds.width, (event.clientY - bounds.top) * 800 / bounds.height);
  });
  return keys;
}
