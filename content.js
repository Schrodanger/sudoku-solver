// Content script for Sudoku Solver (LinkedIn Mini Sudoku)

(function() {
  'use strict';
  
  // Add a floating solve button on Sudoku puzzle pages
  function addFloatingButton() {
    const hasSudoku = document.querySelector('[data-cell-idx]') ||
                      document.querySelector('.sudoku-cell') ||
                      document.querySelector('.sudoku-grid') ||
                      document.querySelector('[data-testid^="cell-"]') ||
                      document.body.innerText.toLowerCase().includes('sudoku');
    
    if (!hasSudoku) return;
    if (document.getElementById('sudoku-solver-btn')) return;
    
    const btn = document.createElement('button');
    btn.id = 'sudoku-solver-btn';
    btn.innerHTML = '🔢 Solve Sudoku';
    btn.onclick = window.solveSudokuPuzzle;
    document.body.appendChild(btn);
  }
  
  // Helper function to simulate click
  function simulateClick(element) {
    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const events = ['mousedown', 'mouseup', 'click'];
    events.forEach(eventType => {
      const event = new MouseEvent(eventType, {
        bubbles: true,
        cancelable: true,
        view: window,
        clientX: centerX,
        clientY: centerY
      });
      element.dispatchEvent(event);
    });
  }
  
  // ===== SOLVER ALGORITHM =====
  function solveSudoku(grid, gridSize, boxRows, boxCols) {
    function isValid(grid, row, col, num) {
      // Check row
      for (let c = 0; c < gridSize; c++) {
        if (grid[row][c] === num) return false;
      }
      
      // Check column
      for (let r = 0; r < gridSize; r++) {
        if (grid[r][col] === num) return false;
      }
      
      // Check box
      const boxStartRow = Math.floor(row / boxRows) * boxRows;
      const boxStartCol = Math.floor(col / boxCols) * boxCols;
      
      for (let r = boxStartRow; r < boxStartRow + boxRows; r++) {
        for (let c = boxStartCol; c < boxStartCol + boxCols; c++) {
          if (grid[r][c] === num) return false;
        }
      }
      
      return true;
    }
    
    function solve(grid) {
      for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
          if (grid[row][col] === 0) {
            for (let num = 1; num <= gridSize; num++) {
              if (isValid(grid, row, col, num)) {
                grid[row][col] = num;
                if (solve(grid)) return true;
                grid[row][col] = 0;
              }
            }
            return false;
          }
        }
      }
      return true;
    }
    
    const solution = grid.map(row => [...row]);
    if (solve(solution)) {
      return solution;
    }
    return null;
  }
  
  // ===== DETECT GRID =====
  function detectGrid() {
    // Try multiple selectors
    let cells = document.querySelectorAll('[data-cell-idx]');
    
    if (cells.length === 0) {
      cells = document.querySelectorAll('.sudoku-cell');
    }
    
    if (cells.length === 0) {
      cells = document.querySelectorAll('[data-testid^="cell-"]');
    }
    
    if (cells.length === 0) {
      return null;
    }
    
    const gridSize = Math.round(Math.sqrt(cells.length));
    
    // Determine box dimensions
    let boxRows, boxCols;
    if (gridSize === 6) {
      boxRows = 2;
      boxCols = 3;
    } else if (gridSize === 9) {
      boxRows = 3;
      boxCols = 3;
    } else if (gridSize === 4) {
      boxRows = 2;
      boxCols = 2;
    } else {
      boxRows = Math.floor(Math.sqrt(gridSize));
      boxCols = Math.ceil(gridSize / boxRows);
    }
    
    return { cells, gridSize, boxRows, boxCols };
  }
  
  // ===== EXTRACT GRID VALUES =====
  function extractGrid(cells, gridSize) {
    const grid = [];
    const cellMap = new Map();
    const fixedCells = new Set();
    
    cells.forEach((cell, index) => {
      // Try to get index from data-cell-idx first, then data-testid
      let cellIndex = index;
      
      const cellIdx = cell.getAttribute('data-cell-idx');
      if (cellIdx !== null) {
        cellIndex = parseInt(cellIdx);
      } else {
        const testId = cell.getAttribute('data-testid');
        if (testId) {
          const match = testId.match(/cell-(\d+)$/);
          if (match) {
            cellIndex = parseInt(match[1]);
          }
        }
      }
      
      const row = Math.floor(cellIndex / gridSize);
      const col = cellIndex % gridSize;
      
      cellMap.set(`${row}-${col}`, cell);
      
      if (!grid[row]) grid[row] = [];
      
      // Get cell value - check for sudoku-cell-content first
      const content = cell.querySelector('.sudoku-cell-content');
      const text = content ? content.textContent.trim() : cell.textContent.trim();
      
      if (text && /^[1-9]$/.test(text)) {
        grid[row][col] = parseInt(text);
        fixedCells.add(`${row}-${col}`);
      } else {
        grid[row][col] = 0;
      }
    });
    
    return { grid, cellMap, fixedCells };
  }
  
  // ===== FIND NUMBER BUTTONS =====
  function findNumberButtons(gridSize) {
    const numberButtons = new Map();
    
    for (let num = 1; num <= gridSize; num++) {
      let btn = document.querySelector(`[data-testid="number-${num}"]`);
      if (!btn) {
        btn = document.querySelector(`button[aria-label="${num}"]`);
      }
      if (!btn) {
        const allButtons = document.querySelectorAll('button');
        for (const b of allButtons) {
          if (b.textContent.trim() === String(num)) {
            btn = b;
            break;
          }
        }
      }
      if (btn) {
        numberButtons.set(num, btn);
      }
    }
    
    return numberButtons;
  }
  
  // ===== APPLY SOLUTION =====
  function applySolution(solution, cellMap, fixedCells, numberButtons, gridSize) {
    const cellsToFill = [];
    
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        if (!fixedCells.has(`${row}-${col}`)) {
          const cell = cellMap.get(`${row}-${col}`);
          const num = solution[row][col];
          if (cell && num > 0) {
            cellsToFill.push({ cell, num, row, col });
          }
        }
      }
    }
    
    console.log(`Filling ${cellsToFill.length} cells...`);
    
    let fillIndex = 0;
    
    function fillNextCell() {
      if (fillIndex >= cellsToFill.length) {
        console.log('All cells filled!');
        return;
      }
      
      const { cell, num, row, col } = cellsToFill[fillIndex];
      const numBtn = numberButtons.get(num);
      
      if (!numBtn) {
        console.log(`No button found for number ${num}`);
        fillIndex++;
        setTimeout(fillNextCell, 50);
        return;
      }
      
      console.log(`Filling cell (${row}, ${col}) with ${num}`);
      
      // Click the cell first
      simulateClick(cell);
      
      setTimeout(() => {
        // Then click the number button
        simulateClick(numBtn);
        fillIndex++;
        setTimeout(fillNextCell, 150);
      }, 150);
    }
    
    fillNextCell();
  }
  
  // ===== MAIN SOLVE FUNCTION =====
  window.solveSudokuPuzzle = function() {
    console.log('=== Sudoku Solver Starting ===');
    
    const detected = detectGrid();
    
    if (!detected) {
      alert('Sudoku Solver: No puzzle cells found on this page.');
      return;
    }
    
    const { cells, gridSize, boxRows, boxCols } = detected;
    console.log(`Detected ${gridSize}x${gridSize} grid with ${boxRows}x${boxCols} boxes`);
    
    const { grid, cellMap, fixedCells } = extractGrid(cells, gridSize);
    console.log('Initial grid:', grid);
    console.log('Fixed cells:', fixedCells.size);
    
    const solution = solveSudoku(grid, gridSize, boxRows, boxCols);
    
    if (!solution) {
      alert('Sudoku Solver: Could not find a valid solution.');
      return;
    }
    
    console.log('Solution found:', solution);
    
    const numberButtons = findNumberButtons(gridSize);
    console.log(`Found ${numberButtons.size} number buttons`);
    
    if (numberButtons.size === 0) {
      alert('Sudoku Solver: Could not find number buttons on the page.');
      return;
    }
    
    applySolution(solution, cellMap, fixedCells, numberButtons, gridSize);
  };
  
  // Initialize on page load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addFloatingButton);
  } else {
    addFloatingButton();
  }
  
  // Check periodically for dynamically loaded content
  let checkCount = 0;
  const checkInterval = setInterval(() => {
    addFloatingButton();
    checkCount++;
    if (checkCount > 20) {
      clearInterval(checkInterval);
    }
  }, 1000);
  
  // Watch for URL changes (SPA navigation)
  let lastUrl = location.href;
  new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      checkCount = 0;
      setTimeout(addFloatingButton, 500);
    }
  }).observe(document, { subtree: true, childList: true });
  
})();
