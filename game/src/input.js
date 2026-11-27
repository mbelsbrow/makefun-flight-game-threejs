// Keyboard and mouse controls. Every command has a keyboard path; the mouse is an
// optional steer mode (M) that maps cursor offset from the centre to roll/pitch.

import { clamp } from './math3d.js';

export function createInput(canvas, actions) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false };
  let mouseSteer = false;

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (!keys.has(key)) {
      if (key === 'p') actions.pause();
      else if (key === 'c') actions.camera();
      else if (key === 'r') actions.restart();
      else if (key === 'h') actions.hangar();
      else if (key === 'm') mouseSteer = !mouseSteer;
      else if (key === 'n') actions.mute();
      else if (key === 'enter') actions.confirm();
      else if (['1', '2', '3'].includes(key)) actions.selectPlane(Number(key) - 1);
      else if (['4', '5', '6'].includes(key)) actions.selectPaint(Number(key) - 4);
      else if (key === '7' || key === '8' || key === '9') actions.selectMission(Number(key) - 7);
    }
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    mouse.active = true;
  });
  canvas.addEventListener('pointerleave', () => { mouse.active = false; });

  const down = (...names) => names.some((name) => keys.has(name));

  return {
    controls() {
      let pitch = (down('s', 'arrowdown') ? 1 : 0) - (down('w', 'arrowup') ? 1 : 0);
      let roll = (down('d', 'arrowright') ? 1 : 0) - (down('a', 'arrowleft') ? 1 : 0);
      const rudder = (down('e') ? 1 : 0) - (down('q') ? 1 : 0);
      const throttle = (down('shift') ? 1 : 0) - (down('control') ? 1 : 0);
      if (mouseSteer && mouse.active) {
        pitch = clamp(mouse.y * 0.9, -1, 1);
        roll = clamp(mouse.x * 1.1, -1, 1);
      }
      return { pitch, roll, rudder, throttle };
    },
    get mouseSteer() { return mouseSteer; },
    get keys() { return keys; },
  };
}
