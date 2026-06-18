const MODEL = {
  outputPerCow: 16,
  crowdingCost: 0.5,
  cowCost: 4
};

const state = {
  mode: "independent",
  herders: 6,
  feeLevel: optimalFee(6),
  capLevel: socialOptimum()
};

const controls = {
  panel: document.querySelector(".control-panel"),
  buttons: document.querySelectorAll(".mode-button"),
  herder: document.querySelector("#herder-count"),
  herderOutput: document.querySelector("#herder-output"),
  feeLevel: document.querySelector("#fee-level"),
  feeOutput: document.querySelector("#fee-output"),
  feeHerderOutput: document.querySelector("#fee-herder-output"),
  optimalFeeOutput: document.querySelector("#optimal-fee-output"),
  capLevel: document.querySelector("#cap-level"),
  capOutput: document.querySelector("#cap-output"),
  optimalCapOutput: document.querySelector("#optimal-cap-output"),
  healthBar: document.querySelector("#health-bar"),
  healthOutput: document.querySelector("#health-output"),
  cowTotal: document.querySelector("#cow-total"),
  individualTotal: document.querySelector("#individual-total"),
  individualEach: document.querySelector("#individual-each"),
  socialTotal: document.querySelector("#social-total"),
  socialEach: document.querySelector("#social-each"),
  payoff: document.querySelector("#payoff-output"),
  fieldGrass: document.querySelector("#field-grass"),
  cowLayer: document.querySelector("#cow-layer"),
  takeawayTitle: document.querySelector("#takeaway-title"),
  takeawayText: document.querySelector("#takeaway-text")
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function socialOptimum() {
  return (MODEL.outputPerCow - MODEL.cowCost) / (2 * MODEL.crowdingCost);
}

function individualEquilibriumEach(herders, fee = 0) {
  const netReturn = MODEL.outputPerCow - MODEL.cowCost - fee;
  return Math.max(0, netReturn / (MODEL.crowdingCost * (herders + 1)));
}

function optimalFee(herders) {
  const netReturn = MODEL.outputPerCow - MODEL.cowCost;
  return (netReturn * (herders - 1)) / (2 * herders);
}

function groupPayoff(cows) {
  const output = MODEL.outputPerCow * cows - MODEL.crowdingCost * cows ** 2;
  return output - MODEL.cowCost * cows;
}

function formatNumber(value) {
  return value.toFixed(1);
}

function calculateScenario() {
  const individualEach = individualEquilibriumEach(state.herders);
  const individualTotal = individualEach * state.herders;
  const optimalTotal = socialOptimum();
  let actualCows = individualTotal;

  if (state.mode === "fee") {
    actualCows = individualEquilibriumEach(state.herders, state.feeLevel) * state.herders;
  }

  if (state.mode === "cap") {
    actualCows = Math.min(individualTotal, state.capLevel);
  }

  const pressure = actualCows / optimalTotal;
  const health = clamp(Math.round(112 - pressure * 45), 8, 96);

  return {
    actualCows,
    health,
    individualEach,
    individualTotal,
    optimalEach: optimalTotal / state.herders,
    optimalFee: optimalFee(state.herders),
    optimalTotal,
    payoff: groupPayoff(actualCows)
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
  const visibleCount = Math.min(Math.round(count), 30);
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

function takeawayCopy(scenario) {
  const actual = formatNumber(scenario.actualCows);
  const optimum = formatNumber(scenario.optimalTotal);

  if (state.mode === "fee") {
    const fee = formatNumber(state.feeLevel);
    const target = formatNumber(scenario.optimalFee);
    const isOptimal = Math.abs(state.feeLevel - scenario.optimalFee) < 0.06;
    return {
      title: isOptimal ? `The optimal fee produces ${optimum} cows` : `A fee of ${fee} produces ${actual} cows`,
      text: `For ${state.herders} herders, the optimal fee is ${target} per cow. It aligns each herder's best response with the ${optimum}-cow social optimum.`
    };
  }

  if (state.mode === "cap") {
    const cap = formatNumber(state.capLevel);
    const isOptimal = Math.abs(state.capLevel - scenario.optimalTotal) < 0.06;
    return {
      title: isOptimal ? `The optimal cap is ${optimum} cows` : `A cap of ${cap} allows ${actual} cows`,
      text: `Setting the cap at ${optimum} directly implements the herd size that maximizes the group's total payoff.`
    };
  }

  return {
    title: `Individual choice leads to ${formatNumber(scenario.individualTotal)} cows`,
    text: `The group's total payoff is highest at ${optimum} cows. With ${state.herders} herders acting independently, each chooses ${formatNumber(scenario.individualEach)} cows and total use rises above the social optimum.`
  };
}

function render() {
  const scenario = calculateScenario();
  const copy = takeawayCopy(scenario);

  controls.panel.dataset.mode = state.mode;
  controls.buttons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === state.mode);
  });

  controls.herderOutput.value = state.herders;
  controls.feeLevel.value = state.feeLevel;
  controls.feeOutput.value = formatNumber(state.feeLevel);
  controls.feeHerderOutput.textContent = state.herders;
  controls.optimalFeeOutput.textContent = `${formatNumber(scenario.optimalFee)} per cow`;
  controls.capLevel.value = state.capLevel;
  controls.capOutput.value = formatNumber(state.capLevel);
  controls.optimalCapOutput.textContent = `${formatNumber(scenario.optimalTotal)} cows`;
  controls.healthOutput.textContent = `${scenario.health}%`;
  controls.healthBar.style.width = `${scenario.health}%`;
  controls.cowTotal.textContent = formatNumber(scenario.actualCows);
  controls.individualTotal.textContent = `${formatNumber(scenario.individualTotal)} cows`;
  controls.individualEach.textContent = `${formatNumber(scenario.individualEach)} per herder`;
  controls.socialTotal.textContent = `${formatNumber(scenario.optimalTotal)} cows`;
  controls.socialEach.textContent = `${formatNumber(scenario.optimalEach)} per herder`;
  controls.payoff.textContent = formatNumber(scenario.payoff);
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
  state.feeLevel = optimalFee(state.herders);
  render();
});

controls.feeLevel.addEventListener("input", (event) => {
  state.feeLevel = Number(event.target.value);
  render();
});

controls.capLevel.addEventListener("input", (event) => {
  state.capLevel = Number(event.target.value);
  render();
});

render();
