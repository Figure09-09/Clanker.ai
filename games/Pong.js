const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

const keys = new Set();
let leftScore = 0;
let rightScore = 0;
let paused = true;
let mode = 'bot';
let botReaction = 0;
const maxBallSpeed = 720;

const left = { x: 42, y: H / 2 - 55, w: 14, h: 110, speed: 540 };
const right = { x: W - 56, y: H / 2 - 55, w: 14, h: 110, speed: 350 };
const ball = { x: W / 2, y: H / 2, r: 9, vx: 0, vy: 0 };
const hint = document.getElementById('hint');
const botModeButton = document.getElementById('bot-mode');
const versusModeButton = document.getElementById('versus-mode');

function setMode(nextMode) {
  mode = nextMode;
  botModeButton.setAttribute('aria-pressed', String(mode === 'bot'));
  versusModeButton.setAttribute('aria-pressed', String(mode === 'versus'));
  right.speed = mode === 'bot' ? 350 : 540;
  hint.textContent = mode === 'bot'
    ? 'W / S move · Space to serve · R restarts'
    : 'Player 1: W / S · Player 2: ↑ / ↓ · Space to serve · R restarts';
  if (document.activeElement === botModeButton || document.activeElement === versusModeButton) {
    document.activeElement.blur();
  }
  resetGame();
}

botModeButton.addEventListener('click', () => setMode('bot'));
versusModeButton.addEventListener('click', () => setMode('versus'));

function resetBall(direction = Math.random() > .5 ? 1 : -1) {
  ball.x = W / 2;
  ball.y = H / 2;
  const angle = (Math.random() * .9 - .45);
  const speed = 390;
  ball.vx = Math.cos(angle) * speed * direction;
  ball.vy = Math.sin(angle) * speed;
  paused = true;
}

function resetGame() {
  leftScore = 0;
  rightScore = 0;
  left.y = right.y = H / 2 - left.h / 2;
  botReaction = 0;
  resetBall();
}

function startRound() {
  if (paused) paused = false;
}

addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('.mode-select')) return;
  if (['w', 'W', 's', 'S', 'ArrowUp', 'ArrowDown', ' ', 'r', 'R'].includes(e.key)) e.preventDefault();
  if (e.key === ' ' || e.key === 'Enter') startRound();
  if (e.key === 'r' || e.key === 'R') resetGame();
  keys.add(e.key.toLowerCase());
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

function update(dt) {
  if (keys.has('w')) left.y -= left.speed * dt;
  if (keys.has('s')) left.y += left.speed * dt;
  left.y = clamp(left.y, 18, H - left.h - 18);

  if (mode === 'versus') {
    if (keys.has('arrowup')) right.y -= right.speed * dt;
    if (keys.has('arrowdown')) right.y += right.speed * dt;
  } else {
    botReaction -= dt;
    if (botReaction <= 0) {
      botReaction = 0.11;
      right.targetY = ball.y - right.h / 2;
    }
    const target = right.targetY === undefined ? H / 2 - right.h / 2 : right.targetY;
    right.y += clamp(target - right.y, -right.speed * dt, right.speed * dt);
  }
  right.y = clamp(right.y, 18, H - right.h - 18);

  if (paused) return;

  const currentSpeed = Math.hypot(ball.vx, ball.vy);
  const acceleratedSpeed = Math.min(maxBallSpeed, currentSpeed + 18 * dt);
  const speedScale = acceleratedSpeed / currentSpeed;
  ball.vx *= speedScale;
  ball.vy *= speedScale;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.y - ball.r < 18) {
    ball.y = 18 + ball.r;
    ball.vy = Math.abs(ball.vy);
  }
  if (ball.y + ball.r > H - 18) {
    ball.y = H - 18 - ball.r;
    ball.vy = -Math.abs(ball.vy);
  }

  function hit(paddle, direction) {
    if (ball.x - ball.r < paddle.x + paddle.w && ball.x + ball.r > paddle.x &&
        ball.y + ball.r > paddle.y && ball.y - ball.r < paddle.y + paddle.h) {
      const offset = (ball.y - (paddle.y + paddle.h / 2)) / (paddle.h / 2);
      const speed = Math.min(maxBallSpeed, Math.hypot(ball.vx, ball.vy) + 12);
      const angle = offset * 1.05;
      ball.vx = Math.cos(angle) * speed * direction;
      ball.vy = Math.sin(angle) * speed;
      ball.x = direction > 0 ? paddle.x + paddle.w + ball.r : paddle.x - ball.r;
    }
  }
  hit(left, 1);
  hit(right, -1);

  if (ball.x + ball.r < 0) {
    rightScore++;
    resetBall(1);
  } else if (ball.x - ball.r > W) {
    leftScore++;
    resetBall(-1);
  }
}

function textFit(text, size, maxWidth) {
  ctx.font = `700 ${size}px Arial`;
  if (ctx.measureText(text).width > maxWidth) return size * maxWidth / ctx.measureText(text).width;
  return size;
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = '#080b12';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(220, 236, 255, .16)';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 16]);
  ctx.beginPath();
  ctx.moveTo(W / 2, 18);
  ctx.lineTo(W / 2, H - 18);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(220, 236, 255, .12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  ctx.fillStyle = '#eaf2ff';
  ctx.font = '700 84px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(leftScore, W / 2 - 110, 62);
  ctx.fillText(rightScore, W / 2 + 110, 62);

  ctx.shadowColor = '#77aaff';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#a8cbff';
  ctx.fillRect(left.x, left.y, left.w, left.h);
  ctx.shadowColor = '#ff7d9c';
  ctx.fillStyle = '#ffb3c2';
  ctx.fillRect(right.x, right.y, right.w, right.h);

  ctx.shadowColor = '#fff';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  if (paused) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8, 11, 18, .76)';
    ctx.fillRect(W / 2 - 170, H / 2 - 50, 340, 100);
    ctx.fillStyle = '#eef5ff';
    ctx.font = '700 26px Arial';
    ctx.fillText('PRESS SPACE', W / 2, H / 2 - 12);
    ctx.fillStyle = '#9ba8bf';
    ctx.font = '700 14px Arial';
    ctx.fillText('TO SERVE', W / 2, H / 2 + 20);
  }
}

let previous = performance.now();
function loop(now) {
  const dt = Math.min((now - previous) / 1000, .025);
  previous = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

resetGame();
requestAnimationFrame(loop);
