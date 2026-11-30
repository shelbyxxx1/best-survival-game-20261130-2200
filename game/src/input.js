export function createInput(canvas) {
  const keys = new Set();
  const clicks = [];
  const pointer = { x: 0, y: 0 };
  let interactPressed = false;
  let pausePressed = false;
  let mutePressed = false;
  let helpPressed = false;
  let eatPressed = false;
  let confirmPressed = false;
  let craftPressed = '';
  let restartPressed = false;
  const keyMap = new Map([
    ['ArrowUp', 'up'], ['w', 'up'], ['W', 'up'],
    ['ArrowDown', 'down'], ['s', 'down'], ['S', 'down'],
    ['ArrowLeft', 'left'], ['a', 'left'], ['A', 'left'],
    ['ArrowRight', 'right'], ['d', 'right'], ['D', 'right'],
  ]);
  function position(event) {
    const box = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - box.left) * canvas.width / box.width;
    pointer.y = (event.clientY - box.top) * canvas.height / box.height;
  }
  function keydown(event) {
    if (event.repeat) return;
    const action = keyMap.get(event.key);
    if (action) {
      keys.add(action);
      event.preventDefault();
    }
    if (event.key === 'Shift') keys.add('sprint');
    if (event.key === 'e' || event.key === 'E') interactPressed = true;
    if (event.key === 'p' || event.key === 'P') pausePressed = true;
    if (event.key === 'm' || event.key === 'M') mutePressed = true;
    if (event.key === 'h' || event.key === 'H') helpPressed = true;
    if (event.key === 'q' || event.key === 'Q') eatPressed = true;
    if (event.key === 'r' || event.key === 'R') restartPressed = true;
    if (['1', '2', '3', '4'].includes(event.key)) {
      keys.add(`craft${event.key}`);
      craftPressed = event.key;
    }
    if ([' ', 'Enter'].includes(event.key)) {
      keys.add('confirm');
      confirmPressed = true;
    }
  }
  function keyup(event) {
    const action = keyMap.get(event.key);
    if (action) keys.delete(action);
    if (event.key === 'Shift') keys.delete('sprint');
    if (['1', '2', '3', '4'].includes(event.key)) keys.delete(`craft${event.key}`);
    if ([' ', 'Enter'].includes(event.key)) keys.delete('confirm');
  }
  function click(event) {
    position(event);
    clicks.push({ x: pointer.x, y: pointer.y });
  }
  canvas.addEventListener('mousemove', position);
  canvas.addEventListener('mousedown', click);
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  return {
    held(action) { return keys.has(action); },
    consumeClicks() { return clicks.splice(0, clicks.length); },
    pointer: () => ({ x: pointer.x, y: pointer.y }),
    consumeActions() {
      const result = { interact: interactPressed, pause: pausePressed, mute: mutePressed, help: helpPressed, eat: eatPressed, confirm: confirmPressed, restart: restartPressed, craft: craftPressed };
      interactPressed = false;
      pausePressed = false;
      mutePressed = false;
      helpPressed = false;
      eatPressed = false;
      confirmPressed = false;
      restartPressed = false;
      craftPressed = '';
      return result;
    },
  };
}
