const fs = require("fs");
const vm = require("vm");

class ElementStub {
  constructor() {
    this.textContent = "";
    this.innerHTML = "";
    this.className = "";
    this.disabled = false;
    this.dataset = {};
  }

  addEventListener() {}

  querySelector() {
    return new ElementStub();
  }

  querySelectorAll() {
    return [];
  }
}

function createDocumentStub() {
  const elements = new Map();
  return {
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, new ElementStub());
      return elements.get(selector);
    },
    querySelectorAll() {
      return [];
    }
  };
}

function loadGame() {
  const context = {
    console,
    document: createDocumentStub(),
    structuredClone
  };
  const code = `${fs.readFileSync("prototype.js", "utf8")}
this.__game = {
  actions,
  __checks: checks,
  state,
  isActionAvailable,
  currentLabel,
  chooseAction,
  chooseDialogue,
  nextLoop,
  getEnding
};`;
  vm.runInNewContext(code, context);
  return context.__game;
}

function playAction(context, actionId) {
  const action = context.actions.find((item) => item.id === actionId);
  if (!action) throw new Error(`未知行动: ${actionId}`);
  if (!context.isActionAvailable(action)) {
    throw new Error(`行动 ${actionId} 在 ${context.currentLabel()} 不可用`);
  }
  context.chooseAction(action);
}

function choose(context, choiceId) {
  if (context.state.phase !== "choice") {
    throw new Error(`现在不是对话选择阶段，无法选择: ${choiceId}`);
  }
  context.chooseDialogue(choiceId);
}

function nextLoopIfNeeded(context) {
  if (context.state.phase === "loop-end") {
    context.nextLoop();
  }
}

function playRoute(context, route) {
  for (let index = 0; index < route.length; index += 1) {
    const step = route[index];
    if (step.type === "action") {
      playAction(context, step.id);
      const nextStep = route[index + 1];
      if (context.state.phase === "choice" && nextStep?.type !== "choice") {
        const pending = context.state.pendingCheckId;
        const check = context.__checks.find((item) => item.id === pending);
        const wrongChoice = check.choices.find((item) => !item.correct) || check.choices[0];
        choose(context, wrongChoice.id);
      }
    }
    if (step.type === "choice") choose(context, step.id);
    if (step.type === "next-loop") nextLoopIfNeeded(context);
  }
  return context.getEnding();
}

function action(id) {
  return { type: "action", id };
}

function choice(id) {
  return { type: "choice", id };
}

function nextLoop() {
  return { type: "next-loop" };
}

const plannedRoute = [
  action("notes"), action("photo"), action("dinner"),
  action("library"), action("archive"), action("dinner"),
  action("library"), action("photo"), action("dinner"), choice("ask-missing-person"),
  action("notes"), action("archive"), action("dinner"), choice("slowly-find-back"),
  action("notes"), action("photo"), action("run"),
  action("library"), action("photo"), action("run"),
  action("notes"), action("photo"), action("run"),
  nextLoop(),

  action("notes"), action("photo"), action("dinner"), choice("tell-lin"),
  action("library"), action("photo"), action("dinner"),
  action("notes"), action("photo"), action("dinner"),
  action("library"), action("photo"), action("archive"),
  action("notes"), action("photo"), action("archive"),
  action("library"), action("photo"), action("archive"), choice("call-xu"),
  action("notes"), action("photo"), action("dinner"),
  nextLoop(),

  action("notes"), action("photo"), action("dinner"),
  action("library"), action("photo"), action("dinner"),
  action("notes"), action("archive"), action("dinner"),
  action("library"), action("archive"), action("run"),
  action("notes"), action("archive"), action("run"), choice("mark-wall"),
  action("library"), action("archive"), action("dinner"), choice("choose-now"),
  action("notes"), action("archive"), action("dinner")
];

const carelessRoute = Array.from({ length: 63 }, (_, index) => {
  const slot = index % 3;
  if (slot === 0) return action("library");
  if (slot === 1) return action("photo");
  return action("run");
});

function run() {
  const plannedContext = loadGame();
  const carelessContext = loadGame();
  const planned = playRoute(plannedContext, plannedRoute);
  const careless = playRoute(carelessContext, carelessRoute);

  console.log(JSON.stringify({
    planned: {
      title: planned.title,
      missing: planned.missing.length,
      stats: plannedContext.state.stats,
      flags: plannedContext.state.flags
    },
    careless: {
      title: careless.title,
      missing: careless.missing.length,
      stats: carelessContext.state.stats,
      flags: carelessContext.state.flags
    }
  }, null, 2));

  if (planned.title !== "完美入口") {
    throw new Error("规划路线没有进入完美入口，说明门槛过高或路线失效。");
  }
  if (careless.title === "完美入口") {
    throw new Error("随意路线也进入完美入口，说明门槛过低。");
  }
}

run();
