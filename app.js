(() => {
  const STORAGE_KEYS = {
    STATE: 'sudoku_current_game_v1',
    BEST_TIMES: 'sudoku_best_times_v1',
    STATS: 'sudoku_stats_v1',
    THEME: 'sudoku_theme_v1',
    PLAYED: 'sudoku_played_puzzles_v1',
  };

  const MAX_PLAYED_HISTORY = 500;

  const SCORE_RULES = {
    facil: { cell: 100, win: 500, targetSec: 600 },
    medio: { cell: 150, win: 1000, targetSec: 900 },
    dificil: { cell: 250, win: 2000, targetSec: 1200 },
  };

  const MAX_MISTAKES = 3;

  // Referencias al DOM
  const boardEl = document.getElementById('sudoku-board');
  const numpadEl = document.getElementById('numpad');
  const diffButtons = document.querySelectorAll('.diff-btn');
  const scoreEl = document.getElementById('score-display');
  const mistakesEl = document.getElementById('mistakes-display');
  const bestTimeEl = document.getElementById('best-time-display');
  const timerEl = document.getElementById('timer-display');
  const pauseBtn = document.getElementById('pause-btn');
  const sudokuResetBtn = document.getElementById('sudoku-reset-btn');
  const resumeBtn = document.getElementById('resume-btn');
  const pauseOverlay = document.getElementById('pause-overlay');
  const pauseTitleEl = document.getElementById('sudoku-pause-title');

  const undoBtn = document.getElementById('undo-btn');
  const eraseBtn = document.getElementById('erase-btn');
  const notesBtn = document.getElementById('notes-btn');
  const notesBadge = document.getElementById('notes-badge');
  const hintBtn = document.getElementById('hint-btn');
  const hintsBadge = document.getElementById('hints-badge');
  const newGameBtn = document.getElementById('new-game-btn');

  const statsBtn = document.getElementById('stats-btn');
  const statsModalBackdrop = document.getElementById('stats-modal-backdrop');
  const statsLevelsList = document.getElementById('stats-levels-list');
  const statsCloseBtn = document.getElementById('stats-close-btn');
  const statsOkBtn = document.getElementById('stats-ok-btn');
  const resetStatsBtn = document.getElementById('reset-stats-btn');

  const themeToggleBtns = document.querySelectorAll('.theme-toggle-btn');
  const themeIcons = document.querySelectorAll('.theme-icon');

  // Referencias de navegación entre vistas
  const viewMenu = document.getElementById('view-menu');
  const viewSudoku = document.getElementById('view-sudoku');
  const viewWordSearch = document.getElementById('view-wordsearch');
  const viewCrossword = document.getElementById('view-crossword');
  const openSudokuBtn = document.getElementById('open-sudoku-btn');
  const openWordSearchBtn = document.getElementById('open-wordsearch-btn');
  const openCrosswordBtn = document.getElementById('open-crossword-btn');
  const sudokuBackBtn = document.getElementById('sudoku-back-btn');
  const wsBackBtn = document.getElementById('ws-back-btn');
  const cwBackBtn = document.getElementById('cw-back-btn');
  const menuSudokuBadge = document.getElementById('menu-sudoku-badge');
  const menuWsBadge = document.getElementById('menu-ws-badge');
  const menuCwBadge = document.getElementById('menu-cw-badge');

  let currentView = 'menu';
  let sudokuInitialized = false;

  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalEmoji = document.getElementById('modal-emoji');
  const modalTitle = document.getElementById('modal-title');
  const modalMessage = document.getElementById('modal-message');
  const modalDifficulty = document.getElementById('modal-difficulty');
  const modalScore = document.getElementById('modal-score');
  const modalTime = document.getElementById('modal-time');
  const modalMistakes = document.getElementById('modal-mistakes');
  const modalPrimaryBtn = document.getElementById('modal-primary-btn');
  const modalSecondaryBtn = document.getElementById('modal-secondary-btn');

  // Modal de confirmación reutilizable
  const confirmModalBackdrop = document.getElementById('confirm-modal-backdrop');
  const confirmModalEmoji = document.getElementById('confirm-modal-emoji');
  const confirmModalTitle = document.getElementById('confirm-modal-title');
  const confirmModalMessage = document.getElementById('confirm-modal-message');
  const confirmCancelBtn = document.getElementById('confirm-cancel-btn');
  const confirmOkBtn = document.getElementById('confirm-ok-btn');
  let confirmCallback = null;
  let confirmCancelCallback = null;

  function closeConfirmModal(runCancel = false) {
    confirmModalBackdrop.classList.add('hidden');
    const cancelCb = confirmCancelCallback;
    confirmCallback = null;
    confirmCancelCallback = null;
    if (runCancel && typeof cancelCb === 'function') {
      cancelCb();
    }
  }

  function showConfirmModal({
    emoji = '↺',
    title = '¿Estás segura?',
    message = '',
    confirmText = 'Sí, continuar',
    onConfirm,
    onCancel,
  }) {
    confirmModalEmoji.textContent = emoji;
    confirmModalTitle.textContent = title;
    confirmModalMessage.textContent = message;
    confirmOkBtn.textContent = confirmText;
    confirmCallback = onConfirm || null;
    confirmCancelCallback = onCancel || null;
    confirmModalBackdrop.classList.remove('hidden');
  }

  confirmCancelBtn.addEventListener('click', () => closeConfirmModal(true));
  confirmOkBtn.addEventListener('click', () => {
    const cb = confirmCallback;
    closeConfirmModal(false);
    if (typeof cb === 'function') cb();
  });
  confirmModalBackdrop.addEventListener('click', (e) => {
    if (e.target === confirmModalBackdrop) closeConfirmModal(true);
  });
  window.showConfirmModal = showConfirmModal;

  // Estado del juego
  let state = {
    difficulty: 'facil',
    puzzle: [],
    solution: [],
    board: [],
    notes: [],
    selected: { row: 0, col: 0 },
    notesMode: false,
    score: 0,
    scoredCells: [],
    mistakes: 0,
    ignoreMistakeLimit: false,
    hintsLeft: 5,
    seconds: 0,
    paused: false,
    pausedByStatsModal: false,
    finished: false,
    history: [],
  };

  let timerId = null;
  let cellElements = [];

  function createEmptyNotes() {
    return Array.from({ length: 9 }, () =>
      Array.from({ length: 9 }, () => [])
    );
  }

  function cloneNotes(notes) {
    return notes.map((row) => row.map((cellNotes) => [...cellNotes]));
  }

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function createDefaultStats() {
    return {
      facil: { gamesWon: 0, bestTime: null, totalTime: 0, bestScore: 0 },
      medio: { gamesWon: 0, bestTime: null, totalTime: 0, bestScore: 0 },
      dificil: { gamesWon: 0, bestTime: null, totalTime: 0, bestScore: 0 },
    };
  }

  function getStats() {
    const base = createDefaultStats();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.STATS));
      if (saved) {
        for (const key of ['facil', 'medio', 'dificil']) {
          if (saved[key]) {
            base[key] = { ...base[key], ...saved[key] };
          }
        }
        return base;
      }
      // Migrar mejores tiempos previos si existieran
      const legacyBest = JSON.parse(localStorage.getItem(STORAGE_KEYS.BEST_TIMES));
      if (legacyBest) {
        for (const key of ['facil', 'medio', 'dificil']) {
          if (typeof legacyBest[key] === 'number') {
            base[key].bestTime = legacyBest[key];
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
      // Ignorar si storage no está disponible
    }
  }

  function recordVictoryStats(difficulty, seconds, score) {
    const stats = getStats();
    const level = stats[difficulty] || {
      gamesWon: 0,
      bestTime: null,
      totalTime: 0,
      bestScore: 0,
    };

    const isNewTimeRecord = level.bestTime === null || seconds < level.bestTime;
    const isNewScoreRecord = score > level.bestScore;

    level.gamesWon += 1;
    level.totalTime += seconds;
    if (isNewTimeRecord) level.bestTime = seconds;
    if (isNewScoreRecord) level.bestScore = score;

    stats[difficulty] = level;
    saveStats(stats);

    return { isNewTimeRecord, isNewScoreRecord };
  }

  function saveState() {
    try {
      const serializable = {
        difficulty: state.difficulty,
        puzzle: state.puzzle,
        solution: state.solution,
        board: state.board,
        notes: state.notes,
        score: state.score,
        scoredCells: state.scoredCells,
        mistakes: state.mistakes,
        ignoreMistakeLimit: state.ignoreMistakeLimit,
        hintsLeft: state.hintsLeft,
        seconds: state.seconds,
        finished: state.finished,
      };
      localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(serializable));
    } catch {
      // Ignorar si storage no está disponible
    }
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STATE);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (
        !saved ||
        !Array.isArray(saved.board) ||
        saved.board.length !== 9 ||
        saved.finished
      ) {
        return false;
      }

      state.difficulty = saved.difficulty || 'facil';
      state.puzzle = saved.puzzle;
      state.solution = saved.solution;
      state.board = saved.board;
      state.notes = saved.notes || createEmptyNotes();
      state.score = typeof saved.score === 'number' ? saved.score : 0;
      state.scoredCells = Array.isArray(saved.scoredCells) ? saved.scoredCells : [];
      state.mistakes = saved.mistakes || 0;
      state.ignoreMistakeLimit = Boolean(saved.ignoreMistakeLimit);
      state.hintsLeft =
        typeof saved.hintsLeft === 'number'
          ? saved.hintsLeft
          : SudokuEngine.DIFFICULTIES[state.difficulty].maxHints;
      state.seconds = saved.seconds || 0;
      state.paused = false;
      state.pausedByStatsModal = false;
      state.finished = false;
      state.notesMode = false;
      state.history = [];
      state.selected = findFirstEditableCell();
      return true;
    } catch {
      return false;
    }
  }

  function findFirstEditableCell() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (state.puzzle[r][c] === 0) return { row: r, col: c };
      }
    }
    return { row: 0, col: 0 };
  }

  // Construcción inicial del tablero y teclado numérico
  function buildBoardDOM() {
    boardEl.innerHTML = '';
    cellElements = Array.from({ length: 9 }, () => Array(9).fill(null));

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('tabindex', '0');
        cell.addEventListener('click', () => selectCell(r, c));
        boardEl.appendChild(cell);
        cellElements[r][c] = cell;
      }
    }
  }

  function buildNumpadDOM() {
    numpadEl.innerHTML = '';
    for (let n = 1; n <= 9; n++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-btn';
      btn.dataset.num = String(n);
      btn.innerHTML = `<span class="num-digit">${n}</span><span class="num-left" id="num-left-${n}">9</span>`;
      btn.addEventListener('click', () => handleNumberInput(n));
      numpadEl.appendChild(btn);
    }
  }

  // Temporizador
  function startTimer() {
    stopTimer();
    timerId = setInterval(() => {
      if (currentView === 'sudoku' && !state.paused && !state.finished) {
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

  function getBoardSignature(board) {
    return board.map((row) => row.join('')).join('');
  }

  function getPlayedPuzzlesMap() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.PLAYED));
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  }

  function recordPlayedPuzzle(difficulty, signature) {
    const map = getPlayedPuzzlesMap();
    const list = Array.isArray(map[difficulty]) ? map[difficulty] : [];
    if (!list.includes(signature)) {
      list.push(signature);
      if (list.length > MAX_PLAYED_HISTORY) {
        list.shift();
      }
      map[difficulty] = list;
      try {
        localStorage.setItem(STORAGE_KEYS.PLAYED, JSON.stringify(map));
      } catch {
        // Ignorar si storage no está disponible
      }
    }
  }

  function generateUniquePuzzle(difficulty) {
    const map = getPlayedPuzzlesMap();
    const playedSet = new Set(Array.isArray(map[difficulty]) ? map[difficulty] : []);
    let generated = SudokuEngine.generatePuzzle(difficulty);
    let signature = getBoardSignature(generated.puzzle);

    for (let attempt = 0; attempt < 25 && playedSet.has(signature); attempt++) {
      generated = SudokuEngine.generatePuzzle(difficulty);
      signature = getBoardSignature(generated.puzzle);
    }

    recordPlayedPuzzle(difficulty, signature);
    return generated;
  }

  function startNewGame(difficulty = state.difficulty) {
    const generated = generateUniquePuzzle(difficulty);
    const config = SudokuEngine.DIFFICULTIES[difficulty];

    state.difficulty = difficulty;
    state.puzzle = generated.puzzle;
    state.solution = generated.solution;
    state.board = SudokuEngine.cloneBoard(generated.puzzle);
    state.notes = createEmptyNotes();
    state.selected = findFirstEditableCell();
    state.notesMode = false;
    state.score = 0;
    state.scoredCells = [];
    state.mistakes = 0;
    state.ignoreMistakeLimit = false;
    state.hintsLeft = config.maxHints;
    state.seconds = 0;
    state.paused = true;
    state.pausedByStatsModal = false;
    state.finished = false;
    state.history = [];

    hideModal();
    updatePauseUI();
    updateDifficultyUI();
    renderAll();
    saveState();
    startTimer();
  }

  function resetCurrentGame() {
    const wasRunning = !state.paused && !state.finished;
    if (wasRunning) {
      state.paused = true;
    }

    showConfirmModal({
      emoji: '↺',
      title: '¿Reiniciar este Sudoku?',
      message: 'Se borrarán tus avances actuales y el tiempo volverá a 00:00.',
      confirmText: 'Sí, reiniciar',
      onCancel: () => {
        if (wasRunning) {
          state.paused = false;
        }
      },
      onConfirm: () => {
        const config = SudokuEngine.DIFFICULTIES[state.difficulty];
        state.board = SudokuEngine.cloneBoard(state.puzzle);
        state.notes = createEmptyNotes();
        state.selected = findFirstEditableCell();
        state.notesMode = false;
        state.score = 0;
        state.scoredCells = [];
        state.mistakes = 0;
        state.ignoreMistakeLimit = false;
        state.hintsLeft = config.maxHints;
        state.seconds = 0;
        state.paused = true;
        state.pausedByStatsModal = false;
        state.finished = false;
        state.history = [];

        hideModal();
        updatePauseUI();
        renderAll();
        saveState();
        startTimer();
      },
    });
  }

  function pushHistory() {
    state.history.push({
      board: SudokuEngine.cloneBoard(state.board),
      notes: cloneNotes(state.notes),
    });
    if (state.history.length > 60) {
      state.history.shift();
    }
  }

  function selectCell(row, col) {
    if (state.paused || state.finished) return;
    state.selected = { row, col };
    renderBoard();
  }

  function clearRelatedNotes(row, col, num) {
    for (let i = 0; i < 9; i++) {
      state.notes[row][i] = state.notes[row][i].filter((n) => n !== num);
      state.notes[i][col] = state.notes[i][col].filter((n) => n !== num);
    }
    const br = Math.floor(row / 3) * 3;
    const bc = Math.floor(col / 3) * 3;
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) {
        state.notes[r][c] = state.notes[r][c].filter((n) => n !== num);
      }
    }
  }

  function handleNumberInput(num) {
    if (state.paused || state.finished) return;
    const { row, col } = state.selected;
    if (state.puzzle[row][col] !== 0) return;

    if (state.notesMode) {
      if (state.board[row][col] !== 0) return;
      pushHistory();
      const cellNotes = state.notes[row][col];
      const idx = cellNotes.indexOf(num);
      if (idx >= 0) {
        cellNotes.splice(idx, 1);
      } else {
        cellNotes.push(num);
        cellNotes.sort((a, b) => a - b);
      }
      renderAll();
      saveState();
      return;
    }

    if (state.board[row][col] === num) return;

    pushHistory();
    state.board[row][col] = num;
    state.notes[row][col] = [];

    const isCorrect = state.solution[row][col] === num;
    if (isCorrect) {
      clearRelatedNotes(row, col, num);
      const cellKey = `${row},${col}`;
      if (!state.scoredCells.includes(cellKey)) {
        state.scoredCells.push(cellKey);
        const rules = SCORE_RULES[state.difficulty] || SCORE_RULES.facil;
        state.score += rules.cell;
      }
    } else {
      state.mistakes++;
      state.score = Math.max(0, state.score - 50);
    }

    animateCell(row, col);
    renderAll();
    saveState();

    if (!isCorrect && !state.ignoreMistakeLimit && state.mistakes >= MAX_MISTAKES) {
      showGameOverModal();
      return;
    }

    if (SudokuEngine.isBoardSolved(state.board, state.solution)) {
      handleVictory();
    }
  }

  function handleErase() {
    if (state.paused || state.finished) return;
    const { row, col } = state.selected;
    if (state.puzzle[row][col] !== 0) return;
    if (state.board[row][col] === 0 && state.notes[row][col].length === 0) return;

    pushHistory();
    state.board[row][col] = 0;
    state.notes[row][col] = [];
    renderAll();
    saveState();
  }

  function handleUndo() {
    if (state.paused || state.finished || state.history.length === 0) return;
    const prev = state.history.pop();
    state.board = prev.board;
    state.notes = prev.notes;
    renderAll();
    saveState();
  }

  function toggleNotesMode() {
    if (state.paused || state.finished) return;
    state.notesMode = !state.notesMode;
    renderControls();
  }

  function handleHint() {
    if (state.paused || state.finished || state.hintsLeft <= 0) return;

    let target = null;
    const { row, col } = state.selected;

    if (
      state.puzzle[row][col] === 0 &&
      state.board[row][col] !== state.solution[row][col]
    ) {
      target = { row, col };
    } else {
      const candidates = [];
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (state.board[r][c] !== state.solution[r][c]) {
            candidates.push({ row: r, col: c });
          }
        }
      }
      if (candidates.length === 0) return;
      target = candidates[Math.floor(Math.random() * candidates.length)];
    }

    pushHistory();
    const correctVal = state.solution[target.row][target.col];
    state.board[target.row][target.col] = correctVal;
    state.notes[target.row][target.col] = [];
    clearRelatedNotes(target.row, target.col, correctVal);
    const cellKey = `${target.row},${target.col}`;
    if (!state.scoredCells.includes(cellKey)) {
      state.scoredCells.push(cellKey);
    }
    state.score = Math.max(0, state.score - 25);
    state.selected = target;
    state.hintsLeft--;

    animateCell(target.row, target.col);
    renderAll();
    saveState();

    if (SudokuEngine.isBoardSolved(state.board, state.solution)) {
      handleVictory();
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
      state.paused ? 'Empezar o reanudar partida' : 'Pausar partida'
    );
    const isFreshStart = state.seconds === 0 && state.history.length === 0;
    if (pauseTitleEl) {
      pauseTitleEl.textContent = isFreshStart
        ? '¿Lista para jugar?'
        : 'Juego en pausa';
    }
    resumeBtn.textContent = isFreshStart ? 'Empezar juego' : 'Reanudar';
  }

  function animateCell(row, col) {
    const el = cellElements[row][col];
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function handleVictory() {
    state.finished = true;
    stopTimer();

    const rules = SCORE_RULES[state.difficulty] || SCORE_RULES.facil;
    const timeBonus = Math.max(0, (rules.targetSec - state.seconds) * 2);
    const perfectBonus = state.mistakes === 0 ? 300 : 0;
    state.score += rules.win + timeBonus + perfectBonus;

    const { isNewTimeRecord, isNewScoreRecord } = recordVictoryStats(
      state.difficulty,
      state.seconds,
      state.score
    );
    saveState();
    renderStats();

    const isRecord = isNewTimeRecord || isNewScoreRecord;
    modalEmoji.textContent = isRecord ? '🏆' : '🎉';
    modalTitle.textContent = isRecord
      ? '¡Nuevo récord!'
      : '¡Sudoku completado!';
    modalMessage.textContent = isNewScoreRecord && isNewTimeRecord
      ? 'Superaste tu mejor tiempo y tu mejor puntaje en este nivel.'
      : isNewScoreRecord
      ? 'Lograste tu mejor puntaje en este nivel.'
      : isNewTimeRecord
      ? 'Superaste tu mejor tiempo en este nivel.'
      : 'Resolviste el tablero correctamente.';
    modalDifficulty.textContent = SudokuEngine.DIFFICULTIES[state.difficulty].label;
    modalScore.textContent = state.score.toLocaleString('es-ES');
    modalTime.textContent = formatTime(state.seconds);
    modalMistakes.textContent = String(state.mistakes);

    modalSecondaryBtn.classList.add('hidden');
    modalPrimaryBtn.textContent = 'Jugar de nuevo';
    modalBackdrop.classList.remove('hidden');
  }

  function showGameOverModal() {
    state.paused = true;
    modalEmoji.textContent = '😅';
    modalTitle.textContent = 'Demasiados errores';
    modalMessage.textContent =
      'Alcanzaste los 3 errores permitidos. Puedes empezar una partida nueva o continuar practicando.';
    modalDifficulty.textContent = SudokuEngine.DIFFICULTIES[state.difficulty].label;
    modalScore.textContent = state.score.toLocaleString('es-ES');
    modalTime.textContent = formatTime(state.seconds);
    modalMistakes.textContent = `${state.mistakes} / ${MAX_MISTAKES}`;

    modalSecondaryBtn.classList.remove('hidden');
    modalPrimaryBtn.textContent = 'Nuevo juego';
    modalBackdrop.classList.remove('hidden');
  }

  function hideModal() {
    modalBackdrop.classList.add('hidden');
  }

  function renderStatsModal() {
    const stats = getStats();
    const order = ['facil', 'medio', 'dificil'];
    statsLevelsList.innerHTML = order
      .map((key) => {
        const label = SudokuEngine.DIFFICULTIES[key].label;
        const item = stats[key];
        const avgTime =
          item.gamesWon > 0
            ? formatTime(Math.round(item.totalTime / item.gamesWon))
            : '--:--';
        const bestTime =
          typeof item.bestTime === 'number' ? formatTime(item.bestTime) : '--:--';
        const bestScore =
          item.bestScore > 0 ? item.bestScore.toLocaleString('es-ES') : '0';
        const gamesText =
          item.gamesWon === 1 ? '1 ganada' : `${item.gamesWon} ganadas`;

        return `
          <div class="level-stat-card">
            <div class="level-stat-header">
              <span class="level-stat-title">${label}</span>
              <span class="level-stat-games">${gamesText}</span>
            </div>
            <div class="level-stat-grid">
              <div class="level-metric">
                <span>Mejor puntaje</span>
                <strong>${bestScore}</strong>
              </div>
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

  // Renderizado
  function updateDifficultyUI() {
    diffButtons.forEach((btn) => {
      const isActive = btn.dataset.difficulty === state.difficulty;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
  }

  function renderStats() {
    scoreEl.textContent = state.score.toLocaleString('es-ES');
    mistakesEl.textContent = state.ignoreMistakeLimit
      ? String(state.mistakes)
      : `${state.mistakes} / ${MAX_MISTAKES}`;
    mistakesEl.classList.toggle(
      'danger',
      !state.ignoreMistakeLimit && state.mistakes >= MAX_MISTAKES - 1
    );

    timerEl.textContent = formatTime(state.seconds);

    const stats = getStats();
    const levelStats = stats[state.difficulty];
    bestTimeEl.textContent =
      levelStats && typeof levelStats.bestTime === 'number'
        ? formatTime(levelStats.bestTime)
        : '--:--';
  }

  function renderControls() {
    undoBtn.disabled = state.history.length === 0;
    notesBtn.classList.toggle('active', state.notesMode);
    notesBtn.setAttribute('aria-pressed', String(state.notesMode));
    notesBadge.textContent = state.notesMode ? 'ON' : 'OFF';

    hintsBadge.textContent = String(state.hintsLeft);
    hintBtn.disabled = state.hintsLeft <= 0;

    // Contar cuántos dígitos correctos quedan por colocar
    const counts = Array(10).fill(0);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = state.board[r][c];
        if (val !== 0 && val === state.solution[r][c]) {
          counts[val]++;
        }
      }
    }

    for (let n = 1; n <= 9; n++) {
      const remaining = Math.max(0, 9 - counts[n]);
      const leftEl = document.getElementById(`num-left-${n}`);
      const btn = numpadEl.querySelector(`[data-num="${n}"]`);
      if (leftEl) leftEl.textContent = remaining > 0 ? String(remaining) : '✓';
      if (btn) btn.classList.toggle('completed', remaining === 0);
    }
  }

  function renderBoard() {
    const conflicts = SudokuEngine.getConflicts(state.board);
    const { row: selR, col: selC } = state.selected;
    const selectedVal = state.board[selR][selC];
    const selBoxR = Math.floor(selR / 3);
    const selBoxC = Math.floor(selC / 3);

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = cellElements[r][c];
        const val = state.board[r][c];
        const isGiven = state.puzzle[r][c] !== 0;
        const isSelected = r === selR && c === selC;
        const isRelated =
          !isSelected &&
          (r === selR ||
            c === selC ||
            (Math.floor(r / 3) === selBoxR && Math.floor(c / 3) === selBoxC));
        const isSameNumber = !isSelected && selectedVal !== 0 && val === selectedVal;
        const isWrong =
          !isGiven && val !== 0 && val !== state.solution[r][c];
        const hasConflict = conflicts.has(`${r},${c}`);

        cell.className = 'cell';
        if (isGiven) cell.classList.add('given');
        if (isRelated) cell.classList.add('related');
        if (isSameNumber) cell.classList.add('same-number');
        if (isSelected) cell.classList.add('selected');
        if (isWrong || hasConflict) cell.classList.add('error');

        if (val !== 0) {
          cell.textContent = String(val);
        } else {
          const cellNotes = state.notes[r][c];
          if (cellNotes.length > 0) {
            let html = '<div class="notes-grid">';
            for (let n = 1; n <= 9; n++) {
              html += `<span class="note-item">${
                cellNotes.includes(n) ? n : ''
              }</span>`;
            }
            html += '</div>';
            cell.innerHTML = html;
          } else {
            cell.textContent = '';
          }
        }
      }
    }
  }

  function renderAll() {
    renderStats();
    renderControls();
    renderBoard();
  }

  // Tema claro / oscuro
  const themeColorMeta = document.getElementById('theme-color-meta');

  function syncThemeColor(isDark) {
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#0f1020' : '#f8f5fc');
    }
  }

  function syncThemeIcons(isDark) {
    themeIcons.forEach((icon) => {
      icon.textContent = isDark ? '☀️' : '🌙';
    });
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    const prefersDark =
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = saved ? saved === 'dark' : prefersDark;
    document.body.classList.toggle('dark', isDark);
    syncThemeIcons(isDark);
    syncThemeColor(isDark);
  }

  function toggleTheme() {
    const isDark = document.body.classList.toggle('dark');
    syncThemeIcons(isDark);
    syncThemeColor(isDark);
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    } catch {
      // Ignorar
    }
  }

  // Eventos de UI y teclado
  diffButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextDiff = btn.dataset.difficulty;
      startNewGame(nextDiff);
    });
  });

  undoBtn.addEventListener('click', handleUndo);
  eraseBtn.addEventListener('click', handleErase);
  notesBtn.addEventListener('click', toggleNotesMode);
  hintBtn.addEventListener('click', handleHint);
  newGameBtn.addEventListener('click', () => startNewGame(state.difficulty));
  pauseBtn.addEventListener('click', togglePause);
  sudokuResetBtn.addEventListener('click', resetCurrentGame);
  resumeBtn.addEventListener('click', togglePause);
  themeToggleBtns.forEach((btn) => btn.addEventListener('click', toggleTheme));
  statsBtn.addEventListener('click', openStatsModal);
  statsCloseBtn.addEventListener('click', closeStatsModal);
  statsOkBtn.addEventListener('click', closeStatsModal);
  statsModalBackdrop.addEventListener('click', (e) => {
    if (e.target === statsModalBackdrop) closeStatsModal();
  });
  resetStatsBtn.addEventListener('click', () => {
    if (confirm('¿Quieres reiniciar todos los tiempos y puntajes guardados?')) {
      saveStats(createDefaultStats());
      renderStatsModal();
      renderStats();
    }
  });

  modalPrimaryBtn.addEventListener('click', () => startNewGame(state.difficulty));
  modalSecondaryBtn.addEventListener('click', () => {
    state.ignoreMistakeLimit = true;
    state.paused = false;
    hideModal();
    renderStats();
    saveState();
  });

  document.addEventListener('keydown', (e) => {
    if (!confirmModalBackdrop.classList.contains('hidden')) {
      if (e.key === 'Escape') closeConfirmModal(true);
      return;
    }
    if (currentView !== 'sudoku') return;
    if (!statsModalBackdrop.classList.contains('hidden')) {
      if (e.key === 'Escape') closeStatsModal();
      return;
    }
    if (!modalBackdrop.classList.contains('hidden')) return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      handleUndo();
      return;
    }

    if (e.key === 'p' || e.key === 'P') {
      togglePause();
      return;
    }

    if (state.paused || state.finished) return;

    if (e.key >= '1' && e.key <= '9') {
      handleNumberInput(Number(e.key));
      return;
    }

    if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      e.preventDefault();
      handleErase();
      return;
    }

    if (e.key === 'n' || e.key === 'N') {
      toggleNotesMode();
      return;
    }

    if (e.key === 'h' || e.key === 'H') {
      handleHint();
      return;
    }

    const { row, col } = state.selected;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      selectCell((row + 8) % 9, col);
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      selectCell((row + 1) % 9, col);
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      selectCell(row, (col + 8) % 9);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      selectCell(row, (col + 1) % 9);
    }
  });

  // Navegación entre Menú, Sudoku y Sopas de letras
  function updateMenuBadges() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STATE);
      const saved = raw ? JSON.parse(raw) : null;
      if (saved && !saved.finished && Array.isArray(saved.board)) {
        const diffLabel =
          SudokuEngine.DIFFICULTIES[saved.difficulty]?.label || 'Fácil';
        menuSudokuBadge.textContent = `En curso · ${diffLabel}`;
        menuSudokuBadge.classList.remove('hidden');
      } else {
        menuSudokuBadge.classList.add('hidden');
      }
    } catch {
      menuSudokuBadge.classList.add('hidden');
    }

    if (typeof WordSearchApp !== 'undefined') {
      const wsSummary = WordSearchApp.getSavedSummary();
      if (wsSummary) {
        menuWsBadge.textContent = `En curso · ${wsSummary.foundCount}/${wsSummary.total}`;
        menuWsBadge.classList.remove('hidden');
      } else {
        menuWsBadge.classList.add('hidden');
      }
    }

    if (typeof CrosswordApp !== 'undefined' && menuCwBadge) {
      const cwSummary = CrosswordApp.getSavedSummary();
      if (cwSummary) {
        menuCwBadge.textContent = `En curso · ${cwSummary.solved}/${cwSummary.total}`;
        menuCwBadge.classList.remove('hidden');
      } else {
        menuCwBadge.classList.add('hidden');
      }
    }
  }

  function ensureSudokuReady() {
    if (sudokuInitialized) return;
    sudokuInitialized = true;
    buildBoardDOM();
    buildNumpadDOM();

    if (loadSavedState()) {
      updateDifficultyUI();
      renderAll();
    } else {
      startNewGame('facil');
    }
  }

  function showView(viewName) {
    if (currentView === 'sudoku' && sudokuInitialized && !state.finished) {
      saveState();
      stopTimer();
    }
    if (currentView === 'wordsearch' && typeof WordSearchApp !== 'undefined') {
      WordSearchApp.close();
    }
    if (currentView === 'crossword' && typeof CrosswordApp !== 'undefined') {
      CrosswordApp.close();
    }

    currentView = viewName;
    viewMenu.classList.toggle('hidden', viewName !== 'menu');
    viewSudoku.classList.toggle('hidden', viewName !== 'sudoku');
    viewWordSearch.classList.toggle('hidden', viewName !== 'wordsearch');
    if (viewCrossword) {
      viewCrossword.classList.toggle('hidden', viewName !== 'crossword');
    }

    if (viewName === 'menu') {
      updateMenuBadges();
    } else if (viewName === 'sudoku') {
      ensureSudokuReady();
      if (!state.finished) {
        state.paused = true;
        updatePauseUI();
      }
      startTimer();
    } else if (viewName === 'wordsearch' && typeof WordSearchApp !== 'undefined') {
      WordSearchApp.open();
    } else if (viewName === 'crossword' && typeof CrosswordApp !== 'undefined') {
      CrosswordApp.open();
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  window.showHomeMenu = () => showView('menu');

  openSudokuBtn.addEventListener('click', () => showView('sudoku'));
  openWordSearchBtn.addEventListener('click', () => showView('wordsearch'));
  if (openCrosswordBtn) {
    openCrosswordBtn.addEventListener('click', () => showView('crossword'));
  }
  sudokuBackBtn.addEventListener('click', () => showView('menu'));
  wsBackBtn.addEventListener('click', () => showView('menu'));
  if (cwBackBtn) {
    cwBackBtn.addEventListener('click', () => showView('menu'));
  }

  document.addEventListener('visibilitychange', () => {
    if (
      document.hidden &&
      currentView === 'sudoku' &&
      sudokuInitialized &&
      !state.paused &&
      !state.finished
    ) {
      state.paused = true;
      updatePauseUI();
      saveState();
    }
  });

  // Inicialización: arranca siempre en el menú principal
  initTheme();
  showView('menu');

  // Registrar Service Worker para uso sin conexión (PWA en iPad)
  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignorar si no está disponible
      });
    });
  }
})();
