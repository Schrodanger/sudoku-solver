// Popup script for LinkedIn Sudoku Solver

document.getElementById('readBtn').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.className = 'status info';
  status.textContent = 'Reading puzzle...';
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: readPuzzle
    });
    
    if (result[0].result) {
      const data = result[0].result;
      if (data.success) {
        status.className = 'status success';
        status.textContent = `✓ Found ${data.gridSize}x${data.gridSize} Sudoku with ${data.filledCells} filled cells`;
      } else {
        status.className = 'status error';
        status.textContent = data.message || 'Could not read puzzle';
      }
    }
  } catch (error) {
    status.className = 'status error';
    status.textContent = 'Error: Make sure you are on LinkedIn Sudoku page';
    console.error(error);
  }
});

document.getElementById('solveBtn').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.className = 'status info';
  status.textContent = 'Solving puzzle...';
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: solvePuzzle
    });
    
    if (result[0].result) {
      const data = result[0].result;
      if (data.success) {
        status.className = 'status success';
        status.textContent = '✓ Puzzle solved! Check the page.';
      } else {
        status.className = 'status error';
        status.textContent = data.message || 'Could not solve puzzle';
      }
    }
  } catch (error) {
    status.className = 'status error';
    status.textContent = 'Error: ' + error.message;
    console.error(error);
  }
});

// Function to read the puzzle state from LinkedIn
function readPuzzle() {
  try {
    // Find all cells - LinkedIn uses data-cell-idx and class sudoku-cell
    let cells = document.querySelectorAll('[data-cell-idx]');
    
    if (cells.length === 0) {
      cells = document.querySelectorAll('.sudoku-cell');
    }
    
    if (cells.length === 0) {
      cells = document.querySelectorAll('[data-testid^="cell-"]');
    }
    
    if (cells.length === 0) {
      return { success: false, message: 'No puzzle cells found on this page' };
    }
    
    // Determine grid size (6x6 = 36 cells, 9x9 = 81 cells)
    const gridSize = Math.round(Math.sqrt(cells.length));
    
    // Count filled cells
    let filledCells = 0;
    cells.forEach(cell => {
      const content = cell.querySelector('.sudoku-cell-content');
      const text = content ? content.textContent.trim() : cell.textContent.trim();
      if (text && /^[1-9]$/.test(text)) {
        filledCells++;
      }
    });
    
    return {
      success: true,
      gridSize: gridSize,
      filledCells: filledCells,
      totalCells: cells.length
    };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

// Function to solve and fill the puzzle
function solvePuzzle() {
  try {
    console.log('=== Sudoku Solver Starting ===');
    
    // Find all cells - try multiple selectors
    let cells = document.querySelectorAll('[data-cell-idx]');
    
    if (cells.length === 0) {
      cells = document.querySelectorAll('.sudoku-cell');
    }
    
    if (cells.length === 0) {
      cells = document.querySelectorAll('[data-testid^="cell-"]');
    }
    
    if (cells.length === 0) {
      return { success: false, message: 'No puzzle cells found' };
    }
    
    const gridSize = Math.round(Math.sqrt(cells.length));
    console.log(`Grid size: ${gridSize}x${gridSize}`);
    
    // Determine box dimensions (for 6x6: 2x3 boxes, for 9x9: 3x3 boxes)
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
    
    // Build grid and cell map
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
      console.log(`Cell ${cellIndex}: row=${row}, col=${col}`);
      
      if (!grid[row]) grid[row] = [];
      
      // Get cell value - check for sudoku-cell-content first
      const content = cell.querySelector('.sudoku-cell-content');
      const text = content ? content.textContent.trim() : cell.textContent.trim();
      
      if (text && /^[1-9]$/.test(text)) {
        grid[row][col] = parseInt(text);
        fixedCells.add(`${row}-${col}`);
        console.log(`  Fixed value: ${text}`);
      } else {
        grid[row][col] = 0;
      }
    });
    
    console.log('Initial grid:', grid);
    console.log('Fixed cells:', fixedCells.size);
    
    // Sudoku solver using backtracking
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
    
    // Solve the puzzle
    if (!solve(grid)) {
      return { success: false, message: 'No solution found' };
    }
    
    console.log('Solution found:', grid);
    
    // Find number buttons
    const numberButtons = new Map();
    for (let num = 1; num <= gridSize; num++) {
      // Try different selectors for number buttons
      let btn = document.querySelector(`[data-testid="number-${num}"]`);
      if (!btn) {
        btn = document.querySelector(`button[aria-label="${num}"]`);
      }
      if (!btn) {
        // Find buttons with just the number as text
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
        console.log(`Found button for ${num}:`, btn);
      }
    }
    
    console.log(`Found ${numberButtons.size} number buttons`);
    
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
    
    // Collect cells to fill
    const cellsToFill = [];
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        if (!fixedCells.has(`${row}-${col}`)) {
          const cell = cellMap.get(`${row}-${col}`);
          const num = grid[row][col];
          if (cell && num > 0) {
            cellsToFill.push({ cell, num, row, col });
          }
        }
      }
    }
    
    console.log(`Filling ${cellsToFill.length} cells...`);
    
    // Fill cells sequentially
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
    
    return { success: true, message: 'Puzzle solved!' };
  } catch (error) {
    console.error('Solver error:', error);
    return { success: false, message: error.message };
  }
}
