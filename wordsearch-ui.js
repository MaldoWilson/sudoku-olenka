/**
 * Controlador de interfaz para Sopas de Letras en español.
 * Soporta arrastre táctil/mouse, toque inicio-fin, pistas, pausa,
 * estadísticas por temática y persistencia en localStorage.
 */

const WordSearchApp = (() => {
  const STORAGE_KEYS = {
    STATE: 'wordsearch_current_game_v1',
    STATS: 'wordsearch_stats_v1',
    USED_WORDS: 'wordsearch_used_words_v1',
    THEME_QUEUE: 'wordsearch_theme_queue_v1',
  };

  const COLOR_COUNT = 8;

  let initialized = false;
  let isActiveView = false;
  let timerId = null;
  let cellElements = [];
  let hintTimeoutId = null;

  // Referencias al DOM
  let currentThemeEmojiEl;
  let currentThemeNameEl;
  let currentThemeIndexEl;
  let boardEl;
  let wordListEl;
  let foundDisplayEl;
  let hintsDisplayEl;
  let bestTimeEl;
  let timerEl;
  let pauseBtn;
  let resetBtn;
  let resumeBtn;
  let pauseOverlay;
  let pauseTitleEl;
  let selectionPreviewEl;
  let hintBtn;
  let newGameBtn;
  let statsBtn;

  // Modal de victoria
  let winModalBackdrop;
  let winModalEmoji;
  let winModalTitle;
  let winModalMessage;
  let winModalTheme;
  let winModalTime;
  let winModalHints;
  let winModalNewBtn;
  let winModalMenuBtn;

  // Modal de estadísticas
  let statsModalBackdrop;
  let statsListEl;
  let statsCloseBtn;
  let statsOkBtn;
  let resetStatsBtn;

  // Estado de juego
  let state = {
    themeId: 'frutas_verduras',
    size: WordSearchEngine.GRID_SIZE,
    grid: [],
    words: [], // [{ id, display, clean, cells }]
    foundMap: {}, // { [wordId]: colorIndex }
    hintsUsed: 0,
    seconds: 0,
    paused: false,
    pausedByStatsModal: false,
    finished: false,
  };

  // Estado de interacción
  let isDragging = false;
  let dragStart = null;
  let currentSelection = [];
  let tapAnchor = null;
  let hintCellKey = null;
  let hintWordId = null;

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function createDefaultStats() {
    const stats = {};
    for (const key of Object.keys(WordSearchEngine.THEMES)) {
      stats[key] = { gamesWon: 0, bestTime: null, totalTime: 0 };
    }
    return stats;
  }

  function getStats() {
    const base = createDefaultStats();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.STATS));
      if (saved) {
        for (const key of Object.keys(base)) {
          if (saved[key]) {
            base[key] = { ...base[key], ...saved[key] };
          }
        }
      }
    } catch {
      // Ignorar si storage no está disponible
    }
    return base;
  }

  function saveStats(stats) {
    try {
      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
    } catch {
      // Ignorar
    }
  }

  function recordVictoryStats(themeId, seconds) {
    const stats = getStats();
    const item = stats[themeId] || { gamesWon: 0, bestTime: null, totalTime: 0 };
    const isNewRecord = item.bestTime === null || seconds < item.bestTime;
    item.gamesWon += 1;
    item.totalTime += seconds;
    if (isNewRecord) item.bestTime = seconds;
    stats[themeId] = item;
    saveStats(stats);
    return { isNewRecord };
  }

  function saveState() {
    try {
      const serializable = {
        themeId: state.themeId,
        size: state.size,
        grid: state.grid,
        words: state.words,
        foundMap: state.foundMap,
        hintsUsed: state.hintsUsed,
        seconds: state.seconds,
        finished: state.finished,
      };
      localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(serializable));
    } catch {
      // Ignorar
    }
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STATE);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (
        !saved ||
        !Array.isArray(saved.grid) ||
        !Array.isArray(saved.words) ||
        saved.words.length === 0 ||
        saved.finished
      ) {
        return false;
      }

      state.themeId = WordSearchEngine.THEMES[saved.themeId]
        ? saved.themeId
        : 'frutas_verduras';
      state.size = saved.size || saved.grid.length;
      state.grid = saved.grid;
      state.words = saved.words;
      state.foundMap = saved.foundMap || {};
      state.hintsUsed = saved.hintsUsed || 0;
      state.seconds = saved.seconds || 0;
      state.paused = false;
      state.pausedByStatsModal = false;
      state.finished = false;
      return true;
    } catch {
      return false;
    }
  }

  function hasSavedGame() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STATE);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      return Boolean(saved && !saved.finished && Array.isArray(saved.words) && saved.words.length > 0);
    } catch {
      return false;
    }
  }

  function getSavedSummary() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STATE);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (!saved || saved.finished || !Array.isArray(saved.words)) return null;
      const foundCount = saved.foundMap ? Object.keys(saved.foundMap).length : 0;
      const theme = WordSearchEngine.THEMES[saved.themeId];
      return {
        themeLabel: theme ? theme.label : 'Sopa de letras',
        foundCount,
        total: saved.words.length,
      };
    } catch {
      return null;
    }
  }

  function startTimer() {
    stopTimer();
    timerId = setInterval(() => {
      if (isActiveView && !state.paused && !state.finished) {
        state.seconds++;
        timerEl.textContent = formatTime(state.seconds);
        if (state.seconds % 5 === 0) saveState();
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function shuffleIds(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function createShuffledThemeQueue(avoidFirstId = null) {
    const allIds = Object.keys(WordSearchEngine.THEMES);
    const shuffled = shuffleIds(allIds);
    if (avoidFirstId && shuffled.length > 1 && shuffled[0] === avoidFirstId) {
      const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
      [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
    }
    return shuffled;
  }

  function getThemeQueueState() {
    const allIds = Object.keys(WordSearchEngine.THEMES);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.THEME_QUEUE));
      if (
        saved &&
        Array.isArray(saved.order) &&
        saved.order.length === allIds.length &&
        saved.order.every((id) => WordSearchEngine.THEMES[id]) &&
        typeof saved.index === 'number'
      ) {
        return saved;
      }
    } catch {
      // Ignorar
    }
    const fresh = { order: createShuffledThemeQueue(), index: 0 };
    saveThemeQueueState(fresh);
    return fresh;
  }

  function saveThemeQueueState(queueState) {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME_QUEUE, JSON.stringify(queueState));
    } catch {
      // Ignorar
    }
  }

  function peekNextThemeId(currentId) {
    const q = getThemeQueueState();
    const nextIdx = q.index + 1;
    if (nextIdx < q.order.length) {
      return q.order[nextIdx];
    }
    return null;
  }

  function advanceToNextRandomTheme(currentId) {
    const q = getThemeQueueState();
    let nextIdx = q.index + 1;
    if (nextIdx < q.order.length && q.order[nextIdx] === currentId) {
      nextIdx++;
    }
    if (nextIdx < q.order.length) {
      q.index = nextIdx;
      saveThemeQueueState(q);
      return q.order[q.index];
    }
    const fresh = {
      order: createShuffledThemeQueue(currentId),
      index: 0,
    };
    saveThemeQueueState(fresh);
    return fresh.order[0];
  }

  function getLastFinishedThemeId() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STATE);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (saved && saved.finished && WordSearchEngine.THEMES[saved.themeId]) {
        return saved.themeId;
      }
    } catch {
      // Ignorar
    }
    return null;
  }

  function updateThemesUI() {
    const q = getThemeQueueState();
    const theme = WordSearchEngine.THEMES[state.themeId];
    if (theme) {
      if (currentThemeEmojiEl) currentThemeEmojiEl.textContent = theme.emoji;
      if (currentThemeNameEl) currentThemeNameEl.textContent = theme.label;
    }
    if (currentThemeIndexEl) {
      const pos = Math.min(q.index + 1, q.order.length);
      currentThemeIndexEl.textContent = `${pos} / ${q.order.length}`;
    }
  }

  function buildBoardDOM() {
    boardEl.innerHTML = '';
    boardEl.style.setProperty('--ws-size', String(state.size));
    cellElements = Array.from({ length: state.size }, () => Array(state.size).fill(null));

    for (let r = 0; r < state.size; r++) {
      for (let c = 0; c < state.size; c++) {
        const cell = document.createElement('div');
        cell.className = 'ws-cell';
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.textContent = state.grid[r][c];
        boardEl.appendChild(cell);
        cellElements[r][c] = cell;
      }
    }
  }

  function getUsedWordsMap() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.USED_WORDS));
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  }

  function saveUsedWordsMap(map) {
    try {
      localStorage.setItem(STORAGE_KEYS.USED_WORDS, JSON.stringify(map));
    } catch {
      // Ignorar
    }
  }

  function startNewGame(themeId = state.themeId) {
    const usedMap = getUsedWordsMap();
    const excludeIds = Array.isArray(usedMap[themeId]) ? usedMap[themeId] : [];
    const puzzle = WordSearchEngine.generatePuzzle(themeId, excludeIds);

    const newIds = puzzle.words.map((w) => w.clean);
    usedMap[puzzle.themeId] = puzzle.cycleReset
      ? newIds
      : Array.from(new Set([...excludeIds, ...newIds]));
    saveUsedWordsMap(usedMap);

    state.themeId = puzzle.themeId;
    state.size = puzzle.size;
    state.grid = puzzle.grid;
    state.words = puzzle.words;
    state.foundMap = {};
    state.hintsUsed = 0;
    state.seconds = 0;
    state.paused = true;
    state.pausedByStatsModal = false;
    state.finished = false;

    clearSelectionState();
    clearHintHighlight();
    hideWinModal();
    updatePauseUI();
    updateThemesUI();
    buildBoardDOM();
    renderAll();
    saveState();
    startTimer();
  }

  function clearSelectionState() {
    isDragging = false;
    dragStart = null;
    currentSelection = [];
    tapAnchor = null;
    updateSelectionPreview();
  }

  function clearHintHighlight() {
    if (hintTimeoutId) {
      clearTimeout(hintTimeoutId);
      hintTimeoutId = null;
    }
    hintCellKey = null;
    hintWordId = null;
  }

  function getCellFromPoint(clientX, clientY) {
    const el = document.elementFromPoint(clientX, clientY);
    if (!el) return null;
    const cell = el.closest('.ws-cell');
    if (!cell || !boardEl.contains(cell)) return null;
    return {
      row: Number(cell.dataset.row),
      col: Number(cell.dataset.col),
    };
  }

  function updateSelectionPreview() {
    if (!selectionPreviewEl) return;
    if (currentSelection.length > 0) {
      const text = currentSelection
        .map(({ row, col }) => state.grid[row][col])
        .join('');
      selectionPreviewEl.textContent = text;
      selectionPreviewEl.classList.add('active');
    } else if (tapAnchor) {
      selectionPreviewEl.textContent = `Inicio: ${state.grid[tapAnchor.row][tapAnchor.col]} — toca la última letra`;
      selectionPreviewEl.classList.add('active');
    } else {
      selectionPreviewEl.textContent = 'Arrastra sobre las letras o toca inicio y fin';
      selectionPreviewEl.classList.remove('active');
    }
  }

  function checkSelection(cells) {
    if (!cells || cells.length < 2) return false;
    const forward = cells.map(({ row, col }) => state.grid[row][col]).join('');
    const backward = [...forward].reverse().join('');

    const matched = state.words.find(
      (w) => !Object.prototype.hasOwnProperty.call(state.foundMap, w.id) &&
        (w.clean === forward || w.clean === backward)
    );

    if (!matched) return false;

    const colorIndex = Object.keys(state.foundMap).length % COLOR_COUNT;
    state.foundMap[matched.id] = colorIndex;

    // Guardar las celdas exactas seleccionadas (siempre coincide con la palabra)
    matched.cells = cells.map(({ row, col }) => ({ row, col }));

    if (hintWordId === matched.id) {
      clearHintHighlight();
    }

    renderAll();
    animateCells(matched.cells);
    saveState();

    if (Object.keys(state.foundMap).length >= state.words.length) {
      handleVictory();
    }
    return true;
  }

  function animateCells(cells) {
    for (const { row, col } of cells) {
      const el = cellElements[row]?.[col];
      if (!el) continue;
      el.classList.remove('ws-pop');
      void el.offsetWidth;
      el.classList.add('ws-pop');
    }
  }

  function handlePointerDown(e) {
    if (state.paused || state.finished) return;
    if (e.button !== undefined && e.button !== 0) return;
    const cellPos = getCellFromPoint(e.clientX, e.clientY);
    if (!cellPos) return;

    e.preventDefault();
    isDragging = true;
    dragStart = cellPos;
    currentSelection = [cellPos];
    renderBoardClasses();
    updateSelectionPreview();
  }

  function handlePointerMove(e) {
    if (!isDragging || !dragStart || state.paused || state.finished) return;
    const cellPos = getCellFromPoint(e.clientX, e.clientY);
    if (!cellPos) return;

    const line = WordSearchEngine.getLineCells(
      dragStart.row,
      dragStart.col,
      cellPos.row,
      cellPos.col,
      state.size
    );
    currentSelection = line;
    renderBoardClasses();
    updateSelectionPreview();
  }

  function handlePointerUp() {
    if (!isDragging) return;
    isDragging = false;

    if (currentSelection.length >= 2) {
      tapAnchor = null;
      checkSelection(currentSelection);
      currentSelection = [];
      renderBoardClasses();
      updateSelectionPreview();
      return;
    }

    // Fue un toque en una sola celda: permitir modo toque inicio -> toque fin
    if (dragStart) {
      if (!tapAnchor) {
        tapAnchor = dragStart;
      } else if (tapAnchor.row === dragStart.row && tapAnchor.col === dragStart.col) {
        tapAnchor = null;
      } else {
        const line = WordSearchEngine.getLineCells(
          tapAnchor.row,
          tapAnchor.col,
          dragStart.row,
          dragStart.col,
          state.size
        );
        const found = checkSelection(line);
        tapAnchor = found ? null : dragStart;
      }
    }

    dragStart = null;
    currentSelection = [];
    renderBoardClasses();
    updateSelectionPreview();
  }

  function handleHint() {
    if (state.paused || state.finished) return;
    const remaining = state.words.filter(
      (w) => !Object.prototype.hasOwnProperty.call(state.foundMap, w.id)
    );
    if (remaining.length === 0) return;

    const chosen = remaining[Math.floor(Math.random() * remaining.length)];
    const firstCell = chosen.cells[0];
    if (!firstCell) return;

    clearHintHighlight();
    state.hintsUsed += 1;
    hintCellKey = `${firstCell.row},${firstCell.col}`;
    hintWordId = chosen.id;

    renderStats();
    renderBoardClasses();
    renderWordList();
    saveState();

    // Desplazar la palabra sugerida a la vista si está en lista con scroll
    const wordEl = wordListEl.querySelector(`[data-word-id="${chosen.id}"]`);
    if (wordEl) {
      wordEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    hintTimeoutId = setTimeout(() => {
      hintCellKey = null;
      hintWordId = null;
      renderBoardClasses();
      renderWordList();
    }, 5500);
  }

  function resetCurrentGame() {
    const wasRunning = !state.paused && !state.finished;
    if (wasRunning) {
      state.paused = true;
    }

    const performReset = () => {
      state.foundMap = {};
      state.hintsUsed = 0;
      state.seconds = 0;
      state.paused = true;
      state.pausedByStatsModal = false;
      state.finished = false;

      clearSelectionState();
      clearHintHighlight();
      hideWinModal();
      updatePauseUI();
      renderAll();
      saveState();
      startTimer();
    };

    if (typeof window.showConfirmModal === 'function') {
      window.showConfirmModal({
        emoji: '↺',
        title: '¿Reiniciar esta sopa?',
        message: 'Se reiniciarán las palabras encontradas y el tiempo volverá a 00:00.',
        confirmText: 'Sí, reiniciar',
        onCancel: () => {
          if (wasRunning) {
            state.paused = false;
          }
        },
        onConfirm: performReset,
      });
    } else if (confirm('¿Quieres reiniciar esta sopa de letras y volver el tiempo a 00:00?')) {
      performReset();
    } else if (wasRunning) {
      state.paused = false;
    }
  }

  function togglePause() {
    if (state.finished) return;
    state.paused = !state.paused;
    updatePauseUI();
  }

  function updatePauseUI() {
    pauseOverlay.classList.toggle('hidden', !state.paused);
    pauseOverlay.setAttribute('aria-hidden', String(!state.paused));
    pauseBtn.textContent = state.paused ? '▶' : '⏸';
    pauseBtn.setAttribute(
      'aria-label',
      state.paused ? 'Empezar o reanudar sopa de letras' : 'Pausar sopa de letras'
    );
    const isFreshStart =
      state.seconds === 0 && Object.keys(state.foundMap).length === 0;
    if (pauseTitleEl) {
      pauseTitleEl.textContent = isFreshStart
        ? '¿Lista para buscar?'
        : 'Juego en pausa';
    }
    resumeBtn.textContent = isFreshStart ? 'Empezar juego' : 'Reanudar';
  }

  function handleVictory() {
    state.finished = true;
    stopTimer();
    const { isNewRecord } = recordVictoryStats(state.themeId, state.seconds);
    saveState();
    renderStats();

    const theme = WordSearchEngine.THEMES[state.themeId];
    const nextThemeId = peekNextThemeId(state.themeId);
    const nextTheme = nextThemeId ? WordSearchEngine.THEMES[nextThemeId] : null;
    winModalEmoji.textContent = isNewRecord ? '🏆' : '🎉';
    winModalTitle.textContent = isNewRecord
      ? '¡Nuevo récord!'
      : '¡Sopa completada!';
    winModalMessage.textContent = isNewRecord
      ? 'Encontraste las 25 palabras en tu mejor tiempo para esta temática.'
      : '¡Encontraste todas las palabras de esta sopa de letras!';
    winModalTheme.textContent = theme ? `${theme.emoji} ${theme.label}` : state.themeId;
    winModalTime.textContent = formatTime(state.seconds);
    winModalHints.textContent = String(state.hintsUsed);
    winModalNewBtn.textContent = nextTheme
      ? `Siguiente: ${nextTheme.emoji} ${nextTheme.label}`
      : 'Siguiente temática';
    winModalBackdrop.classList.remove('hidden');
  }

  function hideWinModal() {
    winModalBackdrop.classList.add('hidden');
  }

  function renderStatsModal() {
    const stats = getStats();
    statsListEl.innerHTML = Object.values(WordSearchEngine.THEMES)
      .map((theme) => {
        const item = stats[theme.id] || { gamesWon: 0, bestTime: null, totalTime: 0 };
        const avgTime =
          item.gamesWon > 0
            ? formatTime(Math.round(item.totalTime / item.gamesWon))
            : '--:--';
        const bestTime =
          typeof item.bestTime === 'number' ? formatTime(item.bestTime) : '--:--';
        const gamesText =
          item.gamesWon === 1 ? '1 completada' : `${item.gamesWon} completadas`;

        return `
          <div class="level-stat-card">
            <div class="level-stat-header">
              <span class="level-stat-title">${theme.emoji} ${theme.label}</span>
              <span class="level-stat-games">${gamesText}</span>
            </div>
            <div class="level-stat-grid ws-stat-grid-2">
              <div class="level-metric">
                <span>Mejor tiempo</span>
                <strong>${bestTime}</strong>
              </div>
              <div class="level-metric">
                <span>Promedio</span>
                <strong>${avgTime}</strong>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function openStatsModal() {
    if (!state.paused && !state.finished) {
      state.paused = true;
      state.pausedByStatsModal = true;
    }
    renderStatsModal();
    statsModalBackdrop.classList.remove('hidden');
  }

  function closeStatsModal() {
    statsModalBackdrop.classList.add('hidden');
    if (state.pausedByStatsModal) {
      state.paused = false;
      state.pausedByStatsModal = false;
    }
  }

  function renderStats() {
    const foundCount = Object.keys(state.foundMap).length;
    foundDisplayEl.textContent = `${foundCount} / ${state.words.length}`;
    hintsDisplayEl.textContent = String(state.hintsUsed);
    timerEl.textContent = formatTime(state.seconds);

    const stats = getStats();
    const themeStats = stats[state.themeId];
    bestTimeEl.textContent =
      themeStats && typeof themeStats.bestTime === 'number'
        ? formatTime(themeStats.bestTime)
        : '--:--';
  }

  function renderBoardClasses() {
    // Mapa de celdas encontradas -> colorIndex
    const foundCellColors = new Map();
    for (const word of state.words) {
      if (Object.prototype.hasOwnProperty.call(state.foundMap, word.id)) {
        const colorIdx = state.foundMap[word.id];
        for (const { row, col } of word.cells) {
          foundCellColors.set(`${row},${col}`, colorIdx);
        }
      }
    }

    const selectedKeys = new Set(
      currentSelection.map(({ row, col }) => `${row},${col}`)
    );
    const anchorKey = tapAnchor ? `${tapAnchor.row},${tapAnchor.col}` : null;

    for (let r = 0; r < state.size; r++) {
      for (let c = 0; c < state.size; c++) {
        const cell = cellElements[r]?.[c];
        if (!cell) continue;
        const key = `${r},${c}`;

        cell.className = 'ws-cell';
        if (foundCellColors.has(key)) {
          cell.classList.add('ws-found', `ws-color-${foundCellColors.get(key)}`);
        }
        if (selectedKeys.has(key)) {
          cell.classList.add('ws-selecting');
        }
        if (anchorKey === key) {
          cell.classList.add('ws-anchor');
        }
        if (hintCellKey === key) {
          cell.classList.add('ws-hint');
        }
      }
    }
  }

  function renderWordList() {
    // Mostrar primero las pendientes y al final las encontradas
    const pending = [];
    const found = [];
    for (const w of state.words) {
      if (Object.prototype.hasOwnProperty.call(state.foundMap, w.id)) {
        found.push(w);
      } else {
        pending.push(w);
      }
    }

    const ordered = [...pending, ...found];
    wordListEl.innerHTML = ordered
      .map((w) => {
        const isFound = Object.prototype.hasOwnProperty.call(state.foundMap, w.id);
        const isHinted = hintWordId === w.id;
        const colorCls = isFound ? `ws-chip-found ws-color-${state.foundMap[w.id]}` : '';
        const hintCls = isHinted ? 'ws-chip-hint' : '';
        return `<span class="ws-word-chip ${colorCls} ${hintCls}" data-word-id="${w.id}">${w.display}</span>`;
      })
      .join('');
  }

  function renderAll() {
    renderStats();
    renderBoardClasses();
    renderWordList();
  }

  function init() {
    if (initialized) return;
    initialized = true;

    currentThemeEmojiEl = document.getElementById('ws-current-theme-emoji');
    currentThemeNameEl = document.getElementById('ws-current-theme-name');
    currentThemeIndexEl = document.getElementById('ws-current-theme-index');
    boardEl = document.getElementById('ws-board');
    wordListEl = document.getElementById('ws-word-list');
    foundDisplayEl = document.getElementById('ws-found-display');
    hintsDisplayEl = document.getElementById('ws-hints-display');
    bestTimeEl = document.getElementById('ws-best-time-display');
    timerEl = document.getElementById('ws-timer-display');
    pauseBtn = document.getElementById('ws-pause-btn');
    resetBtn = document.getElementById('ws-reset-btn');
    resumeBtn = document.getElementById('ws-resume-btn');
    pauseOverlay = document.getElementById('ws-pause-overlay');
    pauseTitleEl = document.getElementById('ws-pause-title');
    selectionPreviewEl = document.getElementById('ws-selection-preview');
    hintBtn = document.getElementById('ws-hint-btn');
    newGameBtn = document.getElementById('ws-new-game-btn');
    statsBtn = document.getElementById('ws-stats-btn');

    winModalBackdrop = document.getElementById('ws-win-modal-backdrop');
    winModalEmoji = document.getElementById('ws-win-emoji');
    winModalTitle = document.getElementById('ws-win-title');
    winModalMessage = document.getElementById('ws-win-message');
    winModalTheme = document.getElementById('ws-win-theme');
    winModalTime = document.getElementById('ws-win-time');
    winModalHints = document.getElementById('ws-win-hints');
    winModalNewBtn = document.getElementById('ws-win-new-btn');
    winModalMenuBtn = document.getElementById('ws-win-menu-btn');

    statsModalBackdrop = document.getElementById('ws-stats-modal-backdrop');
    statsListEl = document.getElementById('ws-stats-list');
    statsCloseBtn = document.getElementById('ws-stats-close-btn');
    statsOkBtn = document.getElementById('ws-stats-ok-btn');
    resetStatsBtn = document.getElementById('ws-reset-stats-btn');

    // Eventos del tablero (mouse + táctil)
    boardEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    // Eventos de botones
    hintBtn.addEventListener('click', handleHint);
    pauseBtn.addEventListener('click', togglePause);
    resetBtn.addEventListener('click', resetCurrentGame);
    resumeBtn.addEventListener('click', togglePause);
    newGameBtn.addEventListener('click', () => {
      const foundCount = Object.keys(state.foundMap).length;
      if (
        foundCount > 0 &&
        !state.finished &&
        !confirm(`Tienes ${foundCount} palabras encontradas. ¿Quieres pasar a otra temática?`)
      ) {
        return;
      }
      startNewGame(advanceToNextRandomTheme(state.themeId));
    });

    statsBtn.addEventListener('click', openStatsModal);
    statsCloseBtn.addEventListener('click', closeStatsModal);
    statsOkBtn.addEventListener('click', closeStatsModal);
    statsModalBackdrop.addEventListener('click', (e) => {
      if (e.target === statsModalBackdrop) closeStatsModal();
    });
    resetStatsBtn.addEventListener('click', () => {
      if (confirm('¿Quieres reiniciar todos los récords de Sopas de letras?')) {
        saveStats(createDefaultStats());
        renderStatsModal();
        renderStats();
      }
    });

    winModalNewBtn.addEventListener('click', () => {
      startNewGame(advanceToNextRandomTheme(state.themeId));
    });
    winModalMenuBtn.addEventListener('click', () => {
      hideWinModal();
      if (typeof window.showHomeMenu === 'function') {
        window.showHomeMenu();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && isActiveView && !state.paused && !state.finished) {
        state.paused = true;
        updatePauseUI();
        saveState();
      }
    });

    if (loadSavedState()) {
      updateThemesUI();
      buildBoardDOM();
      renderAll();
    } else {
      const lastFinished = getLastFinishedThemeId();
      const initialTheme = lastFinished
        ? advanceToNextRandomTheme(lastFinished)
        : getThemeQueueState().order[0];
      startNewGame(initialTheme);
    }
  }

  function open() {
    init();
    isActiveView = true;
    if (state.finished) {
      startNewGame(advanceToNextRandomTheme(state.themeId));
    } else {
      state.paused = true;
      updatePauseUI();
      startTimer();
    }
  }

  function close() {
    isActiveView = false;
    stopTimer();
    if (initialized && !state.finished) {
      saveState();
    }
  }

  return {
    init,
    open,
    close,
    hasSavedGame,
    getSavedSummary,
  };
})();
