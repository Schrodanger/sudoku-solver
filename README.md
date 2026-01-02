# Sudoku Solver - Browser Extension

A Chrome/Edge extension that automatically solves LinkedIn's Mini Sudoku puzzle game.

## 🎮 Game Rules

Standard Sudoku rules apply:
1. **Each row** must contain all digits from 1 to N (no repeats)
2. **Each column** must contain all digits from 1 to N (no repeats)
3. **Each box** must contain all digits from 1 to N (no repeats)

### Supported Grid Sizes
- **4x4** - 2x2 boxes
- **6x6** - 2x3 boxes (LinkedIn Mini Sudoku)
- **9x9** - 3x3 boxes (Standard Sudoku)

## 🚀 Installation

### Chrome/Edge (Developer Mode)
1. Download or clone this repository
2. Open Chrome/Edge and go to `chrome://extensions/` or `edge://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the `sudoku-solver` folder
6. The extension icon should appear in your toolbar

## 📖 How to Use

### Method 1: Popup Button
1. Navigate to the LinkedIn Mini Sudoku puzzle
2. Click the extension icon in your toolbar
3. Click "📖 Read Puzzle" to verify the puzzle is detected
4. Click "🔢 Solve & Fill" to automatically solve the puzzle

### Method 2: Floating Button
1. Navigate to the LinkedIn Mini Sudoku puzzle
2. A floating "🔢 Solve Sudoku" button will appear in the bottom-right corner
3. Click the button to solve the puzzle

## 🧩 Algorithm

The solver uses a **backtracking algorithm**:
1. Find the first empty cell
2. Try each number from 1 to N
3. Check if the number is valid (not in same row, column, or box)
4. If valid, place the number and recursively solve the rest
5. If no valid number found, backtrack and try the next number

## 🔧 Technical Details

- **Manifest Version**: 3
- **Permissions**: activeTab, scripting
- **Content Scripts**: Automatically injected on all pages
- **Framework**: Vanilla JavaScript

## 📁 Files

```
sudoku-solver/
├── manifest.json      # Extension configuration
├── popup.html         # Popup UI
├── popup.js           # Popup logic
├── content.js         # Main solver (injected into pages)
├── content.css        # Floating button styles
├── icon16.png         # Small icon
├── icon48.png         # Medium icon
├── icon128.png        # Large icon
└── README.md          # This file
```

## 🤝 Contributing

Feel free to submit issues and pull requests!

## 📜 License

MIT License - Feel free to use and modify!
