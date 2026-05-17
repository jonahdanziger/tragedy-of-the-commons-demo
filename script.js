const state = {
  mode: "open",
  herders: 6,
  demand: 3,
  feeOn: true,
  feeLevel: 2,
  capOn: true,
  capLevel: 12
};

const modeCopy = {
  open: {
    title: "Open access can reward overuse",
    text:
      "With no limits, each herder has a reason to add cows. The grass absorbs the shared cost until it cannot recover fast enough."
  },
  fee: {
    title: "Entry fees can lower demand",
    text:
      "When using the field has a price, some extra cows no longer look worth it. This can protect the pasture, but it also raises questions about who can afford access."
  },
  cap: {
    title: "A cow cap protects the shared resource",
    text:
      "A cap directly limits total grazing pressure. The pasture stays healthier, but the rule only works if the group can agree on the limit and enforce it."
  }
};

const feeLabels = ["Low", "Medium-low", "Medium", "High"];

const controls = {
  panel: document.querySelector(".control-panel"),
  buttons: document.querySelectorAll(".mode-button"),
  herder: document.querySelector("#herder-count"),
  herderOutput: document.querySelector("#herder-output"),
  demand: document.querySelector("#demand-count"),
  demandOutput: document.querySelector("#demand-output"),
  feeToggle: document.querySelector("#fee-toggle"),
  feeLevel: document.querySelector("#fee-level"),
  feeOutput: document.querySelector("#fee-output"),
  capToggle: document.querySelector("#cap-toggle"),
  capLevel: document.querySelector("#cap-level"),
  capOutput: document.querySelector("#cap-output"),
  healthBar: document.querySelector("#health-bar"),
  healthOutput: document.querySelector("#health-output"),
  cowTotal: document.querySelector("#cow-total"),
  payoff: document.querySelector("#payoff-output"),
  outcome: document.querySelector("#outcome-output"),
  fieldGrass: document.querySelector("#field-grass"),
  cowLayer: document.querySelector("#cow-layer"),
  takeawayTitle: document.querySelector("#takeaway-title"),
  takeawayText: document.querySelector("#takeaway-text")
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function calculateScenario() {
  const desiredCows = state.herders * state.demand;
  let actualCows = desiredCows;
  let privatePayoff = "High";

  if (state.mode === "fee" && state.feeOn) {
    const demandReduction = state.feeLevel * state.herders;
    actualCows = clamp(desiredCows - demandReduction, state.herders, desiredCows);
    privatePayoff = state.feeLevel >= 3 ? "Moderate" : "Good";
  }

  if (state.mode === "cap" && state.capOn) {
    actualCows = Math.min(desiredCows, state.capLevel);
    privatePayoff = actualCows < desiredCows ? "Limited" : "Good";
  }

  const sustainableCows = 12;
  const pressure = actualCows / sustainableCows;
  const health = clamp(Math.round(112 - pressure * 45), 8, 96);

  let outcome = "Healthy";
  if (health < 35) outcome = "Depleted";
  else if (health < 62) outcome = "Strained";
  else if (health < 78) outcome = "Recovering";

  return {
    actualCows,
    desiredCows,
    health,
    outcome,
    privatePayoff
  };
}

function grassBackground(health) {
  if (health < 35) {
    return "repeating-linear-gradient(98deg, rgba(255,255,255,0.1) 0 2px, transparent 2px 15px), linear-gradient(150deg, #b69055 0%, #7f6145 64%, #5d4634 100%)";
  }

  if (health < 62) {
    return "repeating-linear-gradient(98deg, rgba(255,255,255,0.12) 0 2px, transparent 2px 15px), linear-gradient(150deg, #c1a353 0%, #8d8647 48%, #5f713e 100%)";
  }

  if (health < 78) {
    return "repeating-linear-gradient(98deg, rgba(255,255,255,0.15) 0 2px, transparent 2px 15px), linear-gradient(150deg, #9ac65e 0%, #6da44f 58%, #417542 100%)";
  }

  return "repeating-linear-gradient(98deg, rgba(255,255,255,0.16) 0 2px, transparent 2px 15px), linear-gradient(150deg, #7bc469 0%, #559c52 62%, #327143 100%)";
}

function renderCows(count) {
  controls.cowLayer.replaceChildren();
  const visibleCount = Math.min(count, 30);
  const columns = Math.ceil(Math.sqrt(visibleCount * 1.4));

  for (let index = 0; index < visibleCount; index += 1) {
    const cow = document.createElement("span");
    cow.className = "tiny-cow";
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = 8 + (column / Math.max(1, columns - 1)) * 84;
    const y = 14 + row * 18 + (column % 2) * 5;
    cow.style.left = `${x}%`;
    cow.style.top = `${Math.min(y, 90)}%`;
    cow.style.setProperty("--cow-scale", `${0.8 + (index % 4) * 0.05}`);
    controls.cowLayer.append(cow);
  }
}

function render() {
  const scenario = calculateScenario();
  const copy = modeCopy[state.mode];

  controls.panel.dataset.mode = state.mode;
  controls.buttons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === state.mode);
  });

  controls.herderOutput.value = state.herders;
  controls.demandOutput.value = state.demand;
  controls.feeOutput.value = feeLabels[state.feeLevel - 1];
  controls.capOutput.value = state.capLevel;
  controls.healthOutput.textContent = `${scenario.health}%`;
  controls.healthBar.style.width = `${scenario.health}%`;
  controls.cowTotal.textContent = scenario.actualCows;
  controls.payoff.textContent = scenario.privatePayoff;
  controls.outcome.textContent = scenario.outcome;
  controls.fieldGrass.style.background = grassBackground(scenario.health);
  controls.takeawayTitle.textContent = copy.title;
  controls.takeawayText.textContent = copy.text;

  renderCows(scenario.actualCows);
}

controls.buttons.forEach((button) => {
  button.addEventListener("click", () => {
    state.mode = button.dataset.mode;
    render();
  });
});

controls.herder.addEventListener("input", (event) => {
  state.herders = Number(event.target.value);
  render();
});

controls.demand.addEventListener("input", (event) => {
  state.demand = Number(event.target.value);
  render();
});

controls.feeToggle.addEventListener("change", (event) => {
  state.feeOn = event.target.checked;
  render();
});

controls.feeLevel.addEventListener("input", (event) => {
  state.feeLevel = Number(event.target.value);
  render();
});

controls.capToggle.addEventListener("change", (event) => {
  state.capOn = event.target.checked;
  render();
});

controls.capLevel.addEventListener("input", (event) => {
  state.capLevel = Number(event.target.value);
  render();
});

render();
