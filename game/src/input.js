// input.js — keyboard and mouse for the pinball table.
// Left flipper: Z or ArrowLeft or left-half click.
// Right flipper: M or ArrowRight or right-half click.
// Plunger: hold Space (or hold the mouse on the lane), release to launch.
// A / D: nudge. R: restart after game over. Enter/Space: start.

export function makeInput(canvas, hooks) {
  const input = {
    leftDown: false,
    rightDown: false,
    spaceDown: false,
  };

  function isLeftFlipperKey(code) {
    return code === 'KeyZ' || code === 'ArrowLeft';
  }
  function isRightFlipperKey(code) {
    return code === 'KeyM' || code === 'ArrowRight' || code === 'Slash';
  }

  function onKeyDown(e) {
    if (e.repeat) {
      if (e.code === 'Space' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
      }
      return;
    }
    if (isLeftFlipperKey(e.code)) {
      input.leftDown = true;
      hooks.onFlipper('left', true);
      e.preventDefault();
    } else if (isRightFlipperKey(e.code)) {
      input.rightDown = true;
      hooks.onFlipper('right', true);
      e.preventDefault();
    } else if (e.code === 'Space') {
      input.spaceDown = true;
      hooks.onSpace(true);
      e.preventDefault();
    } else if (e.code === 'KeyA') {
      hooks.onNudge(-1);
    } else if (e.code === 'KeyD') {
      hooks.onNudge(1);
    } else if (e.code === 'KeyR') {
      hooks.onRestart();
    } else if (e.code === 'Enter') {
      hooks.onStart();
    }
  }

  function onKeyUp(e) {
    if (isLeftFlipperKey(e.code)) {
      input.leftDown = false;
      hooks.onFlipper('left', false);
    } else if (isRightFlipperKey(e.code)) {
      input.rightDown = false;
      hooks.onFlipper('right', false);
    } else if (e.code === 'Space') {
      input.spaceDown = false;
      hooks.onSpace(false);
    }
  }

  function flipperSideFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    return x < 640 ? 'left' : 'right';
  }

  function onMouseDown(e) {
    const side = flipperSideFromEvent(e);
    if (side === 'left') {
      input.leftDown = true;
      hooks.onFlipper('left', true);
    } else {
      input.rightDown = true;
      hooks.onFlipper('right', true);
    }
    hooks.onPointerDown(side);
  }

  function onMouseUp(e) {
    const side = flipperSideFromEvent(e);
    if (side === 'left') {
      input.leftDown = false;
      hooks.onFlipper('left', false);
    } else {
      input.rightDown = false;
      hooks.onFlipper('right', false);
    }
    hooks.onPointerUp(side);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
