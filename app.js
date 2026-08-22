let project = null;
let activeTab = "overview";
let dirty = false;

const editor = document.querySelector("#editor");
const statusEl = document.querySelector("#status");
const titleEl = document.querySelector("#page-title");

function setStatus(text) {
  statusEl.textContent = text;
}

function markDirty() {
  dirty = true;
  setStatus("有未保存修改");
}

function renderLoadError(message) {
  editor.innerHTML = `
    <section class="panel error-panel">
      <div class="panel-header"><h2>没有连接到本地保存服务</h2></div>
      <p>你现在很可能是直接打开了 <code>index.html</code> 文件。这样浏览器不能读取和保存 <code>project-data.json</code>。</p>
      <p>请用下面这个地址打开编辑器：</p>
      <p><a class="link-button" href="http://127.0.0.1:8766/">http://127.0.0.1:8766/</a></p>
      <p>如果打不开，先双击同目录里的 <code>start-vn-planner.cmd</code>。</p>
      <p class="error-text">错误信息：${escapeHtml(message)}</p>
    </section>
  `;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function textarea(label, path, value, rows = 4) {
  return `
    <div class="field full">
      <label>${label}</label>
      <textarea data-path="${path}" rows="${rows}">${escapeHtml(value)}</textarea>
    </div>
  `;
}

function input(label, path, value) {
  return `
    <div class="field">
      <label>${label}</label>
      <input data-path="${path}" value="${escapeHtml(value)}">
    </div>
  `;
}

function getByPath(path) {
  return path.split(".").reduce((target, key) => target[key], project);
}

function setByPath(path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  const target = keys.reduce((node, key) => node[key], project);
  target[last] = value;
}

function renderOverview() {
  editor.innerHTML = `
    <section class="panel">
      <div class="panel-header"><h2>项目概览</h2></div>
      <div class="grid">
        ${input("标题", "meta.title", project.meta.title)}
        ${input("副标题", "meta.subtitle", project.meta.subtitle)}
        ${input("状态", "meta.status", project.meta.status)}
        ${input("更新时间", "meta.last_updated", project.meta.last_updated)}
        ${textarea("一句话简介", "overview.pitch", project.overview.pitch, 5)}
        ${textarea("风格基调", "overview.tone", project.overview.tone, 4)}
        ${textarea("校园背景", "overview.setting", project.overview.setting, 4)}
        ${textarea("核心循环", "overview.core_loop", project.overview.core_loop, 4)}
      </div>
    </section>
  `;
}

function renderLoops() {
  editor.innerHTML = project.loops.map((loop, index) => `
    <section class="panel">
      <div class="panel-header">
        <h2>${escapeHtml(loop.name)}</h2>
        <button class="mini danger" data-action="delete-loop" data-index="${index}" type="button">删除</button>
      </div>
      <div class="grid">
        ${input("名称", `loops.${index}.name`, loop.name)}
        ${input("主题", `loops.${index}.theme`, loop.theme)}
        ${textarea("目标", `loops.${index}.goal`, loop.goal, 3)}
      </div>
      ${renderStringList("每日事件", `loops.${index}.days`, loop.days)}
      ${renderStringList("关键差分", `loops.${index}.differences`, loop.differences)}
    </section>
  `).join("") + `
    <button data-action="add-loop" type="button">新增周目</button>
  `;
}

function renderCharacters() {
  editor.innerHTML = project.characters.map((character, index) => `
    <section class="panel">
      <div class="panel-header">
        <h2>${escapeHtml(character.name)}</h2>
        <button class="mini danger" data-action="delete-character" data-index="${index}" type="button">删除</button>
      </div>
      <div class="grid">
        ${input("姓名", `characters.${index}.name`, character.name)}
        ${input("定位", `characters.${index}.role`, character.role)}
        ${textarea("表层设定", `characters.${index}.surface`, character.surface, 4)}
        ${textarea("深层真相", `characters.${index}.truth`, character.truth, 4)}
        ${textarea("剧情功能", `characters.${index}.function`, character.function, 3)}
        ${textarea("代表台词", `characters.${index}.quote`, character.quote, 3)}
      </div>
    </section>
  `).join("") + `
    <button data-action="add-character" type="button">新增角色</button>
  `;
}

function renderMechanics() {
  editor.innerHTML = `
    <section class="panel">
      <div class="panel-header"><h2>系统机制</h2></div>
      <div class="grid">
        ${textarea("好感度说明", "mechanics.affection.summary", project.mechanics.affection.summary, 3)}
        ${textarea("存在感说明", "mechanics.presence.summary", project.mechanics.presence.summary, 3)}
        ${textarea("记忆锚点说明", "mechanics.anchors.summary", project.mechanics.anchors.summary, 3)}
        ${textarea("主角属性说明", "mechanics.protagonist_stats.summary", project.mechanics.protagonist_stats.summary, 3)}
      </div>
      ${renderStringList("好感度变量", "mechanics.affection.variables", project.mechanics.affection.variables)}
      ${renderStringList("存在感规则", "mechanics.presence.example_rules", project.mechanics.presence.example_rules)}
      ${renderStringList("记忆锚点", "mechanics.anchors.items", project.mechanics.anchors.items)}
      ${renderStringList("主角属性", "mechanics.protagonist_stats.stats", project.mechanics.protagonist_stats.stats)}
      ${renderStringList("属性判定门槛", "mechanics.protagonist_stats.gates", project.mechanics.protagonist_stats.gates || [])}
      ${textarea("日程行动说明", "mechanics.daily_actions.summary", project.mechanics.daily_actions?.summary || "", 3)}
      ${renderStringList("日程行动示例", "mechanics.daily_actions.examples", project.mechanics.daily_actions?.examples || [])}
      ${textarea("属性检定说明", "mechanics.stat_checks.summary", project.mechanics.stat_checks?.summary || "", 3)}
      ${renderStringList("属性检定规则", "mechanics.stat_checks.rules", project.mechanics.stat_checks?.rules || [])}
      ${textarea("完美结局策略说明", "mechanics.perfect_ending_strategy.summary", project.mechanics.perfect_ending_strategy?.summary || "", 3)}
      ${renderStringList("完美结局要求", "mechanics.perfect_ending_strategy.requirements", project.mechanics.perfect_ending_strategy?.requirements || [])}
    </section>
  `;
}

function renderRoute() {
  editor.innerHTML = `
    <section class="panel">
      <div class="panel-header"><h2>苏晚晴真结局路线</h2></div>
      <div class="grid">
        ${textarea("路线主题", "su_true_route.theme", project.su_true_route.theme, 4)}
        ${textarea("结尾说明", "su_true_route.ending_note", project.su_true_route.ending_note, 4)}
      </div>
      ${renderStringList("进入条件", "su_true_route.conditions", project.su_true_route.conditions)}
      ${renderStringList("关键事件", "su_true_route.key_events", project.su_true_route.key_events)}
    </section>
  `;
}

function renderPlan() {
  editor.innerHTML = `
    <section class="panel">
      <div class="panel-header"><h2>开发计划</h2></div>
      ${renderStringList("任务", "development_plan", project.development_plan)}
    </section>
  `;
}

function renderNotes() {
  editor.innerHTML = project.notes.map((note, index) => `
    <section class="panel subtle">
      <div class="panel-header">
        <h3>记录 ${index + 1}</h3>
        <button class="mini danger" data-action="delete-note" data-index="${index}" type="button">删除</button>
      </div>
      <div class="grid">
        ${input("日期", `notes.${index}.date`, note.date)}
        ${textarea("内容", `notes.${index}.text`, note.text, 3)}
      </div>
    </section>
  `).join("") + `
    <button data-action="add-note" type="button">新增记录</button>
  `;
}

function renderJson() {
  editor.innerHTML = `
    <section class="panel">
      <div class="panel-header"><h2>原始 JSON</h2></div>
      <textarea id="json-editor" class="codebox">${escapeHtml(JSON.stringify(project, null, 2))}</textarea>
    </section>
  `;
}

function renderStringList(label, path, items) {
  return `
    <section class="panel subtle">
      <div class="panel-header">
        <h3>${label}</h3>
        <button class="mini" data-action="add-string" data-path="${path}" type="button">新增</button>
      </div>
      <div class="list">
        ${items.map((item, index) => `
          <div class="list-row">
            <textarea data-list-path="${path}" data-index="${index}" rows="2">${escapeHtml(item)}</textarea>
            <button class="mini danger" data-action="delete-string" data-path="${path}" data-index="${index}" type="button">删除</button>
          </div>
        `).join("")}
      </div>
    </section>
  `;
}

function render() {
  if (!project) {
    renderLoadError("项目数据还没有载入。");
    return;
  }

  titleEl.textContent = project.meta.title || "视觉小说设定编辑器";
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === activeTab);
  });

  const renders = {
    overview: renderOverview,
    loops: renderLoops,
    characters: renderCharacters,
    mechanics: renderMechanics,
    route: renderRoute,
    plan: renderPlan,
    notes: renderNotes,
    json: renderJson
  };
  renders[activeTab]();
}

async function loadProject() {
  if (window.location.protocol === "file:") {
    throw new Error("当前是 file:// 打开方式，不能调用 /api/project。");
  }

  const response = await fetch("/api/project");
  const payload = await response.json();
  if (!payload.ok) throw new Error(payload.error || "读取失败");
  project = payload.data;
  dirty = false;
  render();
  setStatus("已载入");
}

async function saveProject() {
  if (!project) {
    throw new Error("项目数据还没有载入，请先用 http://127.0.0.1:8766/ 打开。");
  }

  if (activeTab === "json") {
    const jsonEditor = document.querySelector("#json-editor");
    if (!jsonEditor) throw new Error("JSON 编辑区不存在，请切回 JSON 页再保存。");
    project = JSON.parse(jsonEditor.value);
  }

  project.meta.last_updated = new Date().toISOString().slice(0, 10);
  const response = await fetch("/api/project", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(project)
  });
  const payload = await response.json();
  if (!payload.ok) throw new Error(payload.error || "保存失败");
  dirty = false;
  render();
  setStatus("已保存到 project-data.json");
}

editor.addEventListener("input", (event) => {
  const target = event.target;
  if (target.id === "json-editor") {
    markDirty();
    return;
  }
  if (target.dataset.path) {
    setByPath(target.dataset.path, target.value);
    markDirty();
  }
  if (target.dataset.listPath) {
    getByPath(target.dataset.listPath)[Number(target.dataset.index)] = target.value;
    markDirty();
  }
});

editor.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { action, path, index } = button.dataset;

  if (action === "add-string") getByPath(path).push("");
  if (action === "delete-string") getByPath(path).splice(Number(index), 1);
  if (action === "add-loop") {
    project.loops.push({ name: "新周目", theme: "", goal: "", days: [], differences: [] });
  }
  if (action === "delete-loop") project.loops.splice(Number(index), 1);
  if (action === "add-character") {
    project.characters.push({ name: "新角色", role: "", surface: "", truth: "", function: "", quote: "" });
  }
  if (action === "delete-character") project.characters.splice(Number(index), 1);
  if (action === "add-note") {
    project.notes.push({ date: new Date().toISOString().slice(0, 10), text: "" });
  }
  if (action === "delete-note") project.notes.splice(Number(index), 1);

  markDirty();
  render();
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    if (!project) {
      renderLoadError("项目数据还没有载入。");
      return;
    }

    if (activeTab === "json") {
      try {
        const jsonEditor = document.querySelector("#json-editor");
        if (jsonEditor) project = JSON.parse(jsonEditor.value);
      } catch (exc) {
        setStatus(`JSON 格式错误：${exc.message}`);
        return;
      }
    }
    activeTab = tab.dataset.tab;
    render();
  });
});

document.querySelector("#save-btn").addEventListener("click", async () => {
  try {
    await saveProject();
  } catch (exc) {
    setStatus(`保存失败：${exc.message}`);
  }
});

document.querySelector("#reload-btn").addEventListener("click", async () => {
  if (dirty && !confirm("当前有未保存修改，确定重载？")) return;
  try {
    await loadProject();
  } catch (exc) {
    setStatus(`重载失败：${exc.message}`);
  }
});

window.addEventListener("beforeunload", (event) => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = "";
});

loadProject().catch((exc) => {
  setStatus(`载入失败：${exc.message}`);
  renderLoadError(exc.message);
});
