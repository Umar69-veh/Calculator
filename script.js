const resultEl = document.querySelector("#result");
const historyEl = document.querySelector("#history");
const themeToggle = document.querySelector("#themeToggle");

const state = {
  display: "0",
  firstValue: null,
  operator: null,
  waitingForSecondValue: false,
  expression: "",
};

const operations = {
  "+": (a, b) => a + b,
  "-": (a, b) => a - b,
  "*": (a, b) => a * b,
  "/": (a, b) => (b === 0 ? NaN : a / b),
};

const operatorLabels = {
  "+": "+",
  "-": "-",
  "*": "x",
  "/": "/",
};

function formatNumber(value) {
  if (!Number.isFinite(value)) return "Error";

  const rounded = Number.parseFloat(value.toPrecision(12));
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 10,
  }).format(rounded);

  return formatted.length > 15 ? rounded.toExponential(6) : formatted;
}

function parseDisplay() {
  return Number(state.display.replaceAll(",", ""));
}

function updateDisplay() {
  resultEl.value = state.display;
  resultEl.textContent = state.display;
  historyEl.textContent = state.expression || "\u00a0";
}

function inputNumber(number) {
  if (state.display === "Error" || state.waitingForSecondValue) {
    state.display = number;
    state.waitingForSecondValue = false;
    updateDisplay();
    return;
  }

  if (state.display.replace(/[.,-]/g, "").length >= 12) return;
  state.display = state.display === "0" ? number : `${state.display}${number}`;
  updateDisplay();
}

function inputDecimal() {
  if (state.display === "Error" || state.waitingForSecondValue) {
    state.display = "0.";
    state.waitingForSecondValue = false;
    updateDisplay();
    return;
  }

  if (!state.display.includes(".")) {
    state.display += ".";
    updateDisplay();
  }
}

function chooseOperator(nextOperator) {
  const inputValue = parseDisplay();

  if (state.operator && state.waitingForSecondValue) {
    state.operator = nextOperator;
    state.expression = `${formatNumber(state.firstValue)} ${operatorLabels[nextOperator]}`;
    updateDisplay();
    return;
  }

  if (state.firstValue === null) {
    state.firstValue = inputValue;
  } else if (state.operator) {
    const result = operations[state.operator](state.firstValue, inputValue);

    if (!Number.isFinite(result)) {
      state.display = "Error";
      state.firstValue = null;
      state.operator = null;
      state.waitingForSecondValue = true;
      state.expression = "Cannot divide by zero";
      updateDisplay();
      return;
    }

    state.display = formatNumber(result);
    state.firstValue = result;
  }

  state.operator = nextOperator;
  state.waitingForSecondValue = true;
  state.expression = `${formatNumber(state.firstValue)} ${operatorLabels[nextOperator]}`;
  updateDisplay();
}

function calculate() {
  if (!state.operator || state.firstValue === null || state.waitingForSecondValue) return;

  const secondValue = parseDisplay();
  const result = operations[state.operator](state.firstValue, secondValue);

  state.expression = `${formatNumber(state.firstValue)} ${operatorLabels[state.operator]} ${formatNumber(secondValue)} =`;
  state.display = formatNumber(result);
  state.firstValue = null;
  state.operator = null;
  state.waitingForSecondValue = true;
  updateDisplay();
}

function clearCalculator() {
  state.display = "0";
  state.firstValue = null;
  state.operator = null;
  state.waitingForSecondValue = false;
  state.expression = "";
  updateDisplay();
}

function deleteDigit() {
  if (state.waitingForSecondValue || state.display === "Error") {
    state.display = "0";
    state.waitingForSecondValue = false;
  } else {
    state.display = state.display.length > 1 ? state.display.slice(0, -1) : "0";
  }

  updateDisplay();
}

function toggleSign() {
  if (state.display === "0" || state.display === "Error") return;
  state.display = state.display.startsWith("-") ? state.display.slice(1) : `-${state.display}`;
  updateDisplay();
}

function applyPercent() {
  if (state.display === "Error") return;
  state.display = formatNumber(parseDisplay() / 100);
  updateDisplay();
}

function handleAction(action) {
  const actions = {
    clear: clearCalculator,
    delete: deleteDigit,
    sign: toggleSign,
    percent: applyPercent,
    decimal: inputDecimal,
    equals: calculate,
  };

  actions[action]?.();
}

function pulseKey(selector) {
  const key = document.querySelector(selector);
  if (!key) return;

  key.classList.add("is-pressed");
  window.setTimeout(() => key.classList.remove("is-pressed"), 120);
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.number) inputNumber(button.dataset.number);
  if (button.dataset.operator) chooseOperator(button.dataset.operator);
  if (button.dataset.action) handleAction(button.dataset.action);
});

document.addEventListener("keydown", (event) => {
  const { key } = event;

  if (/^\d$/.test(key)) {
    inputNumber(key);
    pulseKey(`[data-number="${key}"]`);
    return;
  }

  const keyboardMap = {
    ".": () => {
      inputDecimal();
      pulseKey('[data-action="decimal"]');
    },
    "+": () => {
      chooseOperator("+");
      pulseKey('[data-operator="+"]');
    },
    "-": () => {
      chooseOperator("-");
      pulseKey('[data-operator="-"]');
    },
    "*": () => {
      chooseOperator("*");
      pulseKey('[data-operator="*"]');
    },
    "/": () => {
      event.preventDefault();
      chooseOperator("/");
      pulseKey('[data-operator="/"]');
    },
    Enter: () => {
      event.preventDefault();
      calculate();
      pulseKey('[data-action="equals"]');
    },
    "=": () => {
      calculate();
      pulseKey('[data-action="equals"]');
    },
    Backspace: () => {
      deleteDigit();
      pulseKey('[data-action="delete"]');
    },
    Escape: () => {
      clearCalculator();
      pulseKey('[data-action="clear"]');
    },
    "%": () => {
      applyPercent();
      pulseKey('[data-action="percent"]');
    },
  };

  keyboardMap[key]?.();
});

themeToggle.addEventListener("click", () => {
  const root = document.documentElement;
  const nextTheme = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = nextTheme;
  localStorage.setItem("calculator-theme", nextTheme);
});

const savedTheme = localStorage.getItem("calculator-theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;

updateDisplay();
