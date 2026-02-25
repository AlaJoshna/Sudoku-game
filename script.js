
let SIZE = 9;
let BOX = 3;
let BOX_ROWS = 3;
let BOX_COLS = 3;
let solution = [];
let puzzle = [];
let mistakes = 0;
let selectedNumber = null;
let autoNotes = false;
let notesMode = false;
const MAX_MISTAKES = 3;
let timerInterval;
let secondsElapsed = 0;
let selectedRow = null;
let selectedCol = null;
function startGame() {
  document.getElementById("start-screen").style.display = "none";
  newGame();
}

// =======================
// DIFFICULTY SETTINGS
// =======================
const difficultyLevels = {
  easy: 0.4,
  medium: 0.55,
  hard: 0.7
};

// =======================
// HELPER FUNCTIONS
// =======================
function highlightSameNumbers(num) {
  document.querySelectorAll(".cell").forEach(cell => {
    cell.classList.remove("same-number");

    if (parseInt(cell.value) === num) {
      cell.classList.add("same-number");
    }
  });
}
function shuffle(arr) {
  return arr.sort(() => Math.random() - 0.5);
}
function clearHighlights() {
  document.querySelectorAll(".cell").forEach(cell => {
    cell.classList.remove(
      "selected",
      "highlight",
      "same-number",
      "conflict"
    );
  });
}

function isSafe(board, row, col, num) {

  for (let x = 0; x < SIZE; x++) {
    if (board[row][x] === num) return false;
    if (board[x][col] === num) return false;
  }

  let startRow = row - (row % BOX_ROWS);
  let startCol = col - (col % BOX_COLS);

  for (let r = 0; r < BOX_ROWS; r++) {
    for (let c = 0; c < BOX_COLS; c++) {
      if (board[startRow + r][startCol + c] === num)
        return false;
    }
  }

  return true;
}
function selectCell(row, col) {

  clearHighlights();

  selectedRow = row;
  selectedCol = col;

  const selectedCell = document.getElementById(`cell-${row}-${col}`);
  if (!selectedCell) return;

  selectedCell.classList.add("selected");

  // Highlight row & column
  for (let i = 0; i < SIZE; i++) {

    document.getElementById(`cell-${row}-${i}`)?.classList.add("highlight");
    document.getElementById(`cell-${i}-${col}`)?.classList.add("highlight");
  }
  const startRow = row - (row % BOX_ROWS);
  const startCol = col - (col % BOX_COLS);

  for (let r = 0; r < BOX_ROWS; r++) {
  for (let c = 0; c < BOX_COLS; c++) {
    document
      .getElementById(`cell-${startRow+r}-${startCol+c}`)
      ?.classList.add("highlight");
    }
  }
  // Keep selected cell stronger than highlights
  selectedCell.classList.add("selected");

  // Highlight same numbers if cell already has value
  const value = parseInt(selectedCell.value);
  if (value) highlightSameNumbers(value);
}
function drawNumberPad() {
  const pad = document.getElementById("number-pad");
  pad.innerHTML = "";

  for (let i = 1; i <= SIZE; i++) {
    const btn = document.createElement("button");

    btn.dataset.num = i;   // ⭐ IMPORTANT
    btn.innerText = i;
    btn.classList.add("num-btn");

    btn.onclick = () => handleNumberPadInput(i);

    pad.appendChild(btn);
  }

  const erase = document.createElement("button");
  erase.innerText = "⌫";
  erase.classList.add("num-btn", "erase");
  erase.onclick = () => handleNumberPadInput(0);

  pad.appendChild(erase);
}
function giveHint() {
  if (selectedRow === null || selectedCol === null) {
    alert("Select a cell first 🙂");
    return;
  }

  const cell = document.getElementById(`cell-${selectedRow}-${selectedCol}`);

  if (cell.disabled) {
    alert("Cannot hint a fixed cell 🙂");
    return;
  }

  const correctValue = solution[selectedRow][selectedCol];

  cell.value = correctValue;
  cell.classList.remove("wrong");
  cell.classList.add("correct");

  saveGame();

  if (checkWin()) showWin();
}

// =======================
// FILL BOARD (BACKTRACKING)
// =======================
function fillBoard(board) {
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {

      if (board[row][col] === 0) {
        let nums = shuffle([...Array(SIZE).keys()].map(x => x + 1));

        for (let num of nums) {
          if (isSafe(board, row, col, num)) {
            board[row][col] = num;

            if (fillBoard(board)) return true;

            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}
function toggleAutoNotes() {
  autoNotes = !autoNotes;

  document.getElementById("auto-notes-btn").innerText =
    `🧠 Auto Notes: ${autoNotes ? "ON" : "OFF"}`;

  if (autoNotes) generateAutoNotes();
  else clearAllNotes();
}
function generateAutoNotes() {

  clearAllNotes();

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {

      const cell = document.getElementById(`cell-${row}-${col}`);

      if (!cell.disabled && !cell.value) {

        for (let num = 1; num <= SIZE; num++) {
          if (isSafe(puzzle, row, col, num)) {
            const notesDiv = document.getElementById(`notes-${row}-${col}`);
            const noteCell = notesDiv.children[num - 1];

            noteCell.innerText = num;
          }
        }
      }
    }
  }
}
function clearAllNotes() {
  document.querySelectorAll(".note").forEach(note => {
    note.innerText = "";
  });
}
function toggleNotesMode() {
  notesMode = !notesMode;

  document.getElementById("notes-btn").innerText =
    `✏️ Notes: ${notesMode ? "ON" : "OFF"}`;
}
function updateRemainingNumbers() {

  const counts = Array(SIZE + 1).fill(0);

  // Count placed numbers
  document.querySelectorAll(".cell").forEach(cell => {
    const val = parseInt(cell.value);
    if (val) counts[val]++;
  });

  // Update number pad labels
  document.querySelectorAll(".num-btn").forEach(btn => {
    const num = parseInt(btn.dataset.num);
    if (!num) return;

    const remaining = SIZE - counts[num];
    btn.innerText = `${num} (${remaining})`;
  });
}
function highlightConflicts(row, col, value) {

  let duplicateFound = false;

  // Clear previous conflicts
  document.querySelectorAll(".cell").forEach(cell =>
    cell.classList.remove("conflict")
  );

  if (!value) return false;

  // Row check
  for (let c = 0; c < SIZE; c++) {
    if (c !== col) {
      const other = document.getElementById(`cell-${row}-${c}`);
      if (parseInt(other.value) === value) {
        other.classList.add("conflict");
        duplicateFound = true;
      }
    }
  }

  // Column check
  for (let r = 0; r < SIZE; r++) {
    if (r !== row) {
      const other = document.getElementById(`cell-${r}-${col}`);
      if (parseInt(other.value) === value) {
        other.classList.add("conflict");
        duplicateFound = true;
      }
    }
  }

  // Box check
  const startRow = row - (row % BOX_ROWS);
  const startCol = col - (col % BOX_COLS);

  for (let r = 0; r < BOX_ROWS; r++) {
    for (let c = 0; c < BOX_COLS; c++) {

      const rr = startRow + r;
      const cc = startCol + c;

      if (rr !== row || cc !== col) {
        const other = document.getElementById(`cell-${rr}-${cc}`);
        if (parseInt(other.value) === value) {
          other.classList.add("conflict");
          duplicateFound = true;
        }
      }
    }
  }

  return duplicateFound;
}
function removeCells(board, level) {
  let cellsToRemove = Math.floor(SIZE * SIZE * difficultyLevels[level]);

  while (cellsToRemove > 0) {
    let row = Math.floor(Math.random() * SIZE);
    let col = Math.floor(Math.random() * SIZE);

    if (board[row][col] !== 0) {
      board[row][col] = 0;
      cellsToRemove--;
    }
  }
}

function handleNumberPadInput(num) {

  if (selectedRow === null || selectedCol === null) {
    alert("Select a cell first 🙂");
    return;
  }

  const cell = document.getElementById(`cell-${selectedRow}-${selectedCol}`);
  if (!cell || cell.disabled) return;

  cell.focus();   // ⭐ ADD THIS
  selectedNumber = num;

  updateNumberPadUI();
  highlightSameNumbers(num);

  if (num === 0) {
    cell.value = "";
    puzzle[selectedRow][selectedCol] = 0;
    highlightConflicts(selectedRow, selectedCol, null);
    saveGame();
    return;
  }

  if (notesMode) {
    updateNotes(selectedRow, selectedCol, num);
    return;
  }

  cell.value = num;
  handleInput(cell, selectedRow, selectedCol);
}
function updateNumberPadUI() {

  document.querySelectorAll(".num-btn").forEach(btn => {
    btn.classList.remove("active", "disabled");

    const value = parseInt(btn.innerText);

    if (value === selectedNumber) {
      btn.classList.add("active");
    }

    if (value && isNumberComplete(value)) {
      btn.classList.add("disabled");
    }
  });
}
function isNumberComplete(num) {
  let count = 0;

  document.querySelectorAll(".cell").forEach(cell => {
    if (parseInt(cell.value) === num) count++;
  });

  return count >= SIZE;
}
// =======================
function newGame() {
  
  stopTimer();
  startTimer();

  mistakes = 0;
  updateMistakes();

  SIZE = parseInt(document.getElementById("size").value);

  // 🎯 Box rules
  if (SIZE === 4) {
    BOX_ROWS = 2;
    BOX_COLS = 2;
  } 
  else if (SIZE === 6) {
    BOX_ROWS = 2;   // ⭐ 6×6 Sudoku
    BOX_COLS = 3;
  } 
  else {
    BOX_ROWS = 3;
    BOX_COLS = 3;
  }

  console.log("SIZE:", SIZE, "BOX:", BOX_ROWS, "x", BOX_COLS);

  let board = Array.from({ length: SIZE }, () =>
    Array(SIZE).fill(0)
  );

  fillBoard(board);

  solution = board.map(r => r.slice());
  puzzle = board.map(r => r.slice());

  removeCells(puzzle, document.getElementById("difficulty").value);

  drawBoard();
  drawNumberPad(); 
  updateRemainingNumbers();
  selectedRow = null;
  selectedCol = null;
}
function updateMistakes() {
  document.getElementById("mistakes").innerText =
    `Mistakes: ${mistakes} / ${MAX_MISTAKES}`;
}
document.addEventListener("keydown", (e) => {

  if (selectedRow === null || selectedCol === null) return;

  // Number input
  if (!isNaN(e.key)) {
    const num = parseInt(e.key);
    if (num >= 1 && num <= SIZE) handleNumberPadInput(num);
  }

  if (e.key === "Backspace" || e.key === "Delete") {
    handleNumberPadInput(0);
  }

  // Arrow movement
  let newRow = selectedRow;
  let newCol = selectedCol;

  if (e.key === "ArrowUp") newRow--;
  if (e.key === "ArrowDown") newRow++;
  if (e.key === "ArrowLeft") newCol--;
  if (e.key === "ArrowRight") newCol++;

  newRow = (newRow + SIZE) % SIZE;
  newCol = (newCol + SIZE) % SIZE;

  if (e.key.startsWith("Arrow")) {
    selectCell(newRow, newCol);
  }
});
// =======================
// DRAW BOARD
// =======================
function drawBoard() {
  const boardDiv = document.getElementById("sudoku-board");
  boardDiv.innerHTML = "";

  boardDiv.style.gridTemplateColumns = `repeat(${SIZE}, 1fr)`;

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {

      const wrapper = document.createElement("div");
      wrapper.style.position = "relative";

      const cell = document.createElement("input");
      cell.type = "text";
      cell.inputMode = "numeric"; 
      cell.maxLength=1;  // mobile keyboard
      cell.pattern = "[1-9]*";
      cell.min = 1;
      cell.max = SIZE;

      cell.classList.add("cell");
      cell.id = `cell-${row}-${col}`;

      cell.addEventListener("click", () => selectCell(row, col));
      cell.addEventListener("input", () => handleInput(cell, row, col));

      if (puzzle[row][col] !== 0) {
        cell.value = puzzle[row][col];
        cell.disabled = true;
        cell.classList.add("prefilled");
      }

      // Thick borders
      if (col % BOX_COLS === 0)
        cell.style.borderLeft = "3px solid black";

      if (row % BOX_ROWS === 0)
        cell.style.borderTop = "3px solid black";

      if (col === SIZE - 1)
        cell.style.borderRight = "3px solid black";

      if (row === SIZE - 1)
        cell.style.borderBottom = "3px solid black";

      const notesDiv = document.createElement("div");
      notesDiv.classList.add("notes");
      notesDiv.id = `notes-${row}-${col}`;

      for (let i = 1; i <= SIZE; i++) {
        const note = document.createElement("div");
        note.classList.add("note");
        notesDiv.appendChild(note);
      }

      wrapper.appendChild(cell);
      wrapper.appendChild(notesDiv);

      boardDiv.appendChild(wrapper);
    }
  }
}
function toggleDarkMode() {
  document.body.classList.toggle("dark");
}
function showPopup(title, message, type) {
  const popup = document.getElementById("popup");
  const box = popup.querySelector(".popup-box");

  document.getElementById("popup-title").innerText = title;
  document.getElementById("popup-message").innerText = message;

  // Reset styles
  box.classList.remove("win", "lose");

  if (type === "win") box.classList.add("win");
  if (type === "lose") box.classList.add("lose");

  popup.classList.remove("hidden");
}
function closePopup() {
  document.getElementById("popup").classList.add("hidden");
  goHome();
}
function handleInput(cell, row, col) {
  const value = parseInt(cell.value);

  if (value < 1 || value > SIZE) {
    cell.value = "";
    updateRemainingNumbers();   // ⭐ ADD THIS
    return;
  }

  saveGame();
  cell.classList.remove("wrong", "correct", "shake", "conflict");

  const hasConflict = highlightConflicts(row, col, value);

  if (hasConflict) {
    cell.classList.add("conflict");
  }

  if (!value) {
    updateRemainingNumbers();   // ⭐ ALSO SAFE HERE
    return;
  }

  if (notesMode) {
    updateNotes(row, col, value);
    cell.value = "";
    updateRemainingNumbers();
    return;
  }

  if (value === solution[row][col]) {
    cell.classList.add("correct");
    puzzle[row][col] = value;

    if (autoNotes) generateAutoNotes();
    updateNumberPadUI();

    if (checkWin()) showWin();

  } else {
    cell.classList.add("wrong");

  
    cell.classList.add("shake");

    setTimeout(() => cell.classList.remove("shake"), 300);

    mistakes++;
    updateMistakes();

    if (mistakes >= MAX_MISTAKES)
      gameOver();
  }

  updateRemainingNumbers();   // ✅ Final update
}
function updateNotes(row, col, num) {
  const notesDiv = document.getElementById(`notes-${row}-${col}`);
  if (!notesDiv) return;

  const index = num - 1;
  const noteCell = notesDiv.children[index];

  noteCell.innerText =
    noteCell.innerText === "" ? num : "";
}
function startTimer() {
  clearInterval(timerInterval);
  secondsElapsed = 0;

  timerInterval = setInterval(() => {
    secondsElapsed++;
    updateTimer();
  }, 1000);
}
function updateTimer() {
  const minutes = Math.floor(secondsElapsed / 60);
  const seconds = secondsElapsed % 60;

  document.getElementById("timer").innerText =
    `⏱ ${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
function stopTimer() {
  clearInterval(timerInterval);
}
// =======================
// CHECK SOLUTION
// =======================
function checkSolution() {
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {

      const cell = document.getElementById(`cell-${row}-${col}`);
      if (!cell.disabled) {
        let value = parseInt(cell.value);

        if (value === solution[row][col]) {
          cell.classList.add("correct");
          cell.classList.remove("wrong");
        } else {
          cell.classList.add("wrong");
          cell.classList.remove("correct");
        }
      }
    }
  }
}
function clearSavedGame() {
  localStorage.removeItem("savedBoard");
  localStorage.removeItem("savedTime");
}

function gameOver() {
  stopTimer();

  document.querySelectorAll(".cell").forEach(cell => {
    cell.disabled = true;
  });

  clearSavedGame();   // ⭐ ADD THIS

  showPopup(
    "💀 Game Over!",
    "Too many mistakes. Try again!",
    "lose"
  );
}
function checkWin() {
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {

      const cell = document.getElementById(`cell-${row}-${col}`);

      if (!cell.disabled) {
        if (parseInt(cell.value) !== solution[row][col]) {
          return false;
        }
      }
    }
  }
  return true;
}
function saveBestScore() {
  const best = localStorage.getItem("bestTime");

  if (!best || secondsElapsed < best) {
    localStorage.setItem("bestTime", secondsElapsed);
  }
}
function showWin() {
  stopTimer();
  saveBestScore();

  clearSavedGame();   // ⭐ ADD THIS

  showPopup(
    "🎉 Congratulations!",
    `You solved it in ${document.getElementById("timer").innerText}`,
    "win"
  );
}
function loadBestScore() {
  const best = localStorage.getItem("bestTime");

  if (best) {
    const min = Math.floor(best / 60);
    const sec = best % 60;

    document.getElementById("best-score").innerText =
      `🏅 Best Time: ${String(min).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
  }
}
function saveGame() {
  const currentBoard = [];

  for (let row = 0; row < SIZE; row++) {
    currentBoard[row] = [];
    for (let col = 0; col < SIZE; col++) {
      const cell = document.getElementById(`cell-${row}-${col}`);
      currentBoard[row][col] = cell.value || "";
    }
  }

  localStorage.setItem("savedBoard", JSON.stringify(currentBoard));
  localStorage.setItem("savedTime", secondsElapsed);
}
function loadGame() {
  const saved = localStorage.getItem("savedBoard");
  const savedTime = localStorage.getItem("savedTime");

  if (!saved) return false;

  puzzle = JSON.parse(saved);
  secondsElapsed = parseInt(savedTime || 0);

  drawBoard();
  updateTimer();

  timerInterval = setInterval(() => {
    secondsElapsed++;
    updateTimer();
  }, 1000);

  return true;
}
function startGame() {
  document.getElementById("start-screen").style.display = "none";

  if (!loadGame()) {
    newGame();
  }
}
function goHome() {
  stopTimer();

  const board = document.getElementById("sudoku-board");
  if (board) board.innerHTML = "";

  clearHighlights();

  document.getElementById("start-screen").style.display = "flex";
}
// =======================
// START GAME
// =======================
loadBestScore();