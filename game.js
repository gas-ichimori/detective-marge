// ========================================
//  Mystery Merge Puzzle - メインロジック
// ========================================

// ========================================
// データ定義
// ========================================

// マージチェーン定義（10種類×最大15段階）
// 各チェーンは emoji と name の配列
const CHAINS = [
  // チェーン0：炎系
  { name: '炎',    stages: ['🔥','🕯️','🪔','🔆','☀️','🌟','✨','💫','🌠','🌌','⚡','🌋','☄️','🌞','🌈'] },
  // チェーン1：水系
  { name: '水',    stages: ['💧','🌊','🫧','🧊','❄️','🌨️','🌧️','⛈️','🌩️','🌀','🌫️','☁️','🌤️','🌥️','🌦️'] },
  // チェーン2：植物系
  { name: '植物',  stages: ['🌱','🌿','🍀','🌾','🌻','🌸','💐','🌺','🌹','🌷','🪷','🍄','🌲','🌳','🌴'] },
  // チェーン3：鉱石系
  { name: '鉱石',  stages: ['🪨','🔩','⚙️','🔧','🪛','🔨','⚒️','🛠️','⚔️','🗡️','🏹','🪃','🛡️','⚜️','👑'] },
  // チェーン4：食べ物系
  { name: '食物',  stages: ['🫐','🍇','🍓','🍒','🍑','🥭','🍍','🥝','🍋','🍊','🍎','🍏','🍐','🍈','🥑'] },
  // チェーン5：動物系
  { name: '動物',  stages: ['🐣','🐥','🐦','🦜','🦚','🦩','🦢','🕊️','🦅','🦁','🐯','🐻','🦊','🐺','🐉'] },
  // チェーン6：宝石系
  { name: '宝石',  stages: ['🪙','💰','💵','💴','💶','💷','💳','💎','🔮','🪄','🎩','🏺','🗝️','🔑','🪬'] },
  // チェーン7：星系
  { name: '星',    stages: ['⭐','🌟','💫','✨','🌠','🌌','🔭','🪐','🌙','🌛','🌜','🌝','🌕','🌑','☀️'] },
  // チェーン8：体力回復系（マージ可能・使用は2回タップ）
  { name: '体力',  stages: ['💊','🧪','🍵','🧃','🥤','💉','🩺','🏥','❤️‍🔥','💖','💗','💓','💞','💝','❤️'], special: 'energy',
    recovery: [1, 4, 8, 32, 100] },
  // チェーン9：魔法系
  { name: '魔法',  stages: ['🪄','🔮','🧿','📿','🪬','🧲','💡','🔦','🕯️','🪔','🔆','🌟','✨','💥','🌈'] },
];

// 出力上限（stage 5 まで、6以降は出力不可）
const MAX_OUTPUT_STAGE = 5;

// ジェネレーター解放チェーン（triggerChainId の Lv8 発見 → unlockChainId のジェネレーター解放）
const UNLOCK_CHAIN = [
  { triggerChainId: 0, unlockChainId: 1 }, // 炎 Lv8 → 水
  { triggerChainId: 1, unlockChainId: 2 }, // 水 Lv8 → 植物
  { triggerChainId: 2, unlockChainId: 3 }, // 植物 Lv8 → 鉱石
  { triggerChainId: 3, unlockChainId: 4 }, // 鉱石 Lv8 → 食物
  { triggerChainId: 4, unlockChainId: 5 }, // 食物 Lv8 → 動物
  { triggerChainId: 5, unlockChainId: 6 }, // 動物 Lv8 → 宝石
  { triggerChainId: 6, unlockChainId: 7 }, // 宝石 Lv8 → 星
  { triggerChainId: 7, unlockChainId: 9 }, // 星 Lv8 → 魔法
];

// ジェネレーター定義（10種類、最初は1種類のみ解放）
// chainId: どのチェーンからアイテムを出すか
const GENERATORS = [
  { id: 0, emoji: '🏭', name: 'ファクトリー', chainId: 0, unlocked: true  },
  { id: 1, emoji: '🌊', name: 'ウォーター',   chainId: 1, unlocked: false },
  { id: 2, emoji: '🌱', name: 'ガーデン',     chainId: 2, unlocked: false },
  { id: 3, emoji: '⛏️', name: 'マイン',       chainId: 3, unlocked: false },
  { id: 4, emoji: '🍎', name: 'ファーム',     chainId: 4, unlocked: false },
  { id: 5, emoji: '🐾', name: 'アニマル',     chainId: 5, unlocked: false },
  { id: 6, emoji: '💎', name: 'トレジャー',   chainId: 6, unlocked: false },
  { id: 7, emoji: '🔭', name: 'オブザーバ',   chainId: 7, unlocked: false },
  { id: 8, emoji: '❤️', name: 'ヒーラー',     chainId: 8, unlocked: false }, // 無効化
  { id: 9, emoji: '🧙', name: 'ウィザード',   chainId: 9, unlocked: false },
];

// パワーアップ段階ごとの設定
// powerLevel: 0=通常, 1〜4=パワーアップ
const POWER_CONFIG = [
  { startStage: 1, costMult: 1  },
  { startStage: 2, costMult: 2  },
  { startStage: 4, costMult: 4  },
  { startStage: 5, costMult: 8  },
  { startStage: 6, costMult: 16 }, // 6番目以降は出力不可なので実質使用不可
];

// ステージ別体力消耗（1始まり）
const ENERGY_COST = [1, 2, 4, 8, 16];

// ========================================
// ゲーム状態
// ========================================
const COLS = 7;
const ROWS = 9;
const TOTAL_CELLS = COLS * ROWS;

let state = {
  board: Array(TOTAL_CELLS).fill(null), // null or { chainId, stage }
  energy: 100,
  maxEnergy: 100,
  energyTimer: 0,
  coin: 0,
  diamond: 0,
  generators: [],
  requests: [],      // 最大5件 { chainId, stage, coin }
  chainFirstFillDone: {}, // チェーンごとの初回依頼完了フラグ { chainId: bool }
  chainInitialStages: {}, // チェーンごとの完了済み初期ステージ { chainId: Set<1|2|3> }
  recentlyCompletedStages: new Set(), // 直前の依頼完了で使ったステージ（次の補充で除外）
  permanentlyExcluded: new Set(),    // 二度と出さない依頼 "chainId-stage" 形式（Lv4-9完了済み）
  selectedCell: null,
  pendingUse: null,
  // 発見済みアイテム管理: discovered[chainId][stage] = true
  discovered: {},
  requestCompletedTotal: 0, // 累計依頼完了数（10回ごとに体力+25）
  shop: {
    lastFreeEnergy:    0, // 無料体力の最終取得時刻（ms）
    lastCoinEnergy:    0, // コイン購入の最終時刻
    lastDiamondEnergy: 0, // ダイヤ購入の最終時刻
  },
};

let catalogCurrentChain = 0;

// ========================================
// 初期化
// ========================================
function initGame() {
  // ボードをリセット
  state.board = Array(TOTAL_CELLS).fill(null);

  // ジェネレーター状態初期化
  state.generators = GENERATORS.map(g => ({
    ...g,
    powerLevel: 0,         // パワーアップ段階（現在値）
    maxPowerLevel: 0,      // 過去最高Lv（DOWNしても下がらない）
    everLeveledUp: false,  // 一度でもLvアップ（マージ or UP）した履歴
    downgraded: false,     // DOWNされた後まだ元のLvに戻っていない状態
    originalPowerLevel: 0, // DOWN前のLv（複数回DOWNしても元Lvまで追跡）
  }));

  // 解放済みジェネレーターをボードに配置
  state.generators.filter(g => g.unlocked).forEach(gen => {
    const emptyIdx = state.board.findIndex(c => c === null);
    if (emptyIdx !== -1) {
      state.board[emptyIdx] = { isGenerator: true, genId: gen.id };
    }
  });

  // 発見済みアイテム初期化
  state.discovered = {};
  CHAINS.forEach((_, i) => { state.discovered[i] = {}; });

  // 体力回復タイマー
  state.energyTimer = 30;

  // 累計依頼・ショップリセット
  state.requestCompletedTotal = 0;
  state.shop = { lastFreeEnergy: 0, lastCoinEnergy: 0, lastDiamondEnergy: 0 };
  state.chainInitialStages = {};
  state.recentlyCompletedStages = new Set();
  state.permanentlyExcluded = new Set();

  // リクエスト初期化
  state.requests = [];
  fillRequests();

  renderAll();
  startEnergyTimer();
}

// ========================================
// レンダリング
// ========================================
function renderAll() {
  renderBoard();
  renderGenerators();
  renderHeader();
  renderRequest();
}

// ドラッグ状態管理
let drag = {
  active: false,
  fromIdx: null,
  ghost: null,      // ドラッグ中の幽霊要素
  tapHandled: false, // endDragでタップ処理済みフラグ（click二重発火防止）
};

function renderBoard() {
  const board = document.getElementById('board');
  board.innerHTML = '';

  for (let i = 0; i < TOTAL_CELLS; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.index = i;

    const item = state.board[i];
    if (item) {
      cell.classList.add('has-item');

      if (item.isGenerator) {
        // ジェネレータータイル
        const gen = state.generators.find(g => g.id === item.genId);
        cell.classList.add('has-generator');
        cell.innerHTML = `
          <span class="item-emoji">${gen.emoji}</span>
          <span class="item-stage">Lv${gen.powerLevel + 1}</span>
        `;
        // マージ可能ハイライト（同種ジェネレーター）
        if (state.selectedCell !== null && state.selectedCell !== i) {
          const sel = state.board[state.selectedCell];
          if (sel && sel.isGenerator && sel.genId === item.genId) {
            cell.classList.add('merge-target');
          }
        }
        if (i === state.selectedCell) cell.classList.add('selected');
      } else {
        // 通常アイテム
        const chain = CHAINS[item.chainId];
        const emoji = chain.stages[item.stage - 1] || '❓';
        cell.innerHTML = `
          <span class="item-emoji">${emoji}</span>
          <span class="item-stage">${item.stage}</span>
        `;
        if (i === state.selectedCell) cell.classList.add('selected');
        // マージ可能ハイライト
        if (state.selectedCell !== null && state.selectedCell !== i) {
          const sel = state.board[state.selectedCell];
          if (sel && !sel.isGenerator && sel.chainId === item.chainId && sel.stage === item.stage) {
            cell.classList.add('merge-target');
          }
        }
      }

      // ドラッグ開始（マウス）
      cell.addEventListener('mousedown', (e) => startDrag(e, i));
      // ドラッグ開始（タッチ）
      cell.addEventListener('touchstart', (e) => startDragTouch(e, i), { passive: false });
    }

    cell.addEventListener('click', () => onCellClick(i));
    board.appendChild(cell);
  }
}

// ========================================
// ドラッグ＆ドロップ
// ========================================
function startDrag(e, fromIdx) {
  if (!state.board[fromIdx]) return;
  e.preventDefault();
  drag.active = true;
  drag.fromIdx = fromIdx;
  drag.tapHandled = false;
  createGhost(e.clientX, e.clientY, fromIdx);

  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
}

function startDragTouch(e, fromIdx) {
  if (!state.board[fromIdx]) return;
  e.preventDefault();
  drag.active = true;
  drag.fromIdx = fromIdx;
  drag.tapHandled = false;
  const t = e.touches[0];
  createGhost(t.clientX, t.clientY, fromIdx);

  document.addEventListener('touchmove', onDragMoveTouch, { passive: false });
  document.addEventListener('touchend', onDragEndTouch);
}

function createGhost(x, y, fromIdx) {
  const item = state.board[fromIdx];
  let emoji;
  if (item.isGenerator) {
    const gen = state.generators.find(g => g.id === item.genId);
    emoji = gen.emoji;
  } else {
    const chain = CHAINS[item.chainId];
    emoji = chain.stages[item.stage - 1] || '❓';
  }

  const ghost = document.createElement('div');
  ghost.id = 'drag-ghost';
  ghost.textContent = emoji;
  ghost.style.cssText = `
    position:fixed; pointer-events:none; z-index:999;
    font-size:36px; opacity:0.85;
    transform:translate(-50%,-50%);
    left:${x}px; top:${y}px;
  `;
  document.body.appendChild(ghost);
  drag.ghost = ghost;
}

function onDragMove(e) {
  if (!drag.ghost) return;
  drag.ghost.style.left = e.clientX + 'px';
  drag.ghost.style.top  = e.clientY + 'px';
  highlightDropTarget(e.clientX, e.clientY);
}

function onDragMoveTouch(e) {
  e.preventDefault();
  if (!drag.ghost) return;
  const t = e.touches[0];
  drag.ghost.style.left = t.clientX + 'px';
  drag.ghost.style.top  = t.clientY + 'px';
  highlightDropTarget(t.clientX, t.clientY);
}

function onDragEnd(e) {
  endDrag(e.clientX, e.clientY);
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup', onDragEnd);
}

function onDragEndTouch(e) {
  const t = e.changedTouches[0];
  endDrag(t.clientX, t.clientY);
  document.removeEventListener('touchmove', onDragMoveTouch);
  document.removeEventListener('touchend', onDragEndTouch);
}

function endDrag(x, y) {
  if (drag.ghost) { drag.ghost.remove(); drag.ghost = null; }
  if (!drag.active) return;

  const toIdx = getCellIndexAt(x, y);
  const fromIdx = drag.fromIdx;

  drag.active = false;
  drag.fromIdx = null;
  document.querySelectorAll('.cell').forEach(c => c.classList.remove('drop-over'));

  if (toIdx !== null && toIdx !== fromIdx) {
    // 別セルへのドロップ
    dropItem(fromIdx, toIdx);
  } else {
    // タップ（同一セル）→ ジェネレーターはここで直接処理
    // touchstartのpreventDefault後はclickイベントが発火しないため
    const item = state.board[fromIdx];
    if (item && item.isGenerator) {
      drag.tapHandled = true; // clickイベントでの二重処理を防ぐ
      onGeneratorClick(item.genId);
      return;
    }
    renderBoard();
  }
}

function highlightDropTarget(x, y) {
  document.querySelectorAll('.cell').forEach(c => c.classList.remove('drop-over'));
  const idx = getCellIndexAt(x, y);
  if (idx !== null && idx !== drag.fromIdx) {
    const cells = document.querySelectorAll('.cell');
    cells[idx]?.classList.add('drop-over');
  }
}

function getCellIndexAt(x, y) {
  const cells = document.querySelectorAll('.cell');
  for (const cell of cells) {
    const rect = cell.getBoundingClientRect();
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      return parseInt(cell.dataset.index);
    }
  }
  return null;
}

function dropItem(fromIdx, toIdx) {
  const fromItem = state.board[fromIdx];
  const toItem   = state.board[toIdx];

  if (!fromItem) return;

  if (!toItem) {
    // 空きセルに移動
    state.board[toIdx]   = fromItem;
    state.board[fromIdx] = null;
  } else if (fromItem.isGenerator && toItem.isGenerator && fromItem.genId === toItem.genId) {
    // 同種ジェネレーター → マージでLvアップ
    mergeGenerators(fromIdx, toIdx);
    return;
  } else if (!fromItem.isGenerator && !toItem.isGenerator &&
             toItem.chainId === fromItem.chainId && toItem.stage === fromItem.stage) {
    // 同種・同段階アイテム → マージ
    state.selectedCell = fromIdx;
    mergeItems(fromIdx, toIdx);
    return;
  } else {
    // 異種 → 入れ替え
    state.board[toIdx]   = fromItem;
    state.board[fromIdx] = toItem;
  }

  state.selectedCell = null;
  renderAll();
}

// ========================================
// ジェネレーターマージ処理（Lvアップ）
// ========================================
function mergeGenerators(fromIdx, toIdx) {
  const item = state.board[fromIdx];
  const gen = state.generators.find(g => g.id === item.genId);
  if (!gen || gen.powerLevel >= 4) {
    showToast('最大レベルです');
    state.selectedCell = null;
    renderAll();
    return;
  }
  gen.powerLevel++;
  gen.maxPowerLevel = Math.max(gen.maxPowerLevel, gen.powerLevel);
  gen.everLeveledUp = true;
  gen.downgraded = false;
  state.board[fromIdx] = null;
  state.selectedCell = null;
  showToast(`${gen.emoji} ${gen.name} Lv${gen.powerLevel + 1} にパワーアップ！`);
  // 体力ボーナス
  if (gen.powerLevel === 4) addEnergy(100, '最大レベル達成ボーナス！');
  else addEnergy(25, 'Lvアップボーナス！');

  setTimeout(() => {
    const cells = document.querySelectorAll('.cell');
    cells[toIdx]?.classList.add('merge-pop');
    setTimeout(() => cells[toIdx]?.classList.remove('merge-pop'), 300);
  }, 10);

  renderAll();
}


function renderGenerators() {
  const container = document.getElementById('generators');
  container.innerHTML = '';

  state.generators.filter(g => g.unlocked && g.id !== 8).forEach(gen => {
    const canDown = gen.powerLevel > 0;
    // UPボタンはDOWNした後のみ表示（通常のLvアップはタイルマージのみ）
    const canUp = gen.downgraded && canGeneratorLevelUp(gen);

    if (!canDown && !canUp) return;

    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:3px;';

    // ジェネレーター名ラベル
    const label = document.createElement('div');
    label.style.cssText = 'font-size:9px;color:#aaa;text-align:center;white-space:nowrap;';
    label.textContent = `${gen.emoji} Lv${gen.powerLevel + 1}`;
    wrap.appendChild(label);

    // UPボタン（DOWN後のみ表示）
    if (canUp) {
      const upBtn = document.createElement('button');
      upBtn.textContent = '▲ UP';
      upBtn.style.cssText = `
        font-size:9px; padding:2px 6px; background:#2a3a6a; border:1px solid #f1c40f;
        border-radius:4px; color:#f1c40f; cursor:pointer; width:60px;
      `;
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onGeneratorLevelUp(gen.id);
      });
      wrap.appendChild(upBtn);
    }

    // DOWNボタン
    if (canDown) {
      const downBtn = document.createElement('button');
      downBtn.textContent = '▼ DOWN';
      downBtn.style.cssText = `
        font-size:9px; padding:2px 6px; background:#333; border:1px solid #666;
        border-radius:4px; color:#aaa; cursor:pointer; width:60px;
      `;
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onGeneratorLevelDown(gen.id);
      });
      wrap.appendChild(downBtn);
    }

    container.appendChild(wrap);
  });
}

function renderHeader() {
  document.getElementById('energy-text').textContent = `${Math.floor(state.energy)}`;
  document.getElementById('coin-display').textContent = `💰 ${state.coin}`;
  document.getElementById('diamond-display').textContent = `💎 ${state.diamond}`;
}

// ========================================
// セルクリック処理
// ========================================
function onCellClick(index) {
  const item = state.board[index];

  // 何もない場合
  if (!item) {
    state.selectedCell = null;
    renderBoard();
    return;
  }

  // ジェネレータータイル → タップでアイテム生成
  if (item.isGenerator) {
    // endDragで既に処理済みの場合はスキップ（デスクトップのclick二重発火防止）
    if (drag.tapHandled) {
      drag.tapHandled = false;
      return;
    }
    // 選択状態をリセットしてアイテム生成
    state.selectedCell = null;
    onGeneratorClick(item.genId);
    return;
  }

  const chain = CHAINS[item.chainId];

  // 選択中のセルがある場合
  if (state.selectedCell !== null && state.selectedCell !== index) {
    const selItem = state.board[state.selectedCell];
    if (selItem && selItem.chainId === item.chainId && selItem.stage === item.stage) {
      // マージ実行
      mergeItems(state.selectedCell, index);
      return;
    }
    // 別アイテムを選択
    state.selectedCell = index;
    renderBoard();
    return;
  }

  // 同じセルを2回タップ
  if (state.selectedCell === index) {
    // 体力回復アイテムは2回タップで使用確認
    if (chain.special === 'energy') {
      showUseModal(index);
      return;
    }
    // それ以外は選択解除
    state.selectedCell = null;
    renderBoard();
    return;
  }

  // 新規選択
  state.selectedCell = index;
  renderBoard();
}

// ========================================
// マージ処理
// ========================================
function mergeItems(fromIdx, toIdx) {
  const item = state.board[fromIdx];
  const nextStage = item.stage + 1;

  if (nextStage > 15) {
    // 最大段階
    state.selectedCell = null;
    renderBoard();
    return;
  }

  // マージ後のアイテムを配置
  state.board[toIdx] = { chainId: item.chainId, stage: nextStage };
  state.board[fromIdx] = null;
  state.selectedCell = null;
  discoverItem(item.chainId, nextStage);

  // マージ演出
  setTimeout(() => {
    const cells = document.querySelectorAll('.cell');
    cells[toIdx].classList.add('merge-pop');
    setTimeout(() => cells[toIdx].classList.remove('merge-pop'), 300);
  }, 10);

  // リクエスト完了チェック
  checkRequestComplete();

  renderAll();
}

// ========================================
// ジェネレーターレベルアップ条件チェック
// ========================================

// 各レベルに必要なマージアイテムのステージ（いずれかのチェーンで発見済みが条件）
const GEN_LEVELUP_STAGE = [4, 8, 12, 16]; // Lv1→2, Lv2→3, Lv3→4, Lv4→5

function canGeneratorLevelUp(gen) {
  if (gen.powerLevel >= 4) return false;

  // 自チェーンで該当ステージを発見済みであること
  const requiredStage = GEN_LEVELUP_STAGE[gen.powerLevel];
  const chainDisc = state.discovered[gen.chainId] || {};
  if (!chainDisc[requiredStage]) return false;

  return true;
}

// ========================================
// ジェネレーターレベルアップ・ダウン
// ========================================
function onGeneratorLevelUp(genId) {
  const gen = state.generators.find(g => g.id === genId);
  if (!gen) return;
  if (!canGeneratorLevelUp(gen)) {
    showToast('レベルアップ条件を満たしていません');
    return;
  }

  if (!gen.everLeveledUp) {
    // 未Lvアップ: マージ用タイルをもう1枚ボードに出現（自動出現の補完）
    const tilesOnBoard = state.board.filter(c => c?.isGenerator && c.genId === genId).length;
    if (tilesOnBoard < 2) {
      const emptyIdx = state.board.findIndex(c => c === null);
      if (emptyIdx === -1) {
        showToast('ボードが満杯です');
        return;
      }
      state.board[emptyIdx] = { isGenerator: true, genId };
      showToast(`${gen.emoji} ${gen.name} がボードに出現！マージしてLvアップ！`);
      renderAll();
      return;
    }
  }
  // Lvアップ済み or 2枚あり: タイル出現なし、既存タイルを直接Lvアップ
  const giveBonus = !gen.downgraded;
  let kept = 0;
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i]?.isGenerator && state.board[i].genId === genId) {
      if (kept === 0) kept++;
      else state.board[i] = null;
    }
  }
  gen.powerLevel++;
  gen.maxPowerLevel = Math.max(gen.maxPowerLevel, gen.powerLevel);
  gen.everLeveledUp = true;
  // 元のLvまで戻ったら downgraded を解除
  if (gen.powerLevel >= gen.originalPowerLevel) {
    gen.downgraded = false;
    gen.originalPowerLevel = gen.powerLevel;
  }
  showToast(`${gen.emoji} ${gen.name} Lv${gen.powerLevel + 1} にレベルアップ！`);
  // 体力ボーナス（DOWNからの復帰は除外）
  if (giveBonus) {
    if (gen.powerLevel === 4) addEnergy(100, '最大レベル達成ボーナス！');
    else addEnergy(25, 'Lvアップボーナス！');
  }
  renderAll();
}

function onGeneratorLevelDown(genId) {
  const gen = state.generators.find(g => g.id === genId);
  if (!gen || gen.powerLevel <= 0) return;
  // 初回DOWNのとき元のLvを記録
  if (!gen.downgraded) gen.originalPowerLevel = gen.powerLevel;
  gen.powerLevel--;
  gen.downgraded = true;
  showToast(`${gen.name} Lv${gen.powerLevel + 1} にレベルダウン`);
  renderAll();
}

// ========================================
// ジェネレータークリック（アイテム生成）
// ========================================
function onGeneratorClick(genId) {
  const gen = state.generators.find(g => g.id === genId);
  if (!gen) return;

  const cfg = POWER_CONFIG[gen.powerLevel];
  const startStage = cfg.startStage;
  const cost = ENERGY_COST[gen.powerLevel]; // Lv1=1, Lv2=2, Lv3=4, Lv4=8, Lv5=16

  // 出力不可チェック（stage6以上）
  if (startStage > MAX_OUTPUT_STAGE) {
    showToast('出力できません（段階上限）');
    return;
  }

  // 体力チェック（テスト中は無限）
  // if (state.energy < cost) {
  //   showToast(`体力が足りません（必要: ${cost}）`);
  //   return;
  // }

  // 空きセルを探す
  const emptyIdx = state.board.findIndex(c => c === null);
  if (emptyIdx === -1) {
    showToast('ボードが満杯です');
    return;
  }

  // Lucky!判定（10%の確率でstageの1.5倍〜3倍）
  let outputStage = startStage;
  let isLucky = false;
  if (Math.random() < 0.10) {
    const mult = 1.5 + Math.random() * 1.5; // 1.5〜3.0倍
    const luckyStage = Math.min(Math.floor(startStage * mult), CHAINS[gen.chainId].stages.length);
    if (luckyStage > startStage) {
      outputStage = luckyStage;
      isLucky = true;
    }
  }

  // 体力消耗・アイテム配置
  state.energy -= cost;
  state.board[emptyIdx] = { chainId: gen.chainId, stage: outputStage };
  discoverItem(gen.chainId, outputStage);
  if (isLucky) showToast(`🍀 Lucky！ ${CHAINS[gen.chainId].stages[outputStage - 1]} ${CHAINS[gen.chainId].name} Lv${outputStage}`);

  // ジェネレータータイルから対象セルへ飛び出す演出
  const genCellIdx = state.board.findIndex((c, i) => i !== emptyIdx && c?.isGenerator && c.genId === genId);
  const emoji = CHAINS[gen.chainId].stages[outputStage - 1];
  flyItemAnimation(genCellIdx !== -1 ? genCellIdx : emptyIdx, emptyIdx, emoji);

  renderAll();
}

// アイテムが fromIdx セルから toIdx セルへ湾曲しながら飛ぶアニメーション
function flyItemAnimation(fromIdx, toIdx, emoji) {
  const cells = document.querySelectorAll('.cell');
  const fromCell = cells[fromIdx];
  const toCell   = cells[toIdx];
  if (!fromCell || !toCell) return;

  const fromRect = fromCell.getBoundingClientRect();
  const toRect   = toCell.getBoundingClientRect();

  // 始点・終点の中心座標
  const startX = fromRect.left + fromRect.width  / 2;
  const startY = fromRect.top  + fromRect.height / 2;
  const endX   = toRect.left   + toRect.width    / 2;
  const endY   = toRect.top    + toRect.height   / 2;

  // ベジェ曲線の制御点：距離に比例して上方向にアーチを張る
  const dist      = Math.sqrt((endX - startX) ** 2 + (endY - startY) ** 2);
  const arcHeight = Math.max(50, dist * 0.45);
  const cpX = (startX + endX) / 2;
  const cpY = (startY + endY) / 2 - arcHeight;

  const el = document.createElement('div');
  el.textContent = emoji;
  el.style.cssText = `
    position: fixed;
    left: 0; top: 0;
    font-size: 30px;
    line-height: 1;
    pointer-events: none;
    z-index: 100;
    opacity: 0;
    will-change: transform, opacity;
  `;
  document.body.appendChild(el);

  const DURATION = 750; // ms（ゆっくり）
  const startTime = performance.now();

  function animate(now) {
    const raw = Math.min((now - startTime) / DURATION, 1);

    // 二次ベジェ曲線で位置を計算
    const x = (1 - raw) * (1 - raw) * startX + 2 * (1 - raw) * raw * cpX + raw * raw * endX;
    const y = (1 - raw) * (1 - raw) * startY + 2 * (1 - raw) * raw * cpY + raw * raw * endY;

    // スケール：ふわっと膨らんで着地で縮む
    const scale = raw < 0.4
      ? 0.5 + raw * 2.5          // 0.5 → 1.5（膨らむ）
      : 1.5 - (raw - 0.4) * 1.2; // 1.5 → 0.9（縮む）

    // 不透明度：最初にふわっと現れ、終盤でフェードアウト
    const opacity = raw < 0.15
      ? raw / 0.15               // 0→1 フェードイン
      : raw > 0.75
        ? (1 - raw) / 0.25       // 1→0 フェードアウト
        : 1;

    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
    el.style.opacity   = opacity;

    if (raw < 1) {
      requestAnimationFrame(animate);
    } else {
      el.remove();
    }
  }

  requestAnimationFrame(animate);
}

// ========================================
// リクエスト処理
// ========================================

// ジェネレーターの最大パワーレベルを取得（そのチェーンの中で最高）
function getMaxPowerLevel(chainId) {
  const gen = state.generators.find(g => g.chainId === chainId && g.unlocked);
  return gen ? gen.powerLevel : 0;
}

// パワーレベルに対応するステージ範囲
// Lv1(0): 1〜4, Lv2(1): 4〜8, Lv3(2): 8〜12, Lv4(3): 12〜16, Lv5(4): 16〜20
// 依頼人定義（10人分、仮アイコン）
const REQUESTERS = [
  { id: 0, name: '依頼人A', emoji: '👨‍💼' },
  { id: 1, name: '依頼人B', emoji: '👩‍💼' },
  { id: 2, name: '依頼人C', emoji: '🧑‍🎨' },
  { id: 3, name: '依頼人D', emoji: '👨‍🍳' },
  { id: 4, name: '依頼人E', emoji: '👩‍🔬' },
  { id: 5, name: '依頼人F', emoji: '🧙‍♂️' },
  { id: 6, name: '依頼人G', emoji: '🧝‍♀️' },
  { id: 7, name: '依頼人H', emoji: '🧚' },
  { id: 8, name: '依頼人I', emoji: '🦸' },
  { id: 9, name: '依頼人J', emoji: '🧑‍🚀' },
];

const STAGE_RANGE = [
  [1,  4 ],
  [4,  8 ],
  [8,  12],
  [12, 16],
  [16, 20],
];

// ジェネレーター最大Lvに応じた依頼ステージのティア設定
// permanentMax: このLv以下は完了後二度と出ない
// repeatMax:    このLv以下は繰り返し可（但し直後は出ない）
const STAGE_TIER_CONFIG = [
  { permanentMin: 4, permanentMax:  8, repeatMin:  9, repeatMax: 12 }, // Tier1: gen最大Lv1-2
  { permanentMin: 9, permanentMax: 13, repeatMin: 14, repeatMax: 17 }, // Tier2: gen最大Lv3
  { permanentMin:14, permanentMax: 17, repeatMin: 18, repeatMax: 20 }, // Tier3: gen最大Lv4-5
];

function getStageTierConfig(gen) {
  const m = gen.maxPowerLevel; // 0=Lv1, 1=Lv2, 2=Lv3, 3=Lv4, 4=Lv5
  if (m <= 1) return STAGE_TIER_CONFIG[0];
  if (m === 2) return STAGE_TIER_CONFIG[1];
  return STAGE_TIER_CONFIG[2];
}

// コイン報酬計算（ステージ範囲に応じて100〜20,000）、1の位は四捨五入
function calcCoinReward(stage) {
  const ratio = (stage - 1) / 19; // stage 1〜20 を 0〜1 に正規化
  const raw = 100 + (20000 - 100) * Math.pow(ratio, 1.5);
  return Math.round(raw / 10) * 10;
}

// ランダムに1つのアイテムを生成（チェーン・ステージ）
// アイテムを1つ生成。
// ・チェーンのイントロ（Lv1-3）が未完了なら Lv1-3 の未完了ステージを生成
// ・イントロ完了済みチェーンは Lv4+ を生成
// excludeStages: 生成を禁止するstageの集合（イントロのLv重複防止）
// lv4Only: true の場合 Lv4+ のみ生成（2個目アイテム用）
function generateOneItem(excludeStages, lv4Only = false) {
  const unlocked = state.generators.filter(g => g.unlocked && g.chainId !== 8);
  if (unlocked.length === 0) return null;

  for (let attempt = 0; attempt < 60; attempt++) {
    const gen = unlocked[Math.floor(Math.random() * unlocked.length)];
    const chainIntroSet  = state.chainInitialStages[gen.chainId] || new Set();
    const chainIntroDone = chainIntroSet.size >= 3;

    if (!chainIntroDone && !lv4Only) {
      // このチェーンのイントロ未完了 → Lv1-3 の未完了ステージをピック
      const candidates = [1, 2, 3].filter(
        s => !chainIntroSet.has(s) && !excludeStages.has(s)
      );
      if (candidates.length === 0) continue;
      const stage = candidates[Math.floor(Math.random() * candidates.length)];
      return { chainId: gen.chainId, stage, isInitial: true };
    } else {
      // イントロ完了済み or 2個目 → ティア設定に基づくLv4+
      const tierCfg = getStageTierConfig(gen);
      const minS = tierCfg.permanentMin;
      const maxS = Math.min(tierCfg.repeatMax, CHAINS[gen.chainId].stages.length);
      if (minS >= maxS) continue; // チェーン長が足りなければスキップ
      const stage = Math.floor(Math.random() * (maxS - minS)) + minS;
      if (excludeStages.has(stage)) continue;
      if (state.permanentlyExcluded.has(`${gen.chainId}-${stage}`)) continue;
      return { chainId: gen.chainId, stage, isInitial: false };
    }
  }
  return null;
}

// 依頼人1人分の依頼を生成
// イントロ依頼（Lv1-3）は1アイテム固定、Lv4+ はランダムに1〜2アイテム
function generateRequesterRequest(characterId, excludeStages) {
  const firstItem = generateOneItem(excludeStages);
  if (!firstItem) return null;
  const items = [{ chainId: firstItem.chainId, stage: firstItem.stage }];
  if (!firstItem.isInitial && Math.random() < 0.5) {
    const exclude2 = new Set([...excludeStages, firstItem.stage]);
    const second = generateOneItem(exclude2, true); // 2個目はLv4+のみ
    if (second) items.push({ chainId: second.chainId, stage: second.stage });
  }
  const coin = items.reduce((sum, item) => sum + calcCoinReward(item.stage), 0);
  return { characterId, items, coin };
}

// 依頼を補充
// ・いずれかのチェーンのイントロ（Lv1-3全完了）が済んでいれば最大5人、未済なら最大3人
// ・イントロ未完了チェーンのLv1-3は重複Lv禁止、Lv4+は重複チェックなし
// ・イントロ完了済みチェーンのLv1-3残存依頼は除去
function fillRequests() {
  const MIN_SLOTS = 3;
  // いずれか1チェーンでもイントロ完了 → Lv4+モード（最大5人）
  const anyIntroDone = Object.values(state.chainInitialStages).some(s => s && s.size >= 3);
  const maxSlots = anyIntroDone ? 5 : 3;

  // イントロ完了済みチェーンのLv1-3依頼を除去（古い依頼の掃除）
  state.requests = state.requests.filter(r =>
    r.items.every(it => {
      const introSet  = state.chainInitialStages[it.chainId] || new Set();
      return it.stage >= 4 || introSet.size < 3; // Lv4+ or そのチェーンがまだイントロ中
    })
  );

  // 補充ヘルパー（extraExclude: 追加で除外するステージ集合）
  function doFill(extraExclude) {
    const usedCharIds = new Set(state.requests.map(r => r.characterId));
    const usedStages = new Set([
      ...state.requests.flatMap(r => r.items.map(it => it.stage)),
      ...extraExclude,
    ]);
    const available = REQUESTERS.filter(r => !usedCharIds.has(r.id));
    let retry = 0;
    while (state.requests.length < maxSlots && available.length > 0 && retry < 50) {
      const ci = Math.floor(Math.random() * available.length);
      const character = available[ci];
      const req = generateRequesterRequest(character.id, usedStages);
      if (!req) { retry++; continue; }
      state.requests.push(req);
      req.items.forEach(it => usedStages.add(it.stage));
      available.splice(ci, 1);
      retry = 0;
    }
  }

  // まず「直前完了ステージ除外」付きで補充
  doFill(state.recentlyCompletedStages);

  // 最低3件に満たない場合、除外を緩めて再補充
  if (state.requests.length < MIN_SLOTS) {
    doFill(new Set());
  }

  // 補充完了後にリセット（次回以降は再び候補に戻す）
  state.recentlyCompletedStages = new Set();
}

// 依頼が達成可能か確認（同じアイテムが複数要求される場合も考慮）
function requestCompletable(req) {
  const boardCopy = state.board.map(x => x);
  for (const item of req.items) {
    const idx = boardCopy.findIndex(b => b && !b.isGenerator && b.chainId === item.chainId && b.stage === item.stage);
    if (idx === -1) return false;
    boardCopy[idx] = null;
  }
  return true;
}

function checkRequestComplete() {
  renderRequest();
}

// ========================================
// 依頼レンダリング
// ========================================
function renderRequest() {
  const panel = document.getElementById('request-panel');
  panel.innerHTML = '<div id="request-label">依頼</div>';

  state.requests.forEach((req, i) => {
    const character = REQUESTERS[req.characterId];
    const completable = requestCompletable(req);

    const itemsHtml = req.items.map(item => {
      const emoji = CHAINS[item.chainId].stages[item.stage - 1] || '❓';
      return `<span class="req-item-badge">${emoji}<span class="req-item-lv">Lv${item.stage}</span></span>`;
    }).join('');

    const div = document.createElement('div');
    div.className = 'request-slot' + (completable ? ' completable' : '');
    div.innerHTML = `
      <div class="req-character">
        <span class="req-char-emoji">${character.emoji}</span>
        <span class="req-char-name">${character.name}</span>
      </div>
      <div class="req-items">${itemsHtml}</div>
      <span class="req-coin">💰${req.coin.toLocaleString()}</span>
      ${completable ? `<button class="req-complete-btn">依頼済</button>` : ''}
    `;
    if (completable) {
      div.querySelector('.req-complete-btn').addEventListener('click', e => {
        e.stopPropagation();
        completeRequest(i);
      });
    }
    panel.appendChild(div);
  });
}

function completeRequest(index) {
  const req = state.requests[index];
  if (!req) return;

  if (!requestCompletable(req)) {
    showToast('該当アイテムがありません');
    return;
  }

  // ボードからアイテムを消費（重複対応）
  const boardCopy = [...state.board];
  for (const item of req.items) {
    const idx = boardCopy.findIndex(b => b && !b.isGenerator && b.chainId === item.chainId && b.stage === item.stage);
    if (idx !== -1) {
      state.board[idx] = null;
      boardCopy[idx] = null;
    }
  }

  state.coin += req.coin;
  state.requestCompletedTotal++;
  showToast(`依頼完了！ 💰+${req.coin.toLocaleString()}`);
  if (state.requestCompletedTotal % 10 === 0) {
    addEnergy(25, `依頼${state.requestCompletedTotal}回達成ボーナス！`);
  }

  // チェーンごとのイントロ完了ステージを記録
  req.items.forEach(item => {
    state.chainFirstFillDone[item.chainId] = true;
    if (item.stage >= 1 && item.stage <= 3) {
      if (!state.chainInitialStages[item.chainId]) state.chainInitialStages[item.chainId] = new Set();
      state.chainInitialStages[item.chainId].add(item.stage);
    }
    // 直前に完了したステージとして記録（次の補充で除外）
    state.recentlyCompletedStages.add(item.stage);
    // ティアのpermanent範囲なら完了後二度と出さない
    if (item.stage >= 4) {
      const gen = state.generators.find(g => g.chainId === item.chainId && g.unlocked);
      if (gen) {
        const tierCfg = getStageTierConfig(gen);
        if (item.stage >= tierCfg.permanentMin && item.stage <= tierCfg.permanentMax) {
          state.permanentlyExcluded.add(`${item.chainId}-${item.stage}`);
        }
      }
    }
  });

  state.requests.splice(index, 1);
  fillRequests();
  renderAll();
}

// ========================================
// 体力回復アイテム使用
// ========================================
function showUseModal(cellIndex) {
  const item = state.board[cellIndex];
  const chain = CHAINS[item.chainId];
  const recovery = chain.recovery[item.stage - 1];
  const emoji = chain.stages[item.stage - 1];

  state.pendingUse = { cellIndex };

  document.getElementById('use-item-icon').textContent = emoji;
  document.getElementById('use-item-name').textContent = `${chain.name} Lv${item.stage}`;
  document.getElementById('use-item-desc').textContent = `体力を ${recovery} 回復します`;
  document.getElementById('use-modal').classList.remove('hidden');
}

document.getElementById('use-btn').addEventListener('click', () => {
  if (!state.pendingUse) return;
  const { cellIndex } = state.pendingUse;
  const item = state.board[cellIndex];
  const chain = CHAINS[item.chainId];
  const recovery = chain.recovery[item.stage - 1];

  state.energy += recovery;
  state.board[cellIndex] = null;
  state.pendingUse = null;
  state.selectedCell = null;

  document.getElementById('use-modal').classList.add('hidden');
  showToast(`体力 +${recovery}！`);
  renderAll();
});

document.getElementById('cancel-btn').addEventListener('click', () => {
  state.pendingUse = null;
  state.selectedCell = null;
  document.getElementById('use-modal').classList.add('hidden');
  renderBoard();
});

// ========================================
// 体力回復タイマー
// ========================================
function startEnergyTimer() {
  setInterval(() => {
    if (state.energy < state.maxEnergy) {
      state.energyTimer--;
      if (state.energyTimer <= 0) {
        state.energy = Math.min(state.maxEnergy, state.energy + 1);
        state.energyTimer = 30;
        renderHeader();
      }
      document.getElementById('energy-timer').textContent = `${state.energyTimer}s`;
    } else {
      document.getElementById('energy-timer').textContent = 'MAX';
    }
  }, 1000);
}

// ========================================
// アイテム発見処理
// ========================================
function discoverItem(chainId, stage) {
  if (state.discovered[chainId][stage]) return; // 既発見
  state.discovered[chainId][stage] = true;
  state.diamond += 1;
  const chain = CHAINS[chainId];
  const emoji = chain.stages[stage - 1];
  showToast(`新発見！ ${emoji} ${chain.name} Lv${stage}  💎+1`);
  renderHeader();

  // Lv8発見で次のジェネレーターを解放（UNLOCK_CHAINに基づく）
  if (stage >= 8) {
    const unlock = UNLOCK_CHAIN.find(u => u.triggerChainId === chainId);
    if (unlock) {
      const nextGen = state.generators.find(g => g.chainId === unlock.unlockChainId);
      if (nextGen && !nextGen.unlocked) {
        nextGen.unlocked = true;
        // ボードにジェネレータータイルを配置
        const emptyIdx = state.board.findIndex(c => c === null);
        if (emptyIdx !== -1) {
          state.board[emptyIdx] = { isGenerator: true, genId: nextGen.id };
        }
        showToast(`${nextGen.emoji} ${nextGen.name}ジェネレーター解放！`);
        // 既存の依頼はそのまま、空きスロットだけ補充
        fillRequests();
      }
    }
  }

  // ジェネレーターLvアップ条件達成 → 対象ジェネレーターのタイルを自動出現
  state.generators.filter(g => g.unlocked && g.chainId === chainId).forEach(gen => {
    const reqStage = GEN_LEVELUP_STAGE[gen.powerLevel];
    if (stage === reqStage && canGeneratorLevelUp(gen)) {
      const tilesOnBoard = state.board.filter(c => c?.isGenerator && c.genId === gen.id).length;
      if (tilesOnBoard < 2) {
        const emptyIdx = state.board.findIndex(c => c === null);
        if (emptyIdx !== -1) {
          state.board[emptyIdx] = { isGenerator: true, genId: gen.id };
          showToast(`${gen.emoji} ${gen.name} がボードに出現！マージしてLvアップ！`);
        }
      }
    }
  });

  // UPボタン・依頼の更新
  renderGenerators();
  fillRequests();
}

// ========================================
// 図鑑レンダリング
// ========================================
function renderCatalog() {
  // タブ
  const tabsEl = document.getElementById('catalog-gen-tabs');
  tabsEl.innerHTML = '';
  CHAINS.forEach((chain, i) => {
    const tab = document.createElement('div');
    tab.className = 'catalog-tab' + (i === catalogCurrentChain ? ' active' : '');
    tab.textContent = chain.name;
    tab.addEventListener('click', () => {
      catalogCurrentChain = i;
      renderCatalog();
    });
    tabsEl.appendChild(tab);
  });

  // アイテム一覧
  const listEl = document.getElementById('catalog-list');
  listEl.innerHTML = '';
  const chain = CHAINS[catalogCurrentChain];

  chain.stages.forEach((emoji, idx) => {
    const stage = idx + 1;
    const found = state.discovered[catalogCurrentChain]?.[stage];
    const div = document.createElement('div');
    div.className = 'catalog-item ' + (found ? 'discovered' : 'undiscovered');
    div.innerHTML = `
      <span class="catalog-emoji">${emoji || '?'}</span>
      <span class="catalog-stage">Lv${stage}</span>
      <span class="catalog-name">${found ? chain.name + ' Lv' + stage : '???'}</span>
    `;
    listEl.appendChild(div);
  });
}

// ========================================
// 体力加算ヘルパー
// ========================================
function addEnergy(amount, reason) {
  state.energy += amount;
  showToast(`⚡ +${amount} ${reason}`);
  renderHeader();
}

// 24時間残り時間を返す（null = 取得可能）
const SHOP_COOLDOWN = 24 * 60 * 60 * 1000;
function shopRemaining(lastTs) {
  const rem = SHOP_COOLDOWN - (Date.now() - lastTs);
  if (rem <= 0) return null;
  const h = Math.floor(rem / 3600000);
  const m = Math.floor((rem % 3600000) / 60000);
  return `${h}時間${m}分`;
}

// ========================================
// トースト通知
// ========================================
function showToast(msg) {
  const el = document.createElement('div');
  el.textContent = msg;
  el.style.cssText = `
    position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%);
    background: rgba(0,0,0,0.8); color: #fff; padding: 8px 18px;
    border-radius: 20px; font-size: 14px; z-index: 100;
    pointer-events: none; white-space: nowrap;
  `;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
}

// ========================================
// 図鑑ボタン
// ========================================
document.getElementById('catalog-btn').addEventListener('click', () => {
  catalogCurrentChain = 0;
  renderCatalog();
  document.getElementById('catalog-screen').classList.remove('hidden');
});

document.getElementById('catalog-close').addEventListener('click', () => {
  document.getElementById('catalog-screen').classList.add('hidden');
});

// ========================================
// ショップ
// ========================================
function renderShop() {
  const list = document.getElementById('shop-list');
  list.innerHTML = '';

  const items = [
    {
      icon: '⚡',
      title: '無料 体力回復',
      detail: '体力 +25',
      badge: '無料',
      badgeClass: 'badge-free',
      remaining: () => shopRemaining(state.shop.lastFreeEnergy),
      canBuy: () => !shopRemaining(state.shop.lastFreeEnergy),
      btnLabel: '無料でもらう',
      action() {
        state.shop.lastFreeEnergy = Date.now();
        addEnergy(25, '無料体力ゲット！');
        renderShop();
      },
    },
    {
      icon: '⚡',
      title: '体力大回復',
      detail: '体力 +100',
      badge: '💰 10,000',
      badgeClass: 'badge-coin',
      remaining: () => shopRemaining(state.shop.lastCoinEnergy),
      canBuy: () => !shopRemaining(state.shop.lastCoinEnergy) && state.coin >= 10000,
      btnLabel: '💰 10,000で購入',
      action() {
        if (state.coin < 10000) { showToast('コインが足りません'); return; }
        state.shop.lastCoinEnergy = Date.now();
        state.coin -= 10000;
        addEnergy(100, 'コイン購入 体力+100！');
        renderShop();
        renderHeader();
      },
    },
    {
      icon: '⚡',
      title: '体力大回復',
      detail: '体力 +100',
      badge: '💎 10',
      badgeClass: 'badge-diamond',
      remaining: () => shopRemaining(state.shop.lastDiamondEnergy),
      canBuy: () => !shopRemaining(state.shop.lastDiamondEnergy) && state.diamond >= 10,
      btnLabel: '💎 10で購入',
      action() {
        if (state.diamond < 10) { showToast('ダイヤが足りません'); return; }
        state.shop.lastDiamondEnergy = Date.now();
        state.diamond -= 10;
        addEnergy(100, 'ダイヤ購入 体力+100！');
        renderShop();
        renderHeader();
      },
    },
  ];

  items.forEach(item => {
    const rem = item.remaining();
    const ok  = item.canBuy();
    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `
      <div class="shop-item-left">
        <span class="shop-item-icon">${item.icon}</span>
        <div class="shop-item-info">
          <div class="shop-item-title">${item.title}</div>
          <div class="shop-item-detail">${item.detail}</div>
        </div>
      </div>
      <div class="shop-item-right">
        <span class="shop-badge ${item.badgeClass}">${item.badge}</span>
        ${rem ? `<div class="shop-timer">⏳ ${rem}</div>` : ''}
        <button class="shop-btn${ok ? '' : ' shop-btn-disabled'}">${ok ? item.btnLabel : (rem ? 'クールダウン中' : item.btnLabel)}</button>
      </div>
    `;
    if (ok) card.querySelector('.shop-btn').addEventListener('click', () => item.action());
    list.appendChild(card);
  });
}

// ショップ表示中タイマー（残り時間更新）
let shopTimerInterval = null;

document.getElementById('shop-btn').addEventListener('click', () => {
  renderShop();
  document.getElementById('shop-screen').classList.remove('hidden');
  shopTimerInterval = setInterval(renderShop, 60000); // 1分ごと更新
});

document.getElementById('shop-close').addEventListener('click', () => {
  document.getElementById('shop-screen').classList.add('hidden');
  clearInterval(shopTimerInterval);
  shopTimerInterval = null;
});

// ========================================
// イベントマップ① - メモ帳チュートリアル
// ========================================

const EVENT_CHAIN = {
  name: 'メモ帳',
  stages: ['📝','📓','📔','📒','📕','📗','📘','📙'],
};

const EVENT_COLS = 7;
const EVENT_ROWS = 9;
const EVENT_TOTAL = EVENT_COLS * EVENT_ROWS;

function buildFogSet() {
  const fog = new Set();
  for (let i = 0; i < 35; i++) fog.add(i);
  for (let row = 5; row <= 7; row++) {
    [0, 1, 5, 6].forEach(col => fog.add(row * 7 + col));
  }
  for (let i = 56; i < 63; i++) fog.add(i);
  return fog;
}
const EVENT_FOG_CELLS = buildFogSet();

// ========================================
// チュートリアルステップ定義
// type: 'blocking_msg' → オーバーレイ表示・タップで次へ
//       'gen_focus'    → ジェネレーターのみ操作可（2回タップで自動進行）
//       'merge_focus'  → 2個のLv1アイテムのみ操作可（マージで自動進行）
// ========================================
const TUTORIAL_STEPS = [
  { type: 'blocking_msg', text: 'ようこそ！\nここが貴方のオフィスです' },
  { type: 'blocking_msg', text: 'あなたは、\n新米の探偵です' },
  { type: 'blocking_msg', text: '依頼を解決してください' },
  { type: 'gen_focus',    text: 'まずは、メモ帳を\nタップしてみてください' },
  { type: 'merge_focus',  text: '新しいメモ帳が出ましたね？\nそのメモ帳を重ねてみてください' },
  { type: 'blocking_msg', text: 'メモ帳が重なり\n新しいアイテムが出てきましたね' },
  { type: 'blocking_msg', text: 'これをマージと言います' },
  { type: 'blocking_msg', text: 'あなたは、マージを繰り返し、\n依頼を解決していかなければいけません' },
  { type: 'blocking_msg', text: 'それでは、はじめましょう！' },
];

let eventState = {
  board: Array(EVENT_TOTAL).fill(null),
  selectedCell: null,
  tutorialStep: 0,    // TUTORIAL_STEPS.length に達したら完了
  tutorialGenTaps: 0, // gen_focusフェーズのタップカウント
};

let evDrag = {
  active: false,
  fromIdx: null,
  ghost: null,
  tapHandled: false,
};

function initEventMap() {
  eventState.board = Array(EVENT_TOTAL).fill(null);
  eventState.selectedCell = null;
  eventState.tutorialStep = 0;
  eventState.tutorialGenTaps = 0;

  EVENT_FOG_CELLS.forEach(i => {
    eventState.board[i] = { isFog: true };
  });

  const genIdx = eventState.board.findIndex(c => c === null);
  if (genIdx !== -1) {
    eventState.board[genIdx] = { isEventGen: true };
  }
}

// ========================================
// チュートリアル制御
// ========================================
function isTutorialComplete() {
  return eventState.tutorialStep >= TUTORIAL_STEPS.length;
}

function currentTutStep() {
  return isTutorialComplete() ? null : TUTORIAL_STEPS[eventState.tutorialStep];
}

function advanceTutorial() {
  eventState.tutorialStep++;
  renderTutorialPanel();
  renderEventBoard();
}

function renderTutorialPanel() {
  const overlay = document.getElementById('tutorial-overlay');
  const panel   = document.getElementById('tutorial-panel');
  const msgEl   = document.getElementById('tutorial-msg-text');
  const hintEl  = document.getElementById('tutorial-tap-hint');
  if (!overlay || !panel) return;

  if (isTutorialComplete()) {
    overlay.classList.add('hidden');
    panel.classList.add('hidden');
    return;
  }

  const step = currentTutStep();
  panel.classList.remove('hidden');
  msgEl.textContent = step.text;

  if (step.type === 'blocking_msg') {
    overlay.classList.remove('hidden');
    hintEl.style.display = '';
  } else {
    // gen_focus / merge_focus: ヒントバーのみ表示、盤面は操作可
    overlay.classList.add('hidden');
    hintEl.style.display = 'none';
  }
}

function onTutorialTap() {
  const step = currentTutStep();
  if (!step || step.type !== 'blocking_msg') return;
  advanceTutorial();
}

// ========================================
// イベントボード描画
// ========================================
function renderEventBoard() {
  const board = document.getElementById('event-board');
  if (!board) return;
  board.innerHTML = '';

  const step = currentTutStep();

  for (let i = 0; i < EVENT_TOTAL; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.index = i;

    const item = eventState.board[i];

    if (item) {
      if (item.isFog) {
        cell.classList.add('fog');
        cell.innerHTML = '<span class="fog-icon">🌫️</span>';

      } else if (item.isEventGen) {
        cell.classList.add('has-item', 'has-generator');
        cell.innerHTML = `
          <span class="item-emoji">📓</span>
          <span class="item-stage">Lv1</span>
        `;
        // チュートリアルの見た目
        if (step) {
          if (step.type === 'gen_focus') cell.classList.add('tutorial-spotlight');
          else                          cell.classList.add('tutorial-dim');
        }
        cell.addEventListener('touchstart', (e) => {
          e.preventDefault();
          evDrag.tapHandled = true;
          onEventGenTap();
        }, { passive: false });
        cell.addEventListener('mousedown', (e) => startEvDrag(e, i));

      } else {
        // 通常マージアイテム
        cell.classList.add('has-item');
        const emoji = EVENT_CHAIN.stages[item.stage - 1] || '❓';
        cell.innerHTML = `
          <span class="item-emoji">${emoji}</span>
          <span class="item-stage">${item.stage}</span>
        `;
        if (i === eventState.selectedCell) cell.classList.add('selected');
        if (eventState.selectedCell !== null && eventState.selectedCell !== i) {
          const sel = eventState.board[eventState.selectedCell];
          if (sel && !sel.isFog && !sel.isEventGen && sel.stage === item.stage) {
            cell.classList.add('merge-target');
          }
        }
        // チュートリアルの見た目
        if (step) {
          if (step.type === 'merge_focus') cell.classList.add('tutorial-spotlight');
          else                            cell.classList.add('tutorial-dim');
        }
        cell.addEventListener('mousedown', (e) => startEvDrag(e, i));
        cell.addEventListener('touchstart', (e) => startEvDragTouch(e, i), { passive: false });
      }
    }

    cell.addEventListener('click', () => onEventCellClick(i));
    board.appendChild(cell);
  }
}

// ========================================
// イベントヘッダー・依頼描画
// ========================================
function renderEventHeader() {
  const el = document.getElementById('ev-energy');
  if (el) el.textContent = `⚡${Math.floor(state.energy)}`;
  const ec = document.getElementById('ev-coin');
  if (ec) ec.textContent = `💰${state.coin}`;
  const ed = document.getElementById('ev-diamond');
  if (ed) ed.textContent = `💎${state.diamond}`;
}

function renderEventRequest() {
  const panel = document.getElementById('event-req-panel');
  if (!panel) return;
  panel.innerHTML = '';

  state.requests.forEach((req, i) => {
    const character = REQUESTERS[req.characterId];
    const completable = requestCompletable(req);

    const itemsHtml = req.items.map(item => {
      const emoji = CHAINS[item.chainId].stages[item.stage - 1] || '❓';
      return `<span class="req-item-badge">${emoji}<span class="req-item-lv">Lv${item.stage}</span></span>`;
    }).join('');

    const div = document.createElement('div');
    div.className = 'request-slot' + (completable ? ' completable' : '');
    div.innerHTML = `
      <div class="req-character">
        <span class="req-char-emoji">${character.emoji}</span>
        <span class="req-char-name">${character.name}</span>
      </div>
      <div class="req-items">${itemsHtml}</div>
      <span class="req-coin">💰${req.coin.toLocaleString()}</span>
      ${completable ? `<button class="req-complete-btn">依頼済</button>` : ''}
    `;
    if (completable) {
      div.querySelector('.req-complete-btn').addEventListener('click', e => {
        e.stopPropagation();
        completeRequest(i);
        renderEventRequest();
        renderEventHeader();
      });
    }
    panel.appendChild(div);
  });
}

// ========================================
// ジェネレータータップ
// ========================================
function onEventGenTap() {
  const step = currentTutStep();

  // チュートリアル中: gen_focusフェーズのみ許可
  if (step && step.type !== 'gen_focus') return;
  if (step && eventState.tutorialGenTaps >= 2) return;

  if (state.energy < 1) { showToast('体力が足りません'); return; }
  const emptyIdx = eventState.board.findIndex(c => c === null);
  if (emptyIdx === -1) { showToast('ボードが満杯です'); return; }

  state.energy -= 1;
  eventState.board[emptyIdx] = { stage: 1 };

  if (step && step.type === 'gen_focus') {
    eventState.tutorialGenTaps++;
    if (eventState.tutorialGenTaps >= 2) {
      // 2回タップ完了 → merge_focusへ自動進行
      setTimeout(() => advanceTutorial(), 450);
    }
  }

  renderEventHeader();
  renderEventBoard();
}

// ========================================
// セルクリック
// ========================================
function onEventCellClick(index) {
  const item = eventState.board[index];

  if (!item || item.isFog) {
    eventState.selectedCell = null;
    renderEventBoard();
    return;
  }

  if (item.isEventGen) {
    if (evDrag.tapHandled) { evDrag.tapHandled = false; return; }
    onEventGenTap();
    return;
  }

  // チュートリアル中: merge_focusのみアイテム操作許可
  const step = currentTutStep();
  if (step && step.type !== 'merge_focus') return;

  if (eventState.selectedCell !== null && eventState.selectedCell !== index) {
    const sel = eventState.board[eventState.selectedCell];
    if (sel && !sel.isFog && !sel.isEventGen && sel.stage === item.stage) {
      doEventMerge(eventState.selectedCell, index);
      return;
    }
    eventState.selectedCell = index;
    renderEventBoard();
    return;
  }

  if (eventState.selectedCell === index) {
    eventState.selectedCell = null;
    renderEventBoard();
    return;
  }

  eventState.selectedCell = index;
  renderEventBoard();
}

// マージ処理（共通）
function doEventMerge(fromIdx, toIdx) {
  const item = eventState.board[fromIdx];
  const nextStage = item.stage + 1;
  if (nextStage > 8) {
    showToast('最大レベルです（Lv8）');
    eventState.selectedCell = null;
    renderEventBoard();
    return;
  }
  eventState.board[toIdx]   = { stage: nextStage };
  eventState.board[fromIdx] = null;
  eventState.selectedCell   = null;

  setTimeout(() => {
    const cells = document.querySelectorAll('#event-board .cell');
    cells[toIdx]?.classList.add('merge-pop');
    setTimeout(() => cells[toIdx]?.classList.remove('merge-pop'), 300);
  }, 10);

  const step = currentTutStep();
  if (step && step.type === 'merge_focus') {
    setTimeout(() => advanceTutorial(), 500);
  }

  renderEventBoard();
}

// ========================================
// ドラッグ＆ドロップ
// ========================================
function startEvDrag(e, fromIdx) {
  const item = eventState.board[fromIdx];
  if (!item || item.isFog) return;

  const step = currentTutStep();
  if (step) {
    if (step.type === 'blocking_msg') return;
    if (step.type === 'gen_focus') {
      // gen_focus: ジェネレーターはタップ扱い、アイテムはブロック
      if (item.isEventGen) { onEventGenTap(); return; }
      return;
    }
    if (step.type === 'merge_focus' && item.isEventGen) return;
  }

  e.preventDefault();
  evDrag.active = true;
  evDrag.fromIdx = fromIdx;
  evDrag.tapHandled = false;
  createEvGhost(e.clientX, e.clientY, fromIdx);
  document.addEventListener('mousemove', onEvDragMove);
  document.addEventListener('mouseup', onEvDragEnd);
}

function startEvDragTouch(e, fromIdx) {
  const item = eventState.board[fromIdx];
  if (!item || item.isFog) return;

  const step = currentTutStep();
  if (step) {
    if (step.type === 'blocking_msg') return;
    if (step.type === 'gen_focus') return;
    if (step.type === 'merge_focus' && item.isEventGen) return;
  }

  e.preventDefault();
  evDrag.active = true;
  evDrag.fromIdx = fromIdx;
  evDrag.tapHandled = false;
  const t = e.touches[0];
  createEvGhost(t.clientX, t.clientY, fromIdx);
  document.addEventListener('touchmove', onEvDragMoveTouch, { passive: false });
  document.addEventListener('touchend', onEvDragEndTouch);
}

function createEvGhost(x, y, fromIdx) {
  const item = eventState.board[fromIdx];
  let emoji = item.isEventGen ? '📓' : (EVENT_CHAIN.stages[item.stage - 1] || '❓');
  const ghost = document.createElement('div');
  ghost.id = 'ev-drag-ghost';
  ghost.textContent = emoji;
  ghost.style.cssText = `
    position:fixed; pointer-events:none; z-index:999;
    font-size:36px; opacity:0.85;
    transform:translate(-50%,-50%);
    left:${x}px; top:${y}px;
  `;
  document.body.appendChild(ghost);
  evDrag.ghost = ghost;
}

function onEvDragMove(e) {
  if (!evDrag.ghost) return;
  evDrag.ghost.style.left = e.clientX + 'px';
  evDrag.ghost.style.top  = e.clientY + 'px';
  highlightEvDropTarget(e.clientX, e.clientY);
}

function onEvDragMoveTouch(e) {
  e.preventDefault();
  if (!evDrag.ghost) return;
  const t = e.touches[0];
  evDrag.ghost.style.left = t.clientX + 'px';
  evDrag.ghost.style.top  = t.clientY + 'px';
  highlightEvDropTarget(t.clientX, t.clientY);
}

function onEvDragEnd(e) {
  endEvDrag(e.clientX, e.clientY);
  document.removeEventListener('mousemove', onEvDragMove);
  document.removeEventListener('mouseup', onEvDragEnd);
}

function onEvDragEndTouch(e) {
  const t = e.changedTouches[0];
  endEvDrag(t.clientX, t.clientY);
  document.removeEventListener('touchmove', onEvDragMoveTouch);
  document.removeEventListener('touchend', onEvDragEndTouch);
}

function highlightEvDropTarget(x, y) {
  document.querySelectorAll('#event-board .cell').forEach(c => c.classList.remove('drop-over'));
  const idx = getEvCellIndexAt(x, y);
  if (idx !== null && idx !== evDrag.fromIdx) {
    document.querySelectorAll('#event-board .cell')[idx]?.classList.add('drop-over');
  }
}

function getEvCellIndexAt(x, y) {
  const cells = document.querySelectorAll('#event-board .cell');
  for (const cell of cells) {
    const rect = cell.getBoundingClientRect();
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      return parseInt(cell.dataset.index);
    }
  }
  return null;
}

function endEvDrag(x, y) {
  if (evDrag.ghost) { evDrag.ghost.remove(); evDrag.ghost = null; }
  if (!evDrag.active) return;

  const toIdx   = getEvCellIndexAt(x, y);
  const fromIdx = evDrag.fromIdx;
  evDrag.active  = false;
  evDrag.fromIdx = null;
  document.querySelectorAll('#event-board .cell').forEach(c => c.classList.remove('drop-over'));

  // 同一セルへのドロップ = タップ相当
  if (toIdx === null || toIdx === fromIdx) {
    const item = eventState.board[fromIdx];
    if (item && item.isEventGen) {
      evDrag.tapHandled = true;
      onEventGenTap();
      return;
    }
    renderEventBoard();
    return;
  }

  const fromItem = eventState.board[fromIdx];
  const toItem   = eventState.board[toIdx];
  if (!fromItem || fromItem.isFog) return;
  if (toItem && toItem.isFog) return;

  const step = currentTutStep();

  if (!toItem) {
    // 空きセルへ移動（merge_focusまたはチュートリアル完了後のみ）
    if (!step || step.type === 'merge_focus') {
      eventState.board[toIdx]   = fromItem;
      eventState.board[fromIdx] = null;
    }
  } else if (!fromItem.isEventGen && !toItem.isEventGen &&
             !fromItem.isFog && !toItem.isFog &&
             fromItem.stage === toItem.stage) {
    // マージ
    doEventMerge(fromIdx, toIdx);
    return;
  } else if (!step) {
    // チュートリアル完了後のみ入れ替え許可
    if (!toItem.isEventGen && !fromItem.isEventGen) {
      eventState.board[toIdx]   = fromItem;
      eventState.board[fromIdx] = toItem;
    }
  }

  eventState.selectedCell = null;
  renderEventBoard();
}

// ========================================
// イベント画面ナビゲーション
// ========================================
document.getElementById('event-btn').addEventListener('click', () => {
  document.getElementById('event-screen').classList.remove('hidden');
  renderEventBoard();
  renderEventHeader();
  renderEventRequest();
  renderTutorialPanel();
});

document.getElementById('event-close').addEventListener('click', () => {
  document.getElementById('event-screen').classList.add('hidden');
  document.getElementById('tutorial-overlay').classList.add('hidden');
  document.getElementById('tutorial-panel').classList.add('hidden');
});

// チュートリアルオーバーレイ・パネルのタップで次へ
document.getElementById('tutorial-overlay').addEventListener('click', onTutorialTap);
document.getElementById('tutorial-panel').addEventListener('click', onTutorialTap);

// ========================================
// 起動
// ========================================
initGame();
initEventMap();
