const MAX_STAT = 5;
const MAX_LOOP = 3;
const DAYS_PER_LOOP = 7;
const STORAGE_KEY = "wanqing-prototype-save";
const slots = ["上午", "下午", "晚上"];
const flagLimits = {
  affectionSu: 100,
  trustLin: 100,
  presenceXu: 100,
  anchors: 6
};

const initialState = {
  loop: 1,
  day: 1,
  slot: 0,
  phase: "play",
  stats: {
    observation: 1,
    empathy: 1,
    action: 1,
    reason: 1,
    expression: 1
  },
  flags: {
    affectionSu: 0,
    trustLin: 0,
    presenceXu: 50,
    anchors: 0
  },
  failedChecks: [],
  passedChecks: [],
  pendingCheckId: null,
  log: []
};

const statNames = {
  observation: "观察力",
  empathy: "共情",
  action: "行动力",
  reason: "理性",
  expression: "表达力"
};

const flagNames = {
  affectionSu: "苏晚晴好感",
  trustLin: "林知夏信任",
  presenceXu: "许眠存在感",
  anchors: "记忆锚点"
};

const loopThemes = {
  1: "普通校园恋爱",
  2: "轻微异常",
  3: "角色消失"
};

const actions = [
  {
    id: "library",
    name: "图书馆自习",
    text: "理性 +1。适合准备规则解释和伪记忆判定。",
    slots: [0, 1],
    effects: { reason: 1 }
  },
  {
    id: "photo",
    name: "摄影社活动",
    text: "观察力 +1，许眠存在感 +5。第三周目尤其重要。",
    slots: [1],
    effects: { observation: 1, presenceXu: 5 }
  },
  {
    id: "dinner",
    name: "陪苏晚晴吃晚饭",
    text: "共情 +1，苏晚晴好感 +8。",
    slots: [2],
    effects: { empathy: 1, affectionSu: 8 }
  },
  {
    id: "run",
    name: "操场夜跑",
    text: "行动力 +1。旧教学楼和追赶事件需要它。",
    slots: [2],
    effects: { action: 1 }
  },
  {
    id: "notes",
    name: "整理异常笔记",
    text: "表达力 +1，记忆锚点 +1。",
    slots: [0, 2],
    effects: { expression: 1, anchors: 1 }
  },
  {
    id: "archive",
    name: "和林知夏查档案",
    text: "观察力 +1，林知夏信任 +7。",
    slots: [1, 2],
    effects: { observation: 1, trustLin: 7 }
  }
];

const checks = [
  {
    id: "first-photo-gap",
    loop: 1,
    day: 3,
    slot: 2,
    title: "照片里的空位",
    requirement: { observation: 2 },
    hint: "第一周目 Day 3 晚上需要观察力 2。可以提前参加摄影社或查档案。",
    success: "你发现合照构图里多留了一个空位，像是本来应该站着某个人。",
    failure: "你只觉得照片拍得有点偏，但没有继续追问。",
    choiceFailure: "你把空位当成普通构图问题，错过了它作为异常证据的意义。",
    choices: [
      {
        id: "ask-missing-person",
        text: "问：这里是不是少站了一个人？",
        correct: true
      },
      {
        id: "praise-photo",
        text: "说：构图挺有艺术感的。",
        correct: false
      }
    ],
    successEffects: { anchors: 1, trustLin: 5 }
  },
  {
    id: "umbrella",
    loop: 1,
    day: 4,
    slot: 2,
    title: "雨伞事件",
    requirement: { empathy: 3, expression: 2 },
    hint: "第一周目 Day 4 晚上需要共情 3、表达力 2。只刷苏晚晴好感还不够。",
    success: "你没有把苏晚晴的熟悉感当成玩笑，而是温和地接住了她的不安。",
    failure: "你错过了她真正想确认的事。她笑着说没关系，但关系没有更进一步。",
    choiceFailure: "你回应得太轻巧，苏晚晴把真正想说的话又咽了回去。",
    choices: [
      {
        id: "slowly-find-back",
        text: "说：如果以前很重要，那我们可以慢慢找回来。",
        correct: true
      },
      {
        id: "joke-childhood",
        text: "说：青梅竹马设定也太经典了吧。",
        correct: false
      }
    ],
    successEffects: { affectionSu: 15, anchors: 1 }
  },
  {
    id: "old-form",
    loop: 2,
    day: 1,
    slot: 2,
    title: "报到表旧痕迹",
    requirement: { observation: 3, reason: 2 },
    hint: "第二周目 Day 1 晚上需要观察力 3、理性 2。前一周目最好提前补观察力。",
    success: "你看见自己的名字旁边有被涂掉的旧痕迹，林知夏第一次认真记录你的说法。",
    failure: "你看到了污痕，却没有把它和周目差分联系起来。",
    choiceFailure: "你选择先隐瞒，林知夏无法把这条痕迹纳入调查。",
    choices: [
      {
        id: "tell-lin",
        text: "把旧痕迹告诉林知夏，并请她查原始名单。",
        correct: true
      },
      {
        id: "hide-form",
        text: "先不说，免得被别人当成疑神疑鬼。",
        correct: false
      }
    ],
    successEffects: { trustLin: 10, anchors: 1 }
  },
  {
    id: "xu-name",
    loop: 2,
    day: 6,
    slot: 2,
    title: "叫出许眠的名字",
    requirement: { empathy: 4, observation: 3 },
    hint: "第二周目 Day 6 晚上需要共情 4、观察力 3。许眠线不能一直拖。",
    success: "你在照片变模糊前叫出了许眠的名字，她的轮廓短暂清晰。",
    failure: "你想起有人站在那里，却想不起名字。照片里的空位扩大了。",
    choiceFailure: "你选择顺着系统的空白沉默，许眠的名字又被抹掉了一次。",
    choices: [
      {
        id: "call-xu",
        text: "直接叫出：许眠，你还在这里。",
        correct: true
      },
      {
        id: "stay-silent",
        text: "先沉默观察，确认其他人有没有反应。",
        correct: false
      }
    ],
    successEffects: { presenceXu: 15, anchors: 1 },
    failureEffects: { presenceXu: -15 }
  },
  {
    id: "old-building",
    loop: 3,
    day: 5,
    slot: 2,
    title: "旧教学楼入口",
    requirement: { action: 4, reason: 4, anchors: 4 },
    hint: "第三周目 Day 5 晚上需要行动力 4、理性 4、记忆锚点 4。前两周目要有计划地收集锚点。",
    success: "你压住恐惧穿过重复走廊，带回一张本不该存在的旧照片。",
    failure: "走廊一直回到原点。你安全离开了，但许眠的记录几乎被擦空。",
    choiceFailure: "你选择原路退回，异常空间把这次犹豫记成了让步。",
    choices: [
      {
        id: "mark-wall",
        text: "用异常笔记标记墙面，按记忆锚点逆向前进。",
        correct: true
      },
      {
        id: "return-now",
        text: "立刻原路返回，等准备更充分再来。",
        correct: false
      }
    ],
    successEffects: { anchors: 1, presenceXu: 10 },
    failureEffects: { presenceXu: -20 }
  },
  {
    id: "su-truth",
    loop: 3,
    day: 6,
    slot: 2,
    title: "苏晚晴真相坦白",
    requirement: { empathy: 5, expression: 5, affectionSu: 70 },
    hint: "第三周目 Day 6 晚上需要共情 5、表达力 5、苏晚晴好感 70。最后的承诺不是靠临场选项硬猜。",
    success: "你说出的不是补偿，也不是同情，而是在记忆不完整时依然主动选择她。",
    failure: "你说了正确的话，却没有足够的积累让她相信这不是又一次短暂停留。",
    choiceFailure: "你的回答听起来像补偿，苏晚晴最害怕的正是这种短暂温柔。",
    choices: [
      {
        id: "choose-now",
        text: "说：就算我还没全部想起，我也选择现在的你。",
        correct: true
      },
      {
        id: "make-up",
        text: "说：我会把以前亏欠你的都补回来。",
        correct: false
      }
    ],
    successEffects: { affectionSu: 20, anchors: 1 }
  }
];

let state = loadSavedState();

const sceneText = document.querySelector("#scene-text");
const sceneTitle = document.querySelector("#scene-title");
const checkResult = document.querySelector("#check-result");
const actionList = document.querySelector("#action-list");
const calendarList = document.querySelector("#calendar-list");
const statsList = document.querySelector("#stats-list");
const flagsList = document.querySelector("#flags-list");
const logList = document.querySelector("#log-list");
const saveStatus = document.querySelector("#save-status");

document.querySelector("#restart-btn").addEventListener("click", () => {
  state = structuredClone(initialState);
  clearSavedState();
  render();
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function addEffect(key, amount) {
  if (key in state.stats) {
    state.stats[key] = clamp(state.stats[key] + amount, 0, MAX_STAT);
  }
  if (key in state.flags) {
    state.flags[key] = clamp(state.flags[key] + amount, 0, flagLimits[key]);
  }
}

function storageAvailable() {
  return typeof localStorage !== "undefined";
}

function loadSavedState() {
  if (!storageAvailable()) return structuredClone(initialState);

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(initialState);
    const saved = JSON.parse(raw);
    return {
      ...structuredClone(initialState),
      ...saved,
      stats: { ...initialState.stats, ...saved.stats },
      flags: { ...initialState.flags, ...saved.flags },
      failedChecks: Array.isArray(saved.failedChecks) ? saved.failedChecks : [],
      passedChecks: Array.isArray(saved.passedChecks) ? saved.passedChecks : [],
      log: Array.isArray(saved.log) ? saved.log : []
    };
  } catch {
    return structuredClone(initialState);
  }
}

function saveState() {
  if (!storageAvailable()) {
    saveStatus.textContent = "当前环境不支持存档";
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  saveStatus.textContent = "存档已保存";
}

function clearSavedState() {
  if (storageAvailable()) {
    localStorage.removeItem(STORAGE_KEY);
  }
  saveStatus.textContent = "已重新开始";
}

function chooseAction(action) {
  if (!isActionAvailable(action)) {
    checkResult.className = "result bad";
    checkResult.textContent = `${action.name}现在不能进行。请根据上午、下午、晚上的时段重新规划。`;
    return;
  }

  Object.entries(action.effects).forEach(([key, amount]) => addEffect(key, amount));
  state.log.unshift(`${currentLabel()}：${action.name}`);

  const check = findCurrentCheck();
  if (check) {
    beginDialogue(check);
    render();
    return;
  } else {
    checkResult.className = "result";
    checkResult.textContent = getRoutineText(action);
  }

  advanceTime();
  render();
}

function findCurrentCheck() {
  return checks.find(
    (item) => item.loop === state.loop && item.day === state.day && item.slot === state.slot
  );
}

function isActionAvailable(action) {
  return action.slots.includes(state.slot);
}

function beginDialogue(check) {
  state.phase = "choice";
  state.pendingCheckId = check.id;
  checkResult.className = "result";
  checkResult.textContent = `关键事件触发：${check.title}。先选择回应，再进行属性判定。`;
}

function getPendingCheck() {
  return checks.find((check) => check.id === state.pendingCheckId);
}

function chooseDialogue(choiceId) {
  const check = getPendingCheck();
  const choice = check.choices.find((item) => item.id === choiceId);
  runCheck(check, choice);
  state.pendingCheckId = null;
  state.phase = "play";
  advanceTime();
  render();
}

function getSlotText(action) {
  return action.slots.map((slot) => slots[slot]).join("、");
}

function getRoutineText(action) {
  if (state.loop === 1) {
    return `普通日常：${action.name}让你稳定成长。现在看起来，一切都只是普通大学生活。`;
  }
  if (state.loop === 2) {
    return `轻微异常：${action.name}结束后，你隐约觉得这段时间以前发生过。`;
  }
  return `角色消失：${action.name}结束后，许眠的存在感继续被校园系统消磨。`;
}

function runCheck(check, choice) {
  const statPassed = Object.entries(check.requirement).every(([key, value]) => {
    const source = key in state.stats ? state.stats : state.flags;
    return source[key] >= value;
  });
  const choicePassed = choice ? choice.correct : true;
  const passed = statPassed && choicePassed;

  const effects = passed ? check.successEffects || {} : check.failureEffects || {};
  Object.entries(effects).forEach(([key, amount]) => addEffect(key, amount));

  if (passed && !state.passedChecks.includes(check.id)) {
    state.passedChecks.push(check.id);
  }
  if (!passed && !state.failedChecks.includes(check.id)) {
    state.failedChecks.push(check.id);
  }

  const needText = Object.entries(check.requirement)
    .map(([key, value]) => `${statNames[key] || flagNames[key]} >= ${value}`)
    .join("，");
  const failureText = statPassed ? check.choiceFailure || check.failure : check.failure;
  checkResult.className = passed ? "result good" : "result bad";
  checkResult.textContent = `${check.title}判定：${needText}；回应：${choice.text}。${passed ? check.success : failureText}`;
  state.log.unshift(`${check.title}：${passed ? "成功" : "失败"}`);
}

function advanceTime() {
  state.slot += 1;
  if (state.slot < slots.length) return;

  state.slot = 0;
  state.day += 1;
  drainPresence();

  if (state.day <= DAYS_PER_LOOP) return;

  if (state.loop < MAX_LOOP) {
    state.phase = "loop-end";
  } else {
    state.phase = "ending";
  }
}

function drainPresence() {
  const loss = state.loop === 3 ? 8 : 3;
  state.flags.presenceXu = Math.max(0, state.flags.presenceXu - loss);
}

function nextLoop() {
  state.loop += 1;
  state.day = 1;
  state.slot = 0;
  state.phase = "play";
  state.log.unshift(`进入第 ${state.loop} 周目：${loopThemes[state.loop]}`);
  checkResult.className = "result";
  checkResult.textContent = getLoopHint();
  render();
}

function currentLabel() {
  return `第 ${state.loop} 周目 Day ${state.day} ${slots[state.slot]}`;
}

function getLoopHint() {
  const failed = checks.filter((check) => state.failedChecks.includes(check.id));
  if (failed.length === 0) {
    return "上一周目没有关键失败。你可以尝试更贪心地冲完美结局。";
  }
  return `上一周目失败提示：${failed.map((check) => check.hint).join(" / ")}`;
}

function getEnding() {
  const perfectRequirements = getPerfectEndingRequirements();
  const truthRequirements = getTruthEndingRequirements();
  const perfect = perfectRequirements.every((item) => item.met);
  const truth = truthRequirements.every((item) => item.met);

  if (perfect) {
    return {
      title: "完美入口",
      type: "perfect",
      text: "你用接近最优的三周目策略保住了许眠，也让苏晚晴相信你不是出于补偿才留下。",
      achieved: perfectRequirements,
      missing: []
    };
  }

  if (truth) {
    return {
      title: "普通真相线",
      type: "truth",
      text: "你触碰到了苏晚晴的真相，但许眠或异常空间仍有未修复的部分。",
      achieved: truthRequirements,
      missing: perfectRequirements.filter((item) => !item.met)
    };
  }

  return {
    title: "异常结局",
    type: "bad",
    text: "你抵达第三周目的终点，却没有成长到足以改变结局。失败提示会告诉玩家下一次该优化哪里。",
    achieved: truthRequirements.filter((item) => item.met),
    missing: truthRequirements.filter((item) => !item.met)
  };
}

function getPerfectEndingRequirements() {
  return [
    { label: "共情达到 5", met: state.stats.empathy >= 5 },
    { label: "表达力达到 5", met: state.stats.expression >= 5 },
    { label: "观察力、行动力、理性都至少达到 4", met: state.stats.observation >= 4 && state.stats.action >= 4 && state.stats.reason >= 4 },
    { label: "苏晚晴好感达到 85", met: state.flags.affectionSu >= 85 },
    { label: "林知夏信任达到 45", met: state.flags.trustLin >= 45 },
    { label: "许眠存在感不低于 45", met: state.flags.presenceXu >= 45 },
    { label: "记忆锚点达到 6", met: state.flags.anchors >= 6 },
    { label: "旧教学楼入口事件成功", met: state.passedChecks.includes("old-building") },
    { label: "苏晚晴真相坦白事件成功", met: state.passedChecks.includes("su-truth") }
  ];
}

function getTruthEndingRequirements() {
  return [
    { label: "苏晚晴好感达到 65", met: state.flags.affectionSu >= 65 },
    { label: "记忆锚点达到 4", met: state.flags.anchors >= 4 },
    { label: "苏晚晴真相坦白事件成功", met: state.passedChecks.includes("su-truth") }
  ];
}

function render() {
  document.querySelector("#loop-label").textContent = `第 ${state.loop} 周目`;
  document.querySelector("#day-label").textContent =
    state.phase === "ending" ? "结局" : `Day ${state.day}`;
  document.querySelector("#slot-label").textContent =
    state.phase === "play" || state.phase === "choice" ? slots[state.slot] : "结算";

  if (state.phase === "loop-end") {
    renderLoopEnd();
  } else if (state.phase === "ending") {
    renderEnding();
  } else if (state.phase === "choice") {
    renderDialogue();
  } else {
    renderPlay();
  }

  renderStats();
  renderFlags();
  renderCalendar();
  renderLog();
  saveState();
}

function renderPlay() {
  sceneTitle.textContent = `${currentLabel()} 的校园`;
  sceneText.textContent = getSceneText();
  renderActions();
}

function renderLoopEnd() {
  sceneTitle.textContent = `第 ${state.loop} 周目结束`;
  sceneText.textContent = getLoopHint();
  actionList.innerHTML = `
    <button class="action-card" id="next-loop-btn" type="button">
      <strong>进入下一周目</strong>
      <span>保留属性、关系和失败提示，开始新的 7 天。</span>
    </button>
  `;
  document.querySelector("#next-loop-btn").addEventListener("click", nextLoop);
}

function renderEnding() {
  const ending = getEnding();
  sceneTitle.textContent = ending.title;
  sceneText.textContent = ending.text;
  checkResult.className = `result ending-result ${ending.type}`;
  checkResult.textContent = `结局类型：${ending.title}`;
  actionList.innerHTML = `
    <div class="ending-panel">
      <div>
        <h3>已达成</h3>
        ${renderRequirementList(ending.achieved, "achieved")}
      </div>
      <div>
        <h3>未达成</h3>
        ${renderRequirementList(ending.missing, "missing")}
      </div>
    </div>
  `;
}

function renderRequirementList(items, type) {
  if (items.length === 0) {
    return `<p class="empty-note">没有${type === "achieved" ? "额外达成项" : "缺失项"}。</p>`;
  }
  return `
    <ul class="requirement-list ${type}">
      ${items.map((item) => `<li>${item.label}</li>`).join("")}
    </ul>
  `;
}

function renderDialogue() {
  const check = getPendingCheck();
  sceneTitle.textContent = `关键事件：${check.title}`;
  sceneText.textContent = `选择回应。事件结果会同时检查你的回应方向和这些门槛：${getRequirementText(check.requirement)}。`;
  actionList.innerHTML = check.choices.map((choice) => `
    <button class="action-card choice-card" data-choice="${choice.id}" type="button">
      <strong>${choice.text}</strong>
      <span>回应方向会影响判定结果。</span>
    </button>
  `).join("");

  actionList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => chooseDialogue(button.dataset.choice));
  });
}

function getSceneText() {
  const nextCheck = findCurrentCheck();
  if (nextCheck) {
    return `今晚会触发关键事件：${nextCheck.title}。如果准备不足，事件会失败，但失败原因会成为下一周目的策略提示。`;
  }
  if (state.loop === 1) {
    return "选择一个行动。现在的校园仍然温柔、正常，像普通恋爱养成游戏。";
  }
  if (state.loop === 2) {
    return "选择一个行动。你开始看到上一周目的残影，失败过的判定会变成策略信息。";
  }
  return "选择一个行动。许眠每天都在被系统擦除，你必须在救人、调查和苏晚晴之间取舍。";
}

function renderActions() {
  actionList.innerHTML = actions.map((action) => `
    <button
      class="action-card ${isActionAvailable(action) ? "" : "disabled"}"
      data-action="${action.id}"
      type="button"
      ${isActionAvailable(action) ? "" : "disabled"}
    >
      <strong>${action.name}</strong>
      <span>${action.text}</span>
      <span>可用时段：${getSlotText(action)}</span>
    </button>
  `).join("");

  actionList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      const action = actions.find((item) => item.id === button.dataset.action);
      chooseAction(action);
    });
  });
}

function renderCalendar() {
  const loopChecks = checks.filter((check) => check.loop === state.loop);
  calendarList.innerHTML = Array.from({ length: DAYS_PER_LOOP }, (_, index) => {
    const day = index + 1;
    const check = loopChecks.find((item) => item.day === day);
    const statusClass = day < state.day ? "past" : day === state.day ? "current" : "";
    const eventText = check
      ? `<span class="event-title">${slots[check.slot]}：${check.title}</span>
         <span>需要：${getRequirementText(check.requirement)}</span>`
      : `<span>无固定关键事件</span>`;

    return `
      <div class="calendar-day ${statusClass}">
        <strong>Day ${day}</strong>
        ${eventText}
      </div>
    `;
  }).join("");
}

function getRequirementText(requirement) {
  return Object.entries(requirement)
    .map(([key, value]) => `${statNames[key] || flagNames[key]} ${value}`)
    .join(" / ");
}

function renderStats() {
  statsList.innerHTML = Object.entries(state.stats).map(([key, value]) => `
    <div class="meter">
      <span>${statNames[key]}</span>
      <div class="bar"><span style="width: ${(value / MAX_STAT) * 100}%"></span></div>
      <strong>${value}</strong>
    </div>
  `).join("");
}

function renderFlags() {
  flagsList.innerHTML = Object.entries(state.flags).map(([key, value]) => `
    <div class="flag">
      <span>${flagNames[key]}</span>
      <strong>${value}</strong>
    </div>
  `).join("");
}

function renderLog() {
  logList.innerHTML = state.log.slice(0, 12).map((item) => `<li>${item}</li>`).join("");
}

render();
