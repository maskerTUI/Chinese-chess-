/* ============================================================
   中国象棋 - 游戏逻辑
   棋盘: 10行 x 9列, row 0 为黑方底线, row 9 为红方底线
   棋子用大写表示红方, 小写表示黑方
   K/k=帅将  A/a=士仕  B/b=相象  N/n=马  R/r=车  C/c=炮  P/p=兵卒
   ============================================================ */

const ROWS = 10, COLS = 9;

// 初始棋盘布局
function initialBoard() {
  return [
    ['r','n','b','a','k','a','b','n','r'],
    [null,null,null,null,null,null,null,null,null],
    [null,'c',null,null,null,null,null,'c',null],
    ['p',null,'p',null,'p',null,'p',null,'p'],
    [null,null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null,null],
    ['P',null,'P',null,'P',null,'P',null,'P'],
    [null,'C',null,null,null,null,null,'C',null],
    [null,null,null,null,null,null,null,null,null],
    ['R','N','B','A','K','A','B','N','R']
  ];
}

// 棋子中文显示
const PIECE_TEXT = {
  'K':'帅','A':'仕','B':'相','N':'马','R':'车','C':'炮','P':'兵',
  'k':'将','a':'士','b':'象','n':'马','r':'车','c':'炮','p':'卒'
};

// 棋子价值
const PIECE_VALUE = {
  'K':10000,'A':200,'B':200,'N':450,'R':1000,'C':500,'P':100,
  'k':10000,'a':200,'b':200,'n':450,'r':1000,'c':500,'p':100
};

// 是否红方
const isRed = p => p && p === p.toUpperCase();
const isBlack = p => p && p === p.toLowerCase();
const sideOf = p => p ? (isRed(p) ? 'red' : 'black') : null;
const sameSide = (a, b) => a && b && sideOf(a) === sideOf(b);

// ============ 走法规则 ============

function inBoard(r, c) { return r >= 0 && r < ROWS && c >= 0 && c < COLS; }
function inPalace(r, c, red) {
  if (c < 3 || c > 5) return false;
  return red ? (r >= 7 && r <= 9) : (r >= 0 && r <= 2);
}

// 生成某个棋子的所有合法走法 (不考虑将军)
function getPieceMoves(board, r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  const red = isRed(piece);
  const moves = [];
  const t = piece.toUpperCase();

  const tryAdd = (nr, nc) => {
    if (!inBoard(nr, nc)) return;
    if (sameSide(piece, board[nr][nc])) return;
    moves.push([nr, nc]);
  };

  switch (t) {
    case 'K': { // 将/帅
      const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr,dc] of dirs) {
        const nr = r+dr, nc = c+dc;
        if (inPalace(nr, nc, red)) tryAdd(nr, nc);
      }
      // 飞将: 将帅同列且中间无子可直接吃对方将帅
      for (let i = 0; i < ROWS; i++) {
        if (i === r) continue;
        const tp = board[i][c];
        if (tp && tp.toUpperCase() === 'K') {
          let blocked = false;
          const [lo, hi] = i < r ? [i+1, r-1] : [r+1, i-1];
          for (let j = lo; j <= hi; j++) if (board[j][c]) { blocked = true; break; }
          if (!blocked) moves.push([i, c]);
        }
      }
      break;
    }
    case 'A': { // 士/仕
      const dirs = [[-1,-1],[-1,1],[1,-1],[1,1]];
      for (const [dr,dc] of dirs) {
        const nr = r+dr, nc = c+dc;
        if (inPalace(nr, nc, red)) tryAdd(nr, nc);
      }
      break;
    }
    case 'B': { // 相/象
      const dirs = [[-2,-2],[-2,2],[2,-2],[2,2]];
      for (const [dr,dc] of dirs) {
        const nr = r+dr, nc = c+dc;
        const er = r+dr/2, ec = c+dc/2;
        if (!inBoard(nr, nc)) continue;
        // 不能过河
        if (red && nr < 5) continue;
        if (!red && nr > 4) continue;
        if (board[er][ec]) continue; // 塞象眼
        tryAdd(nr, nc);
      }
      break;
    }
    case 'N': { // 马
      const knightMoves = [
        [-2,-1,-1,0],[-2,1,-1,0],[2,-1,1,0],[2,1,1,0],
        [-1,-2,0,-1],[1,-2,0,-1],[-1,2,0,1],[1,2,0,1]
      ];
      for (const [dr,dc,br,bc] of knightMoves) {
        const nr = r+dr, nc = c+dc;
        if (!inBoard(nr, nc)) continue;
        if (board[r+br][c+bc]) continue; // 蹩马腿
        tryAdd(nr, nc);
      }
      break;
    }
    case 'R': { // 车
      const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr,dc] of dirs) {
        let nr = r+dr, nc = c+dc;
        while (inBoard(nr, nc)) {
          if (board[nr][nc]) {
            if (!sameSide(piece, board[nr][nc])) moves.push([nr, nc]);
            break;
          }
          moves.push([nr, nc]);
          nr += dr; nc += dc;
        }
      }
      break;
    }
    case 'C': { // 炮
      const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr,dc] of dirs) {
        let nr = r+dr, nc = c+dc;
        let jumped = false;
        while (inBoard(nr, nc)) {
          if (!jumped) {
            if (board[nr][nc]) jumped = true;
            else moves.push([nr, nc]);
          } else {
            if (board[nr][nc]) {
              if (!sameSide(piece, board[nr][nc])) moves.push([nr, nc]);
              break;
            }
          }
          nr += dr; nc += dc;
        }
      }
      break;
    }
    case 'P': { // 兵/卒
      const forward = red ? -1 : 1;
      tryAdd(r + forward, c);
      // 过河后可横走
      const crossed = red ? r <= 4 : r >= 5;
      if (crossed) {
        tryAdd(r, c - 1);
        tryAdd(r, c + 1);
      }
      break;
    }
  }
  return moves;
}

// 查找将/帅位置
function findKing(board, red) {
  const target = red ? 'K' : 'k';
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (board[r][c] === target) return [r, c];
  return null;
}

// 某方是否被将军
function isInCheck(board, red) {
  const kp = findKing(board, red);
  if (!kp) return true;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (p && sideOf(p) !== (red ? 'red' : 'black')) {
        const ms = getPieceMoves(board, r, c);
        for (const [mr, mc] of ms) {
          if (mr === kp[0] && mc === kp[1]) return true;
        }
      }
    }
  }
  return false;
}

// 生成某方的所有合法走法(过滤掉走完会被将军的)
function getAllLegalMoves(board, red) {
  const result = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p || sideOf(p) !== (red ? 'red' : 'black')) continue;
      const ms = getPieceMoves(board, r, c);
      for (const [mr, mc] of ms) {
        const captured = board[mr][mc];
        board[mr][mc] = p;
        board[r][c] = null;
        if (!isInCheck(board, red)) {
          result.push({from:[r,c], to:[mr,mc], piece:p, captured});
        }
        board[r][c] = p;
        board[mr][mc] = captured;
      }
    }
  }
  return result;
}

// ============ AI 评估 ============

// 位置评估表 (从红方视角, 黑方对称翻转)
const POS_TABLE = {
  'R': [
    [14,14,12,18,16,18,12,14,14],
    [16,20,18,24,26,24,18,20,16],
    [12,12,12,18,18,18,12,12,12],
    [12,18,16,22,22,22,16,18,12],
    [12,14,12,18,18,18,12,14,12],
    [12,16,14,20,20,20,14,16,12],
    [6,10,8,14,14,14,8,10,6],
    [4,8,6,14,12,14,6,8,4],
    [8,4,8,16,8,16,8,4,8],
    [-2,10,6,14,12,14,6,10,-2]
  ],
  'N': [
    [4,8,16,12,4,12,16,8,4],
    [4,10,28,16,8,16,28,10,4],
    [12,14,16,20,18,20,16,14,12],
    [8,24,18,24,20,24,18,24,8],
    [6,16,14,18,16,18,14,16,6],
    [4,12,16,14,12,14,16,12,4],
    [2,6,8,6,10,6,8,6,2],
    [4,2,8,8,4,8,8,2,4],
    [0,2,4,4,-2,4,4,2,0],
    [0,-4,0,0,0,0,0,-4,0]
  ],
  'C': [
    [6,4,0,-10,-12,-10,0,4,6],
    [2,2,0,-4,-14,-4,0,2,2],
    [2,2,0,-10,-8,-10,0,2,2],
    [0,0,-2,4,10,4,-2,0,0],
    [0,0,0,0,2,0,0,0,0],
    [-2,0,4,2,6,2,4,0,-2],
    [0,0,0,2,8,2,0,0,0],
    [0,0,-2,4,10,4,-2,0,0],
    [2,2,0,-4,-14,-4,0,2,2],
    [6,4,0,-10,-12,-10,0,4,6]
  ],
  'P': [
    [20,30,40,42,44,42,40,30,20],
    [18,26,34,38,40,38,34,26,18],
    [14,20,26,30,32,30,26,20,14],
    [10,14,18,22,24,22,18,14,10],
    [6,8,12,14,16,14,12,8,6],
    [2,2,2,2,2,2,2,2,2],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0]
  ],
  'B': [
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,20,0,0,0,20,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,18,0,23,0,18,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,20,0,0,0,20,0,0]
  ],
  'A': [
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,20,0,20,0,0,0],
    [0,0,0,0,23,0,0,0,0]
  ],
  'K': [
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
    [0,0,0,1,0,1,0,0,0],
    [0,0,0,2,0,2,0,0,0],
    [0,0,0,1,0,1,0,0,0]
  ]
};

function evaluate(board) {
  // 从红方视角评估, 正数对红方有利
  let score = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      const base = PIECE_VALUE[p];
      const t = p.toUpperCase();
      const table = POS_TABLE[t];
      if (isRed(p)) {
        // 红方在底部, 表格第0行对应黑方底线, 直接用 r
        score += base + table[r][c];
      } else {
        // 黑方翻转
        score -= base + table[9 - r][c];
      }
    }
  }
  return score;
}

// 复制棋盘
function cloneBoard(b) { return b.map(row => row.slice()); }

// Minimax with alpha-beta
function minimax(board, depth, alpha, beta, redTurn) {
  if (depth === 0) return evaluate(board);

  const moves = getAllLegalMoves(board, redTurn);

  // 无棋可走或被将死
  if (moves.length === 0) {
    return redTurn ? -99999 + (4 - depth) : 99999 - (4 - depth);
  }

  // 走法排序: 优先尝试吃子(提升alpha-beta效率)
  moves.sort((a, b) => {
    const va = a.captured ? PIECE_VALUE[a.captured] : 0;
    const vb = b.captured ? PIECE_VALUE[b.captured] : 0;
    return vb - va;
  });

  if (redTurn) {
    let best = -Infinity;
    for (const m of moves) {
      const cap = board[m.to[0]][m.to[1]];
      board[m.to[0]][m.to[1]] = m.piece;
      board[m.from[0]][m.from[1]] = null;
      const val = minimax(board, depth - 1, alpha, beta, false);
      board[m.from[0]][m.from[1]] = m.piece;
      board[m.to[0]][m.to[1]] = cap;
      best = Math.max(best, val);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const cap = board[m.to[0]][m.to[1]];
      board[m.to[0]][m.to[1]] = m.piece;
      board[m.from[0]][m.from[1]] = null;
      const val = minimax(board, depth - 1, alpha, beta, true);
      board[m.from[0]][m.from[1]] = m.piece;
      board[m.to[0]][m.to[1]] = cap;
      best = Math.min(best, val);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

// AI 选择最佳走法 (黑方)
function aiBestMove(board, depth) {
  const moves = getAllLegalMoves(board, false); // AI执黑
  if (moves.length === 0) return null;

  moves.sort((a, b) => {
    const va = a.captured ? PIECE_VALUE[a.captured] : 0;
    const vb = b.captured ? PIECE_VALUE[b.captured] : 0;
    return vb - va;
  });

  let bestVal = Infinity;
  let bestMoves = [];

  for (const m of moves) {
    const cap = board[m.to[0]][m.to[1]];
    board[m.to[0]][m.to[1]] = m.piece;
    board[m.from[0]][m.from[1]] = null;
    const val = minimax(board, depth - 1, -Infinity, Infinity, true);
    board[m.from[0]][m.from[1]] = m.piece;
    board[m.to[0]][m.to[1]] = cap;

    if (val < bestVal) {
      bestVal = val;
      bestMoves = [m];
    } else if (val === bestVal) {
      bestMoves.push(m);
    }
  }
  // 在最佳走法中随机选一个, 增加变化
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

// ============ 游戏状态 ============

const state = {
  board: initialBoard(),
  turn: 'red',          // 'red' or 'black'
  selected: null,       // [r, c]
  legalMoves: [],       // 当前选中棋子的合法走法
  history: [],          // 走棋历史, 用于悔棋
  moveRecords: [],      // 棋谱记录
  mode: 'pve',          // 'pve' or 'pvp'
  aiDepth: 3,
  aiThinking: false,
  gameOver: false,
  capturedByRed: [],    // 红方吃掉的黑子
  capturedByBlack: [],  // 黑方吃掉的红子
};

// ============ Canvas 绘制 ============

const canvas = document.getElementById('chessCanvas');
const ctx = canvas.getContext('2d');
const CELL = 56;
const PAD = 34;
canvas.width = PAD * 2 + CELL * 8;
canvas.height = PAD * 2 + CELL * 9;

function gridToPixel(r, c) {
  return { x: PAD + c * CELL, y: PAD + r * CELL };
}

function pixelToGrid(x, y) {
  const c = Math.round((x - PAD) / CELL);
  const r = Math.round((y - PAD) / CELL);
  if (!inBoard(r, c)) return null;
  // 检查是否在落点附近
  const p = gridToPixel(r, c);
  if (Math.abs(x - p.x) > CELL/2 || Math.abs(y - p.y) > CELL/2) return null;
  return [r, c];
}

function drawBoard() {
  // 棋盘底色
  ctx.fillStyle = '#e8c98a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 木纹效果
  ctx.strokeStyle = 'rgba(120,70,20,0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.moveTo(0, Math.random() * canvas.height);
    ctx.lineTo(canvas.width, Math.random() * canvas.height);
    ctx.stroke();
  }

  // 外框
  ctx.strokeStyle = '#3a2010';
  ctx.lineWidth = 3;
  ctx.strokeRect(PAD - 4, PAD - 4, CELL * 8 + 8, CELL * 9 + 8);
  ctx.lineWidth = 1;
  ctx.strokeRect(PAD - 8, PAD - 8, CELL * 8 + 16, CELL * 9 + 16);

  // 横线
  ctx.strokeStyle = '#3a2010';
  ctx.lineWidth = 1.5;
  for (let r = 0; r < ROWS; r++) {
    const y = PAD + r * CELL;
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(PAD + CELL * 8, y);
    ctx.stroke();
  }
  // 竖线 (楚河汉界处断开)
  for (let c = 0; c < COLS; c++) {
    const x = PAD + c * CELL;
    if (c === 0 || c === 8) {
      // 边线连通
      ctx.beginPath();
      ctx.moveTo(x, PAD);
      ctx.lineTo(x, PAD + CELL * 9);
      ctx.stroke();
    } else {
      // 中间线在河界断开
      ctx.beginPath();
      ctx.moveTo(x, PAD);
      ctx.lineTo(x, PAD + CELL * 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, PAD + CELL * 5);
      ctx.lineTo(x, PAD + CELL * 9);
      ctx.stroke();
    }
  }

  // 九宫斜线
  ctx.lineWidth = 1.2;
  // 黑方九宫
  ctx.beginPath();
  ctx.moveTo(PAD + 3*CELL, PAD);
  ctx.lineTo(PAD + 5*CELL, PAD + 2*CELL);
  ctx.moveTo(PAD + 5*CELL, PAD);
  ctx.lineTo(PAD + 3*CELL, PAD + 2*CELL);
  ctx.stroke();
  // 红方九宫
  ctx.beginPath();
  ctx.moveTo(PAD + 3*CELL, PAD + 7*CELL);
  ctx.lineTo(PAD + 5*CELL, PAD + 9*CELL);
  ctx.moveTo(PAD + 5*CELL, PAD + 7*CELL);
  ctx.lineTo(PAD + 3*CELL, PAD + 9*CELL);
  ctx.stroke();

  // 楚河汉界文字
  ctx.fillStyle = '#5c3a1e';
  ctx.font = 'bold 26px "KaiTi", "STKaiti", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const midY = PAD + CELL * 4.5;
  ctx.fillText('楚  河', PAD + CELL * 2, midY);
  ctx.fillText('漢  界', PAD + CELL * 6, midY);

  // 兵卒/炮位置标记
  const marks = [
    [2,1],[2,7],[7,1],[7,7],
    [3,0],[3,2],[3,4],[3,6],[3,8],
    [6,0],[6,2],[6,4],[6,6],[6,8]
  ];
  ctx.strokeStyle = '#3a2010';
  ctx.lineWidth = 1.2;
  for (const [r, c] of marks) {
    drawPositionMark(r, c);
  }
}

function drawPositionMark(r, c) {
  const { x, y } = gridToPixel(r, c);
  const size = 4, gap = 6;
  const drawCorner = (dx, dy) => {
    ctx.beginPath();
    ctx.moveTo(x + dx * gap, y + dy * (gap + size));
    ctx.lineTo(x + dx * gap, y + dy * gap);
    ctx.lineTo(x + dx * (gap + size), y + dy * gap);
    ctx.stroke();
  };
  const cs = [];
  if (c > 0) cs.push([-1, -1], [-1, 1]);
  if (c < 8) cs.push([1, -1], [1, 1]);
  cs.forEach(([dx, dy]) => drawCorner(dx, dy));
}

function drawPiece(r, c, piece, selected, isLastMove) {
  const { x, y } = gridToPixel(r, c);
  const radius = CELL * 0.42;
  const red = isRed(piece);

  // 阴影
  ctx.beginPath();
  ctx.arc(x + 2, y + 3, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fill();

  // 棋子底色 (木质渐变)
  const grad = ctx.createRadialGradient(x - radius*0.3, y - radius*0.3, radius*0.1, x, y, radius);
  grad.addColorStop(0, '#fff0d0');
  grad.addColorStop(0.5, '#f0d8a8');
  grad.addColorStop(1, '#d4a85a');
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // 外圈
  ctx.strokeStyle = red ? '#a01010' : '#1a1a1a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 内圈
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.82, 0, Math.PI * 2);
  ctx.strokeStyle = red ? '#c02020' : '#333';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 文字
  ctx.fillStyle = red ? '#c02020' : '#1a1a1a';
  ctx.font = `bold ${Math.floor(radius * 1.1)}px "KaiTi", "STKaiti", "FangSong", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(PIECE_TEXT[piece], x, y + 1);

  // 选中高亮
  if (selected) {
    ctx.beginPath();
    ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 上一步标记
  if (isLastMove) {
    ctx.beginPath();
    ctx.arc(x, y, radius + 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,140,40,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawMoveHint(r, c, hasEnemy) {
  const { x, y } = gridToPixel(r, c);
  if (hasEnemy) {
    // 吃子标记: 四角L形
    const size = 8, gap = CELL * 0.42 + 4;
    ctx.strokeStyle = '#ff6b30';
    ctx.lineWidth = 2.5;
    const corners = [[-1,-1],[1,-1],[-1,1],[1,1]];
    for (const [dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x + dx * gap, y + dy * (gap - size));
      ctx.lineTo(x + dx * gap, y + dy * gap);
      ctx.lineTo(x + dx * (gap - size), y + dy * gap);
      ctx.stroke();
    }
  } else {
    // 移动标记: 小圆点
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(80,160,80,0.7)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,100,40,0.9)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function render() {
  drawBoard();

  // 绘制棋子
  const lastMove = state.history.length > 0 ? state.history[state.history.length - 1] : null;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = state.board[r][c];
      if (p) {
        const isSel = state.selected && state.selected[0] === r && state.selected[1] === c;
        const isLast = lastMove && ((lastMove.to[0] === r && lastMove.to[1] === c));
        drawPiece(r, c, p, isSel, isLast);
      }
    }
  }

  // 绘制走法提示
  if (state.selected) {
    for (const [mr, mc] of state.legalMoves) {
      const hasEnemy = state.board[mr][mc] !== null;
      drawMoveHint(mr, mc, hasEnemy);
    }
  }
}

// ============ 交互逻辑 ============

canvas.addEventListener('click', (e) => {
  if (state.gameOver || state.aiThinking) return;
  if (state.mode === 'pve' && state.turn === 'black') return;

  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (e.clientX - rect.left) * scaleX;
  const y = (e.clientY - rect.top) * scaleY;
  const pos = pixelToGrid(x, y);
  if (!pos) return;
  const [r, c] = pos;
  handleClick(r, c);
});

function handleClick(r, c) {
  const piece = state.board[r][c];

  // 如果已选中棋子, 检查是否点击了合法走法
  if (state.selected) {
    const move = state.legalMoves.find(m => m[0] === r && m[1] === c);
    if (move) {
      makeMove(state.selected[0], state.selected[1], r, c);
      return;
    }
    // 点击了同方棋子, 切换选中
    if (piece && sideOf(piece) === state.turn) {
      selectPiece(r, c);
      return;
    }
    // 取消选中
    state.selected = null;
    state.legalMoves = [];
    render();
    return;
  }

  // 选中己方棋子
  if (piece && sideOf(piece) === state.turn) {
    selectPiece(r, c);
  }
}

function selectPiece(r, c) {
  state.selected = [r, c];
  // 计算合法走法 (过滤将军)
  const piece = state.board[r][c];
  const red = isRed(piece);
  const rawMoves = getPieceMoves(state.board, r, c);
  state.legalMoves = rawMoves.filter(([mr, mc]) => {
    const cap = state.board[mr][mc];
    state.board[mr][mc] = piece;
    state.board[r][c] = null;
    const ok = !isInCheck(state.board, red);
    state.board[r][c] = piece;
    state.board[mr][mc] = cap;
    return ok;
  });
  if (state.legalMoves.length === 0) {
    setStatus('该棋子无路可走, 请选其他棋子', 'warn');
  } else {
    setStatus(`已选中 ${PIECE_TEXT[piece]}, 请选择落点`);
  }
  render();
}

function makeMove(fr, fc, tr, tc) {
  const piece = state.board[fr][fc];
  const captured = state.board[tr][tc];

  // 记录历史
  state.history.push({
    from: [fr, fc], to: [tr, tc],
    piece, captured,
    boardSnapshot: cloneBoard(state.board)
  });

  // 执行走棋
  state.board[tr][tc] = piece;
  state.board[fr][fc] = null;

  // 记录被吃棋子
  if (captured) {
    if (state.turn === 'red') state.capturedByRed.push(captured);
    else state.capturedByBlack.push(captured);
  }

  // 棋谱
  state.moveRecords.push({
    side: state.turn,
    text: moveText(piece, fr, fc, tr, tc)
  });

  state.selected = null;
  state.legalMoves = [];

  // 切换回合
  state.turn = state.turn === 'red' ? 'black' : 'red';

  updateUI();
  render();

  // 检查游戏结束
  if (checkGameEnd()) return;

  // AI 走棋
  if (state.mode === 'pve' && state.turn === 'black' && !state.gameOver) {
    triggerAI();
  }
}

function moveText(piece, fr, fc, tr, tc) {
  // 简易中文棋谱
  const red = isRed(piece);
  const colNum = red ? (9 - fc) : (fc + 1);
  const targetCol = red ? (9 - tc) : (tc + 1);
  const colCN = ['一','二','三','四','五','六','七','八','九'];
  const name = PIECE_TEXT[piece];
  let action;
  if (fr === tr) {
    action = `平${colCN[targetCol - 1]}`;
  } else {
    const diff = red ? (fr - tr) : (tr - fr);
    if (diff > 0) action = `进${colCN[diff - 1]}`;
    else action = `退${colCN[-diff - 1]}`;
  }
  return `${name}${colCN[colNum - 1]}${action}`;
}

function checkGameEnd() {
  const moves = getAllLegalMoves(state.board, state.turn === 'red');
  if (moves.length === 0) {
    state.gameOver = true;
    const winner = state.turn === 'red' ? 'black' : 'red';
    const inCheck = isInCheck(state.board, state.turn === 'red');
    showResult(winner, inCheck ? '将死' : '困毙');
    return true;
  }
  // 检查是否吃将
  if (!findKing(state.board, true)) {
    state.gameOver = true;
    showResult('black', '擒获敌帅');
    return true;
  }
  if (!findKing(state.board, false)) {
    state.gameOver = true;
    showResult('red', '擒获敌将');
    return true;
  }
  // 将军提示
  if (isInCheck(state.board, state.turn === 'red')) {
    setStatus('将军！请应对', 'warn');
  }
  return false;
}

function showResult(winner, reason) {
  const overlay = document.getElementById('overlay');
  const title = document.getElementById('resultTitle');
  const desc = document.getElementById('resultDesc');
  const crown = document.getElementById('resultCrown');
  if (winner === 'red') {
    title.textContent = '红方胜';
    desc.textContent = `${reason} · 恭喜获胜！`;
    crown.textContent = '♛';
    crown.style.color = '#ff6b6b';
  } else {
    title.textContent = '黑方胜';
    desc.textContent = `${reason} · 再接再厉`;
    crown.textContent = '♚';
    crown.style.color = '#ccc';
  }
  overlay.classList.add('show');
}

// ============ AI 触发 ============

function triggerAI() {
  state.aiThinking = true;
  setStatus('AI 思考中', 'thinking');
  updateControls();

  // 用 setTimeout 让 UI 先刷新
  setTimeout(() => {
    const move = aiBestMove(state.board, state.aiDepth);
    state.aiThinking = false;
    if (move) {
      makeMove(move.from[0], move.from[1], move.to[0], move.to[1]);
    } else {
      checkGameEnd();
    }
    updateControls();
  }, 100);
}

// ============ UI 更新 ============

function setStatus(msg, type = '') {
  const el = document.getElementById('statusMsg');
  el.className = 'status-msg ' + type;
  if (type === 'thinking') {
    el.innerHTML = `AI 思考中<span class="thinking-dots"><span>.</span><span>.</span><span>.</span></span>`;
  } else {
    el.textContent = msg;
  }
}

function updateUI() {
  // 回合指示
  const dot = document.getElementById('turnDot');
  const text = document.getElementById('turnText');
  if (state.turn === 'red') {
    dot.className = 'turn-dot red';
    text.textContent = '红方走棋';
  } else {
    dot.className = 'turn-dot black';
    text.textContent = '黑方走棋';
  }

  if (!state.gameOver && !state.aiThinking) {
    if (state.mode === 'pve' && state.turn === 'black') {
      setStatus('等待 AI 走棋');
    } else {
      setStatus(state.turn === 'red' ? '请红方选择棋子' : '请黑方选择棋子');
    }
  }

  updateControls();
  updateCaptured();
  updateMoveLog();
}

function updateControls() {
  const undoBtn = document.getElementById('undoBtn');
  // 人机模式下悔棋需要回退两步
  const canUndo = state.history.length > 0 && !state.aiThinking;
  undoBtn.disabled = !canUndo;
}

function updateCaptured() {
  const redBox = document.getElementById('capturedRed');
  const blackBox = document.getElementById('capturedBlack');
  // 黑方损失 = 红方吃掉的(黑子)
  blackBox.innerHTML = state.capturedByRed.map(p =>
    `<div class="cap-piece black">${PIECE_TEXT[p]}</div>`
  ).join('');
  // 红方损失 = 黑方吃掉的(红子)
  redBox.innerHTML = state.capturedByBlack.map(p =>
    `<div class="cap-piece red">${PIECE_TEXT[p]}</div>`
  ).join('');
}

function updateMoveLog() {
  const log = document.getElementById('moveLog');
  if (state.moveRecords.length === 0) {
    log.innerHTML = '<div class="empty-log">暂无走棋记录</div>';
    return;
  }
  log.innerHTML = state.moveRecords.map((m, i) => {
    const num = Math.floor(i / 2) + 1;
    const showNum = (i % 2 === 0) ? num + '.' : '';
    return `<div class="move-entry">
      <span class="move-num">${showNum}</span>
      <span class="move-side ${m.side}">${m.side === 'red' ? '红' : '黑'}</span>
      <span class="move-text">${m.text}</span>
    </div>`;
  }).join('');
  log.scrollTop = log.scrollHeight;
}

// ============ 控制按钮 ============

document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    if (mode === state.mode) return;
    if (state.history.length > 0) {
      if (!confirm('切换模式将重新开始, 是否继续？')) return;
    }
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = mode;
    document.getElementById('diffPanel').style.display = mode === 'pve' ? 'block' : 'none';
    restart();
  });
});

document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.aiDepth = parseInt(btn.dataset.depth);
  });
});

document.getElementById('undoBtn').addEventListener('click', () => {
  if (state.aiThinking) return;
  // 人机模式: 回退到玩家上一步
  let steps = (state.mode === 'pve' && state.history.length >= 2 && state.turn === 'red') ? 2 : 1;
  if (state.mode === 'pve' && state.turn === 'black') steps = 1;
  for (let i = 0; i < steps; i++) {
    if (state.history.length === 0) break;
    const last = state.history.pop();
    state.moveRecords.pop();
    state.board = last.boardSnapshot;
    // 恢复被吃记录
    if (last.captured) {
      if (isRed(last.piece)) {
        // 红方走的, 红方吃了黑子
        state.capturedByRed.pop();
      } else {
        state.capturedByBlack.pop();
      }
    }
    state.turn = state.turn === 'red' ? 'black' : 'red';
  }
  state.gameOver = false;
  document.getElementById('overlay').classList.remove('show');
  state.selected = null;
  state.legalMoves = [];
  updateUI();
  render();
});

document.getElementById('restartBtn').addEventListener('click', restart);
document.getElementById('resultRestart').addEventListener('click', restart);

function restart() {
  state.board = initialBoard();
  state.turn = 'red';
  state.selected = null;
  state.legalMoves = [];
  state.history = [];
  state.moveRecords = [];
  state.aiThinking = false;
  state.gameOver = false;
  state.capturedByRed = [];
  state.capturedByBlack = [];
  document.getElementById('overlay').classList.remove('show');
  document.getElementById('diffPanel').style.display = state.mode === 'pve' ? 'block' : 'none';
  updateUI();
  render();
}

// ============ 初始化 ============
updateUI();
render();
