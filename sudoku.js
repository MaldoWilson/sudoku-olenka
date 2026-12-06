/**
 * Motor de Sudoku: generación de tableros válidos, validación de solución única
 * y creación de puzzles por nivel de dificultad (fácil, medio, difícil).
 */

const SudokuEngine = (() => {
  const DIFFICULTIES = {
    facil: { label: 'Fácil', clues: 42, maxHints: 5 },
    medio: { label: 'Medio', clues: 34, maxHints: 3 },
    dificil: { label: 'Difícil', clues: 26, maxHints: 2 },
  };

  function createEmptyBoard() {
    return Array.from({ length: 9 }, () => Array(9).fill(0));
  }

  function cloneBoard(board) {
    return board.map((row) => [...row]);
  }

  function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function isValidPlacement(board, row, col, num) {
    for (let i = 0; i < 9; i++) {
      if (board[row][i] === num) return false;
      if (board[i][col] === num) return false;
    }
    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;
    for (let r = boxRow; r < boxRow + 3; r++) {
      for (let c = boxCol; c < boxCol + 3; c++) {
        if (board[r][c] === num) return false;
      }
    }
    return true;
  }

  /**
   * Encuentra la celda vacía con menos candidatos posibles (heurística MRV)
   * para acelerar drásticamente el solver y el conteo de soluciones.
   */
  function findBestEmptyCell(board) {
    let best = null;
    let minCandidates = 10;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) continue;

        const used = new Uint8Array(10);
        for (let i = 0; i < 9; i++) {
          used[board[r][i]] = 1;
          used[board[i][c]] = 1;
        }
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        for (let rr = br; rr < br + 3; rr++) {
          for (let cc = bc; cc < bc + 3; cc++) {
            used[board[rr][cc]] = 1;
          }
        }

        const candidates = [];
        for (let n = 1; n <= 9; n++) {
          if (!used[n]) candidates.push(n);
        }

        if (candidates.length === 0) {
          return { row: r, col: c, candidates };
        }
        if (candidates.length < minCandidates) {
          minCandidates = candidates.length;
          best = { row: r, col: c, candidates };
          if (minCandidates === 1) return best;
        }
      }
    }
    return best;
  }

  /**
   * Genera un tablero completo de Sudoku 9x9 válido de forma aleatoria.
   */
  function generateSolvedBoard() {
    const board = createEmptyBoard();

    function fill() {
      const cell = findBestEmptyCell(board);
      if (!cell) return true;
      if (cell.candidates.length === 0) return false;

      const nums = shuffle(cell.candidates);
      for (const num of nums) {
        board[cell.row][cell.col] = num;
        if (fill()) return true;
        board[cell.row][cell.col] = 0;
      }
      return false;
    }

    fill();
    return board;
  }

  /**
   * Cuenta cuántas soluciones tiene un tablero, deteniéndose al alcanzar `limit`.
   */
  function countSolutions(board, limit = 2) {
    const copy = cloneBoard(board);
    let count = 0;

    function solve() {
      if (count >= limit) return;
      const cell = findBestEmptyCell(copy);
      if (!cell) {
        count++;
        return;
      }
      if (cell.candidates.length === 0) return;

      for (const num of cell.candidates) {
        copy[cell.row][cell.col] = num;
        solve();
        copy[cell.row][cell.col] = 0;
        if (count >= limit) return;
      }
    }

    solve();
    return count;
  }

  /**
   * Genera un puzzle con solución única según el nivel de dificultad.
   * @param {'facil' | 'medio' | 'dificil'} difficulty
   */
  function generatePuzzle(difficulty = 'facil') {
    const config = DIFFICULTIES[difficulty] || DIFFICULTIES.facil;
    const solution = generateSolvedBoard();
    const puzzle = cloneBoard(solution);

    const positions = shuffle(
      Array.from({ length: 81 }, (_, idx) => [Math.floor(idx / 9), idx % 9])
    );

    let remainingClues = 81;
    const targetClues = config.clues;

    for (const [r, c] of positions) {
      if (remainingClues <= targetClues) break;

      const backup = puzzle[r][c];
      puzzle[r][c] = 0;

      if (countSolutions(puzzle, 2) !== 1) {
        puzzle[r][c] = backup;
      } else {
        remainingClues--;
      }
    }

    return {
      difficulty,
      puzzle,
      solution,
      clues: remainingClues,
    };
  }

  /**
   * Devuelve un Set con claves "r,c" de celdas que tienen conflictos directos.
   */
  function getConflicts(board) {
    const conflicts = new Set();

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = board[r][c];
        if (val === 0) continue;

        // Fila y columna
        for (let i = 0; i < 9; i++) {
          if (i !== c && board[r][i] === val) {
            conflicts.add(`${r},${c}`);
            conflicts.add(`${r},${i}`);
          }
          if (i !== r && board[i][c] === val) {
            conflicts.add(`${r},${c}`);
            conflicts.add(`${i},${c}`);
          }
        }

        // Subcuadrícula 3x3
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        for (let rr = br; rr < br + 3; rr++) {
          for (let cc = bc; cc < bc + 3; cc++) {
            if ((rr !== r || cc !== c) && board[rr][cc] === val) {
              conflicts.add(`${r},${c}`);
              conflicts.add(`${rr},${cc}`);
            }
          }
        }
      }
    }

    return conflicts;
  }

  function isBoardSolved(board, solution) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== solution[r][c]) return false;
      }
    }
    return true;
  }

  return {
    DIFFICULTIES,
    createEmptyBoard,
    cloneBoard,
    isValidPlacement,
    generateSolvedBoard,
    countSolutions,
    generatePuzzle,
    getConflicts,
    isBoardSolved,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = SudokuEngine;
}
