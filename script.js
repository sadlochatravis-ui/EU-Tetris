const canvas = document.getElementById("tetrisCanvas");
const ctx = canvas.getContext("2d");
const scoreElem = document.getElementById("score");
const linesElem = document.getElementById("lines");
const levelElem = document.getElementById("level");
const statusElem = document.getElementById("status");
const restartButton = document.getElementById("restartButton");

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
const canvasWidth = COLS * BLOCK;
const canvasHeight = ROWS * BLOCK;
canvas.width = canvasWidth;
canvas.height = canvasHeight;

const colors = [
  null,
  "#28c7ff",
  "#ffd655",
  "#7dfc8e",
  "#f66d9b",
  "#7c82ff",
  "#6ff1ff",
  "#f8a34b",
];

const pieces = {
  I: [[1, 1, 1, 1]],
  J: [[2, 0, 0], [2, 2, 2]],
  L: [[0, 0, 3], [3, 3, 3]],
  O: [[4, 4], [4, 4]],
  S: [[0, 5, 5], [5, 5, 0]],
  T: [[0, 6, 0], [6, 6, 6]],
  Z: [[7, 7, 0], [0, 7, 7]],
};

let board = createMatrix(COLS, ROWS);
let player = createPlayer();
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let score = 0;
let lines = 0;
let level = 1;
let gameOver = false;

function createMatrix(width, height) {
  return Array.from({ length: height }, () => Array(width).fill(0));
}

function createPiece(type) {
  if (!type) {
    const keys = Object.keys(pieces);
    type = keys[Math.floor(Math.random() * keys.length)];
  }
  return pieces[type].map(row => row.slice());
}

function createPlayer() {
  const matrix = createPiece();
  return {
    pos: { x: Math.floor(COLS / 2) - Math.ceil(matrix[0].length / 2), y: 0 },
    matrix,
  };
}

function collide(board, player) {
  const m = player.matrix;
  const o = player.pos;
  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m[y].length; x++) {
      if (m[y][x] !== 0 && (board[y + o.y] && board[y + o.y][x + o.x]) !== 0) {
        return true;
      }
    }
  }
  return false;
}

function merge(board, player) {
  player.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        board[y + player.pos.y][x + player.pos.x] = value;
      }
    });
  });
}

function rotate(matrix, dir) {
  const rotated = matrix[0].map((_, x) => matrix.map(row => row[x]));
  if (dir > 0) {
    rotated.forEach(row => row.reverse());
  } else {
    rotated.reverse();
  }
  matrix.length = 0;
  rotated.forEach(row => matrix.push(row));
}

function playerDrop() {
  player.pos.y++;
  if (collide(board, player)) {
    player.pos.y--;
    merge(board, player);
    sweepLines();
    resetPiece();
    if (collide(board, player)) {
      gameOver = true;
      statusElem.textContent = "Game over! Appuyez sur Redémarrer pour réessayer.";
    }
  }
  dropCounter = 0;
}

function resetPiece() {
  player.matrix = createPiece();
  player.pos.y = 0;
  player.pos.x = Math.floor(COLS / 2) - Math.ceil(player.matrix[0].length / 2);
}

function sweepLines() {
  let rowCount = 0;
  outer: for (let y = board.length - 1; y >= 0; y--) {
    for (let x = 0; x < board[y].length; x++) {
      if (board[y][x] === 0) {
        continue outer;
      }
    }
    const row = board.splice(y, 1)[0].fill(0);
    board.unshift(row);
    y++;
    rowCount++;
  }
  if (rowCount > 0) {
    lines += rowCount;
    score += rowCount * rowCount * 100;
    level = Math.min(10, Math.floor(lines / 10) + 1);
    dropInterval = 1000 - (level - 1) * 80;
    updateStats();
    statusElem.textContent = `Ligne effacée! +${rowCount * rowCount * 100} pts.`;
  }
}

function updateStats() {
  scoreElem.textContent = score;
  linesElem.textContent = lines;
  levelElem.textContent = level;
}

function drawCell(x, y, value) {
  ctx.fillStyle = colors[value] || "#000";
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.strokeRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, BLOCK - 2);
}

function drawBoard() {
  board.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        drawCell(x, y, value);
      }
    });
  });
}

function drawPlayer() {
  player.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        drawCell(player.pos.x + x, player.pos.y + y, value);
      }
    });
  });
}

function drawBackground() {
  ctx.fillStyle = "#04101b";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = "rgba(100, 199, 255, 0.08)";
  for (let x = 0; x < COLS; x++) {
    for (let y = 0; y < ROWS; y++) {
      if ((x + y) % 2 === 0) {
        ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
      }
    }
  }
}

function draw() {
  drawBackground();
  drawBoard();
  drawPlayer();
}

function update(time = 0) {
  if (gameOver) {
    draw();
    return;
  }

  const deltaTime = time - lastTime;
  lastTime = time;
  dropCounter += deltaTime;

  if (dropCounter > dropInterval) {
    playerDrop();
  }

  draw();
  requestAnimationFrame(update);
}

function movePlayer(dir) {
  player.pos.x += dir;
  if (collide(board, player)) {
    player.pos.x -= dir;
  }
}

function rotatePlayer(dir) {
  const pos = player.pos.x;
  let offset = 1;
  rotate(player.matrix, dir);
  while (collide(board, player)) {
    player.pos.x += offset;
    offset = -(offset + (offset > 0 ? 1 : -1));
    if (offset > player.matrix[0].length) {
      rotate(player.matrix, -dir);
      player.pos.x = pos;
      return;
    }
  }
}

function hardDrop() {
  while (!collide(board, player)) {
    player.pos.y++;
  }
  player.pos.y--;
  merge(board, player);
  sweepLines();
  resetPiece();
  if (collide(board, player)) {
    gameOver = true;
    statusElem.textContent = "Game over! Appuyez sur Redémarrer pour réessayer.";
  }
  dropCounter = 0;
}

document.addEventListener("keydown", (event) => {
  if (gameOver) return;
  switch (event.key) {
    case "q":
    case "Q":
      movePlayer(-1);
      break;
    case "d":
    case "D":
      movePlayer(1);
      break;
    case "z":
    case "Z":
      // Z could be used for something else, or keep as soft drop
      playerDrop();
      break;
    case "s":
    case "S":
      playerDrop(); // Soft drop
      break;
    case " ":
    case "Spacebar":
    case "Space":
      event.preventDefault();
      rotatePlayer(1);
      break;
    case "Shift":
      event.preventDefault();
      hardDrop();
      break;
  }
});

restartButton.addEventListener("click", () => {
  resetGame();
});

function resetGame() {
  board = createMatrix(COLS, ROWS);
  player = createPlayer();
  dropCounter = 0;
  dropInterval = 1000;
  lastTime = 0;
  score = 0;
  lines = 0;
  level = 1;
  gameOver = false;
  updateStats();
  statusElem.textContent = "Utilisez Q/D pour bouger, S pour descendre plus vite, espace pour tourner, shift pour chute instantanée.";
}

resetGame();
update();