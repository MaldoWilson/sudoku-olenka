/**
 * Controlador de interfaz para Crucigramas en español.
 * Incluye teclado español en pantalla (con Ñ), soporte de teclado físico,
 * rotación aleatoria de temáticas sin repetir, pistas, comprobación,
 * récords y persistencia en localStorage.
 */

const CrosswordApp = (() => {
  const STORAGE_KEYS = {
    STATE: 'crossword_current_game_v1',
    STATS: 'crossword_stats_v1',
    USED_WORDS: 'crossword_used_words_v1',
    THEME_QUEUE: 'crossword_theme_queue_v1',
  };

  let initialized = false;
  let isActiveView = false;
  let timerId = null;
  let cellElements = [];
  let wrongCells = new Set();
  let checkTimeoutId = null;

  // Referencias al DOM
  let currentThemeEmojiEl;
  let currentThemeNameEl;
  let currentThemeIndexEl;
  let solvedDisplayEl;
  let hintsDisplayEl;
  let bestTimeEl;
  let timerEl;
  let pauseBtn;
  let resetBtn;
  let resumeBtn;
  let pauseOverlay;
  let pauseTitleEl;
  let activeClueTextEl;
  let prevClueBtn;
  let nextClueBtn;
  let boardEl;
  let nativeInputEl;
  let cluesHEl;
  let cluesVEl;
  let checkBtn;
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

  // Estado del juego
  let state = {
    themeId: 'comidas',
    rows: 0,
    cols: 0,
    solution: [],
    grid: [], // '' o letra ingresada por la jugadora
    words: [], // [{ id, number, dir, clean, clue, row, col, cells }]
    selected: { row: 0, col: 0 },
    direction: 'H',
    hintsUsed: 0,
    seconds: 0,
    paused: true,
    pausedByStatsModal: false,
    finished: false,
  };

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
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
    const allIds = Object.keys(CrosswordEngine.THEMES);
    const shuffled = shuffleIds(allIds);
    if (avoidFirstId && shuffled.length > 1 && shuffled[0] === avoidFirstId) {
      const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
      [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
    }
    return shuffled;
  }

  function saveThemeQueueState(queueState) {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME_QUEUE, JSON.stringify(queueState));
    } catch {
      // Ignorar
    }
  }

  function getThemeQueueState() {
    const allIds = Object.keys(CrosswordEngine.THEMES);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.THEME_QUEUE));
      if (
        saved &&
        Array.isArray(saved.order) &&
        saved.order.length === allIds.length &&
        saved.order.every((id) => CrosswordEngine.THEMES[id]) &&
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

  function peekNextThemeId() {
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

  function createDefaultStats() {
    const stats = {};
    for (const key of Object.keys(CrosswordEngine.THEMES)) {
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
      // Ignorar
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
        rows: state.rows,
        cols: state.cols,
        solution: state.solution,
        grid: state.grid,
        words: state.words,
        hintsUsed: state.hintsUsed,
        seconds: state.seconds,
        finished: state.finished,
      };
      localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(serializable));
    } catch {
      // Ignorar
    }
  }

  function getLastFinishedThemeId() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STATE);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (saved && saved.finished && CrosswordEngine.THEMES[saved.themeId]) {
        return saved.themeId;
      }
    } catch {
      // Ignorar
    }
    return null;
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STATE);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (
        !saved ||
        !Array.isArray(saved.solution) ||
        !Array.isArray(saved.grid) ||
        !Array.isArray(saved.words) ||
        saved.words.length === 0 ||
        saved.finished
      ) {
        return false;
      }

      state.themeId = CrosswordEngine.THEMES[saved.themeId]
        ? saved.themeId
        : 'comidas';
      state.rows = saved.rows || saved.solution.length;
      state.cols = saved.cols || saved.solution[0].length;
      state.solution = saved.solution;
      state.grid = saved.grid;
      state.words = saved.words;
      state.hintsUsed = saved.hintsUsed || 0;
      state.seconds = saved.seconds || 0;
      state.paused = true;
      state.pausedByStatsModal = false;
      state.finished = false;

      const firstWord = state.words[0];
      state.selected = { row: firstWord.row, col: firstWord.col };
      state.direction = firstWord.dir;
      return true;
    } catch {
      return false;
    }
  }

  function isWordSolved(word) {
    return word.cells.every(
      ({ row, col }) => state.grid[row]?.[col] === state.solution[row]?.[col]
    );
  }

  function getSolvedWordsCount() {
    return state.words.filter(isWordSolved).length;
  }

  function getFilledCellsCount() {
    let count = 0;
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (state.solution[r][c] !== null && state.grid[r][c] !== '') {
          count++;
        }
      }
    }
    return count;
  }

  function getSavedSummary() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STATE);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (!saved || saved.finished || !Array.isArray(saved.words)) return null;
      const solved = saved.words.filter((w) =>
        w.cells.every(
          ({ row, col }) => saved.grid[row]?.[col] === saved.solution[row]?.[col]
        )
      ).length;
      return { solved, total: saved.words.length };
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

  function clearWrongHighlights() {
    if (checkTimeoutId) {
      clearTimeout(checkTimeoutId);
      checkTimeoutId = null;
    }
    wrongCells.clear();
  }

  function getWordsAtCell(row, col) {
    return state.words.filter((w) =>
      w.cells.some((c) => c.row === row && c.col === col)
    );
  }

  function getActiveWord() {
    const wordsHere = getWordsAtCell(state.selected.row, state.selected.col);
    if (wordsHere.length === 0) return state.words[0] || null;
    const sameDir = wordsHere.find((w) => w.dir === state.direction);
    return sameDir || wordsHere[0];
  }

  function updateThemesUI() {
    const q = getThemeQueueState();
    const theme = CrosswordEngine.THEMES[state.themeId];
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
    boardEl.style.setProperty('--cw-cols', String(state.cols));
    boardEl.style.setProperty('--cw-rows', String(state.rows));

    // Mapa de números en la esquina superior izquierda de celdas iniciales
    const startNumberMap = new Map();
    for (const w of state.words) {
      startNumberMap.set(`${w.row},${w.col}`, w.number);
    }

    cellElements = Array.from({ length: state.rows }, () =>
      Array(state.cols).fill(null)
    );

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = document.createElement('div');
        const isPlayable = state.solution[r][c] !== null;

        if (!isPlayable) {
          cell.className = 'cw-cell cw-block';
          cell.setAttribute('aria-hidden', 'true');
        } else {
          cell.className = 'cw-cell cw-letter';
          cell.dataset.row = String(r);
          cell.dataset.col = String(c);
          cell.setAttribute('role', 'gridcell');

          const num = startNumberMap.get(`${r},${c}`);
          if (num !== undefined) {
            const numSpan = document.createElement('span');
            numSpan.className = 'cw-num';
            numSpan.textContent = String(num);
            cell.appendChild(numSpan);
          }

          const valSpan = document.createElement('span');
          valSpan.className = 'cw-char';
          cell.appendChild(valSpan);

          cell.addEventListener('click', () => selectCell(r, c));
        }

        boardEl.appendChild(cell);
        cellElements[r][c] = cell;
      }
    }
  }

  function focusNativeInput() {
    if (!nativeInputEl || state.paused || state.finished) return;
    nativeInputEl.value = ' ';
    try {
      nativeInputEl.focus({ preventScroll: true });
    } catch {
      nativeInputEl.focus();
    }
  }

  function blurNativeInput() {
    if (nativeInputEl) {
      nativeInputEl.blur();
    }
  }

  function startNewGame(themeId = state.themeId) {
    const usedMap = getUsedWordsMap();
    const excludeIds = Array.isArray(usedMap[themeId]) ? usedMap[themeId] : [];
    const puzzle = CrosswordEngine.generatePuzzle(themeId, excludeIds);

    const newIds = puzzle.words.map((w) => w.clean);
    usedMap[puzzle.themeId] = puzzle.cycleReset
      ? newIds
      : Array.from(new Set([...excludeIds, ...newIds]));
    saveUsedWordsMap(usedMap);

    state.themeId = puzzle.themeId;
    state.rows = puzzle.rows;
    state.cols = puzzle.cols;
    state.solution = puzzle.solution;
    state.grid = Array.from({ length: puzzle.rows }, (_, r) =>
      Array.from({ length: puzzle.cols }, (_, c) =>
        puzzle.solution[r][c] === null ? null : ''
      )
    );
    state.words = puzzle.words;
    state.hintsUsed = 0;
    state.seconds = 0;
    state.paused = true;
    state.pausedByStatsModal = false;
    state.finished = false;

    const firstWord = state.words[0];
    state.selected = { row: firstWord.row, col: firstWord.col };
    state.direction = firstWord.dir;

    clearWrongHighlights();
    hideWinModal();
    updatePauseUI();
    updateThemesUI();
    buildBoardDOM();
    renderAll();
    saveState();
    startTimer();
  }

  function selectCell(row, col) {
    if (state.paused || state.finished) return;
    if (state.solution[row]?.[col] === null) return;

    const wordsHere = getWordsAtCell(row, col);
    if (state.selected.row === row && state.selected.col === col) {
      if (wordsHere.length > 1) {
        state.direction = state.direction === 'H' ? 'V' : 'H';
      }
    } else {
      state.selected = { row, col };
      const hasCurrentDir = wordsHere.some((w) => w.dir === state.direction);
      if (!hasCurrentDir && wordsHere.length > 0) {
        state.direction = wordsHere[0].dir;
      }
    }

    renderBoard();
    renderActiveClue();
    renderCluesList();
    focusNativeInput();
  }

  function selectWord(word) {
    if (state.paused || state.finished || !word) return;
    state.direction = word.dir;
    // Ir a la primera celda vacía de esa palabra, o a su inicio
    const firstEmpty = word.cells.find(
      ({ row, col }) => state.grid[row][col] === ''
    );
    state.selected = firstEmpty
      ? { row: firstEmpty.row, col: firstEmpty.col }
      : { row: word.row, col: word.col };

    renderBoard();
    renderActiveClue();
    renderCluesList();
    focusNativeInput();
  }

  function cycleClue(delta) {
    if (state.paused || state.finished || state.words.length === 0) return;
    const active = getActiveWord();
    const ordered = [
      ...state.words.filter((w) => w.dir === 'H'),
      ...state.words.filter((w) => w.dir === 'V'),
    ];
    const idx = ordered.findIndex((w) => w.id === active?.id);
    const nextIdx = (idx + delta + ordered.length) % ordered.length;
    selectWord(ordered[nextIdx]);
  }

  function handleLetterInput(letter) {
    if (state.paused || state.finished) return;
    const clean = CrosswordEngine.normalizeWord(letter);
    if (!clean || clean.length !== 1) return;

    const { row, col } = state.selected;
    if (state.solution[row]?.[col] === null) return;

    wrongCells.delete(`${row},${col}`);
    state.grid[row][col] = clean;

    // Avanzar al siguiente casillero de la palabra activa
    const activeWord = getActiveWord();
    if (activeWord) {
      const idx = activeWord.cells.findIndex(
        (c) => c.row === row && c.col === col
      );
      if (idx >= 0) {
        // Buscar la siguiente celda vacía en esta palabra
        let nextCell = null;
        for (let i = idx + 1; i < activeWord.cells.length; i++) {
          const cand = activeWord.cells[i];
          if (state.grid[cand.row][cand.col] === '') {
            nextCell = cand;
            break;
          }
        }
        if (!nextCell && idx + 1 < activeWord.cells.length) {
          nextCell = activeWord.cells[idx + 1];
        }
        if (nextCell) {
          state.selected = { row: nextCell.row, col: nextCell.col };
        }
      }
    }

    animateCell(row, col);
    renderAll();
    saveState();

    if (checkBoardVictory()) {
      handleVictory();
    }
  }

  function handleBackspace() {
    if (state.paused || state.finished) return;
    const { row, col } = state.selected;
    if (state.solution[row]?.[col] === null) return;

    wrongCells.delete(`${row},${col}`);
    if (state.grid[row][col] !== '') {
      state.grid[row][col] = '';
    } else {
      const activeWord = getActiveWord();
      if (activeWord) {
        const idx = activeWord.cells.findIndex(
          (c) => c.row === row && c.col === col
        );
        if (idx > 0) {
          const prev = activeWord.cells[idx - 1];
          state.selected = { row: prev.row, col: prev.col };
          state.grid[prev.row][prev.col] = '';
          wrongCells.delete(`${prev.row},${prev.col}`);
        }
      }
    }

    renderAll();
    saveState();
  }

  function handleCheck() {
    if (state.paused || state.finished) return;
    clearWrongHighlights();

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (
          state.solution[r][c] !== null &&
          state.grid[r][c] !== '' &&
          state.grid[r][c] !== state.solution[r][c]
        ) {
          wrongCells.add(`${r},${c}`);
        }
      }
    }

    renderBoard();
    if (wrongCells.size > 0) {
      checkTimeoutId = setTimeout(() => {
        wrongCells.clear();
        renderBoard();
      }, 3500);
    }
  }

  function handleHint() {
    if (state.paused || state.finished) return;

    let target = null;
    const { row, col } = state.selected;
    if (
      state.solution[row]?.[col] !== null &&
      state.grid[row][col] !== state.solution[row][col]
    ) {
      target = { row, col };
    } else {
      const unsolved = [];
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          if (
            state.solution[r][c] !== null &&
            state.grid[r][c] !== state.solution[r][c]
          ) {
            unsolved.push({ row: r, col: c });
          }
        }
      }
      if (unsolved.length === 0) return;
      target = unsolved[Math.floor(Math.random() * unsolved.length)];
    }

    state.grid[target.row][target.col] = state.solution[target.row][target.col];
    wrongCells.delete(`${target.row},${target.col}`);
    state.selected = target;
    state.hintsUsed += 1;

    animateCell(target.row, target.col);
    renderAll();
    saveState();

    if (checkBoardVictory()) {
      handleVictory();
    }
  }

  function checkBoardVictory() {
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (
          state.solution[r][c] !== null &&
          state.grid[r][c] !== state.solution[r][c]
        ) {
          return false;
        }
      }
    }
    return true;
  }

  function animateCell(row, col) {
    const el = cellElements[row]?.[col];
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function resetCurrentGame() {
    const wasRunning = !state.paused && !state.finished;
    if (wasRunning) {
      state.paused = true;
    }

    const performReset = () => {
      state.grid = Array.from({ length: state.rows }, (_, r) =>
        Array.from({ length: state.cols }, (_, c) =>
          state.solution[r][c] === null ? null : ''
        )
      );
      state.hintsUsed = 0;
      state.seconds = 0;
      state.paused = true;
      state.pausedByStatsModal = false;
      state.finished = false;

      const firstWord = state.words[0];
      if (firstWord) {
        state.selected = { row: firstWord.row, col: firstWord.col };
        state.direction = firstWord.dir;
      }

      clearWrongHighlights();
      hideWinModal();
      updatePauseUI();
      renderAll();
      saveState();
      startTimer();
    };

    if (typeof window.showConfirmModal === 'function') {
      window.showConfirmModal({
        emoji: '↺',
        title: '¿Reiniciar este crucigrama?',
        message: 'Se borrarán las letras escritas y el tiempo volverá a 00:00.',
        confirmText: 'Sí, reiniciar',
        onCancel: () => {
          if (wasRunning) {
            state.paused = false;
          }
        },
        onConfirm: performReset,
      });
    } else if (confirm('¿Quieres reiniciar este crucigrama y volver el tiempo a 00:00?')) {
      performReset();
    } else if (wasRunning) {
      state.paused = false;
    }
  }

  function togglePause() {
    if (state.finished) return;
    state.paused = !state.paused;
    updatePauseUI();
    if (state.paused) {
      blurNativeInput();
    } else {
      focusNativeInput();
    }
  }

  function updatePauseUI() {
    pauseOverlay.classList.toggle('hidden', !state.paused);
    pauseOverlay.setAttribute('aria-hidden', String(!state.paused));
    pauseBtn.textContent = state.paused ? '▶' : '⏸';
    pauseBtn.setAttribute(
      'aria-label',
      state.paused ? 'Empezar o reanudar crucigrama' : 'Pausar crucigrama'
    );
    const isFreshStart = state.seconds === 0 && getFilledCellsCount() === 0;
    if (pauseTitleEl) {
      pauseTitleEl.textContent = isFreshStart
        ? '¿Lista para resolver?'
        : 'Juego en pausa';
    }
    resumeBtn.textContent = isFreshStart ? 'Empezar juego' : 'Reanudar';
  }

  function handleVictory() {
    state.finished = true;
    stopTimer();
    blurNativeInput();
    const { isNewRecord } = recordVictoryStats(state.themeId, state.seconds);
    saveState();
    renderStats();

    const theme = CrosswordEngine.THEMES[state.themeId];
    const nextThemeId = peekNextThemeId();
    const nextTheme = nextThemeId ? CrosswordEngine.THEMES[nextThemeId] : null;

    winModalEmoji.textContent = isNewRecord ? '🏆' : '🎉';
    winModalTitle.textContent = isNewRecord
      ? '¡Nuevo récord!'
      : '¡Crucigrama completado!';
    winModalMessage.textContent = isNewRecord
      ? 'Resolviste todas las palabras en tu mejor tiempo para esta temática.'
      : '¡Completaste todo el crucigrama correctamente!';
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
    statsListEl.innerHTML = Object.values(CrosswordEngine.THEMES)
      .map((theme) => {
        const item = stats[theme.id] || { gamesWon: 0, bestTime: null, totalTime: 0 };
        const avgTime =
          item.gamesWon > 0
            ? formatTime(Math.round(item.totalTime / item.gamesWon))
            : '--:--';
        const bestTime =
          typeof item.bestTime === 'number' ? formatTime(item.bestTime) : '--:--';
        const gamesText =
          item.gamesWon === 1 ? '1 completado' : `${item.gamesWon} completados`;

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
    solvedDisplayEl.textContent = `${getSolvedWordsCount()} / ${state.words.length}`;
    hintsDisplayEl.textContent = String(state.hintsUsed);
    timerEl.textContent = formatTime(state.seconds);

    const stats = getStats();
    const themeStats = stats[state.themeId];
    bestTimeEl.textContent =
      themeStats && typeof themeStats.bestTime === 'number'
        ? formatTime(themeStats.bestTime)
        : '--:--';
  }

  function renderActiveClue() {
    const active = getActiveWord();
    if (!active) {
      activeClueTextEl.textContent = 'Toca una casilla para ver su pista';
      return;
    }
    const dirLabel = active.dir === 'H' ? 'Horizontal' : 'Vertical';
    activeClueTextEl.innerHTML = `<span class="cw-clue-tag">${active.number} ${dirLabel}</span> ${active.clue} <span class="cw-clue-len">(${active.clean.length})</span>`;
  }

  function renderBoard() {
    const active = getActiveWord();
    const activeSet = new Set(
      active ? active.cells.map((c) => `${c.row},${c.col}`) : []
    );

    const solvedCellSet = new Set();
    for (const w of state.words) {
      if (isWordSolved(w)) {
        for (const c of w.cells) {
          solvedCellSet.add(`${c.row},${c.col}`);
        }
      }
    }

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (state.solution[r][c] === null) continue;
        const el = cellElements[r]?.[c];
        if (!el) continue;

        const key = `${r},${c}`;
        const isSelected = r === state.selected.row && c === state.selected.col;
        const isInActiveWord = activeSet.has(key);
        const isSolved = solvedCellSet.has(key);
        const isWrong = wrongCells.has(key);

        el.className = 'cw-cell cw-letter';
        if (isSolved) el.classList.add('cw-solved');
        if (isInActiveWord) el.classList.add('cw-in-word');
        if (isSelected) el.classList.add('cw-selected');
        if (isWrong) el.classList.add('cw-wrong');

        const charEl = el.querySelector('.cw-char');
        if (charEl) {
          charEl.textContent = state.grid[r][c] || '';
        }
      }
    }
  }

  function renderCluesList() {
    const active = getActiveWord();

    const buildList = (dir) =>
      state.words
        .filter((w) => w.dir === dir)
        .map((w) => {
          const solved = isWordSolved(w);
          const isActive = active && active.id === w.id;
          return `
            <button type="button" class="cw-clue-item ${isActive ? 'active' : ''} ${solved ? 'solved' : ''}" data-word-id="${w.id}">
              <span class="cw-clue-num">${w.number}.</span>
              <span class="cw-clue-body">${w.clue} <small>(${w.clean.length})</small></span>
            </button>
          `;
        })
        .join('');

    cluesHEl.innerHTML = buildList('H');
    cluesVEl.innerHTML = buildList('V');

    const bindClicks = (container) => {
      container.querySelectorAll('.cw-clue-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const w = state.words.find((item) => item.id === btn.dataset.wordId);
          if (w) selectWord(w);
        });
      });
    };

    bindClicks(cluesHEl);
    bindClicks(cluesVEl);
  }

  function renderAll() {
    renderStats();
    renderBoard();
    renderActiveClue();
    renderCluesList();
  }

  function handleKeydown(e) {
    if (!isActiveView) return;
    if (!statsModalBackdrop.classList.contains('hidden')) {
      if (e.key === 'Escape') closeStatsModal();
      return;
    }
    if (!winModalBackdrop.classList.contains('hidden')) return;
    const confirmBackdrop = document.getElementById('confirm-modal-backdrop');
    if (confirmBackdrop && !confirmBackdrop.classList.contains('hidden')) return;

    if (state.paused || state.finished) return;

    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      handleBackspace();
      return;
    }

    if (e.key === 'Tab' || e.key === 'Enter') {
      e.preventDefault();
      cycleClue(e.shiftKey ? -1 : 1);
      return;
    }

    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const delta = {
        ArrowRight: [0, 1],
        ArrowLeft: [0, -1],
        ArrowDown: [1, 0],
        ArrowUp: [-1, 0],
      }[e.key];
      let r = state.selected.row + delta[0];
      let c = state.selected.col + delta[1];
      while (r >= 0 && r < state.rows && c >= 0 && c < state.cols) {
        if (state.solution[r][c] !== null) {
          state.selected = { row: r, col: c };
          const wordsHere = getWordsAtCell(r, c);
          if (!wordsHere.some((w) => w.dir === state.direction) && wordsHere.length > 0) {
            state.direction = wordsHere[0].dir;
          }
          renderBoard();
          renderActiveClue();
          renderCluesList();
          break;
        }
        r += delta[0];
        c += delta[1];
      }
      return;
    }

    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (document.activeElement === nativeInputEl) return;
      const normalized = CrosswordEngine.normalizeWord(e.key);
      if (normalized.length === 1) {
        e.preventDefault();
        handleLetterInput(normalized);
      }
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;

    currentThemeEmojiEl = document.getElementById('cw-current-theme-emoji');
    currentThemeNameEl = document.getElementById('cw-current-theme-name');
    currentThemeIndexEl = document.getElementById('cw-current-theme-index');
    solvedDisplayEl = document.getElementById('cw-solved-display');
    hintsDisplayEl = document.getElementById('cw-hints-display');
    bestTimeEl = document.getElementById('cw-best-time-display');
    timerEl = document.getElementById('cw-timer-display');
    pauseBtn = document.getElementById('cw-pause-btn');
    resetBtn = document.getElementById('cw-reset-btn');
    resumeBtn = document.getElementById('cw-resume-btn');
    pauseOverlay = document.getElementById('cw-pause-overlay');
    pauseTitleEl = document.getElementById('cw-pause-title');
    activeClueTextEl = document.getElementById('cw-active-clue-text');
    prevClueBtn = document.getElementById('cw-prev-clue-btn');
    nextClueBtn = document.getElementById('cw-next-clue-btn');
    boardEl = document.getElementById('cw-board');
    nativeInputEl = document.getElementById('cw-native-input');
    cluesHEl = document.getElementById('cw-clues-h');
    cluesVEl = document.getElementById('cw-clues-v');
    checkBtn = document.getElementById('cw-check-btn');
    hintBtn = document.getElementById('cw-hint-btn');
    newGameBtn = document.getElementById('cw-new-game-btn');
    statsBtn = document.getElementById('cw-stats-btn');

    winModalBackdrop = document.getElementById('cw-win-modal-backdrop');
    winModalEmoji = document.getElementById('cw-win-emoji');
    winModalTitle = document.getElementById('cw-win-title');
    winModalMessage = document.getElementById('cw-win-message');
    winModalTheme = document.getElementById('cw-win-theme');
    winModalTime = document.getElementById('cw-win-time');
    winModalHints = document.getElementById('cw-win-hints');
    winModalNewBtn = document.getElementById('cw-win-new-btn');
    winModalMenuBtn = document.getElementById('cw-win-menu-btn');

    statsModalBackdrop = document.getElementById('cw-stats-modal-backdrop');
    statsListEl = document.getElementById('cw-stats-list');
    statsCloseBtn = document.getElementById('cw-stats-close-btn');
    statsOkBtn = document.getElementById('cw-stats-ok-btn');
    resetStatsBtn = document.getElementById('cw-reset-stats-btn');

    // Entrada con teclado nativo del dispositivo (celular, tablet y PC)
    if (nativeInputEl) {
      nativeInputEl.addEventListener('input', (e) => {
        if (state.paused || state.finished) {
          nativeInputEl.value = ' ';
          return;
        }
        const raw = nativeInputEl.value || '';
        nativeInputEl.value = ' ';
        if (e.inputType === 'deleteContentBackward' || raw === '') {
          handleBackspace();
          return;
        }
        const normalized = CrosswordEngine.normalizeWord(raw);
        for (const ch of normalized) {
          handleLetterInput(ch);
        }
      });
    }

    pauseBtn.addEventListener('click', togglePause);
    resetBtn.addEventListener('click', resetCurrentGame);
    resumeBtn.addEventListener('click', togglePause);
    prevClueBtn.addEventListener('click', () => cycleClue(-1));
    nextClueBtn.addEventListener('click', () => cycleClue(1));
    checkBtn.addEventListener('click', handleCheck);
    hintBtn.addEventListener('click', handleHint);
    newGameBtn.addEventListener('click', () => {
      const filled = getFilledCellsCount();
      if (filled > 0 && !state.finished) {
        const wasRunning = !state.paused;
        if (wasRunning) state.paused = true;
        if (typeof window.showConfirmModal === 'function') {
          window.showConfirmModal({
            emoji: '🔀',
            title: '¿Cambiar de crucigrama?',
            message: 'Pasarás a una nueva temática y se perderá el avance actual.',
            confirmText: 'Sí, cambiar',
            onCancel: () => {
              if (wasRunning) state.paused = false;
            },
            onConfirm: () => startNewGame(advanceToNextRandomTheme(state.themeId)),
          });
          return;
        }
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
      if (confirm('¿Quieres reiniciar todos los récords de Crucigramas?')) {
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

    document.addEventListener('keydown', handleKeydown);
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
    blurNativeInput();
    if (initialized && !state.finished) {
      saveState();
    }
  }

  return {
    init,
    open,
    close,
    getSavedSummary,
  };
})();
