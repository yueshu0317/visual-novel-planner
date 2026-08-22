# 从这个原型学代码

这个项目先不用游戏引擎，也不用复杂框架。我们用最基础的网页三件套做原型：

- `prototype.html`：放页面结构。比如标题、属性面板、行动按钮、日志区域。
- `prototype.css`：放视觉样式。比如颜色、排版、按钮、属性条。
- `prototype.js`：放游戏规则。比如属性、行动、事件判定、结局条件。

## 先理解一个网页游戏怎么运行

最小循环是：

```text
玩家点击行动
→ JS 修改 state
→ JS 判断有没有事件判定
→ JS 重新 render 页面
→ 玩家看到新结果
```

在 `prototype.js` 里，最重要的是这几个概念：

## 1. state 是游戏当前状态

`state` 记录玩家现在的所有进度：

```js
stats: {
  observation: 1,
  empathy: 1,
  action: 1,
  reason: 1,
  expression: 1
}
```

这就像 RPG 存档。观察力、共情、行动力、理性、表达力都放在这里。

## 2. actions 是玩家能做的行动

每个行动都有名字、说明和效果：

```js
{
  id: "photo",
  name: "摄影社活动",
  effects: { observation: 1, presenceXu: 5 }
}
```

意思是：玩家选择“摄影社活动”后，观察力 +1，许眠存在感 +5。

## 3. checks 是关键事件判定

事件判定会检查玩家属性够不够：

```js
requirement: { empathy: 3, expression: 2 }
```

意思是：共情至少 3，表达力至少 2，事件才成功。

## 4. render 是把数据画到页面上

代码不会自动显示变化。每次 `state` 改了，都要调用 `render()`，把新数值重新画出来。

这是前端最核心的想法：

```text
数据变了 → 重新显示页面
```

## 下一步建议

现在原型已经从 1 周目升级成 3 周目。新增的学习点是：

1. `loop` 表示第几周目。
2. `phase` 表示当前是在游玩、周目结算，还是最终结局。
3. `failedChecks` 记录失败过的关键判定。
4. `passedChecks` 记录成功过的关键判定。

这就是“多周目策略”的代码基础：玩家失败后，游戏不是直接结束，而是把失败原因转化成下一周目的信息。

下一步最适合做：

现在行动已经有时段限制。新增的学习点是：

```js
slots: [0, 1]
```

这里的 `0`、`1`、`2` 分别代表上午、下午、晚上。

判断某个行动当前能不能做，用的是：

```js
action.slots.includes(state.slot)
```

意思是：当前时段 `state.slot` 是否包含在这个行动允许的时段列表里。

下一步最适合做：

现在页面已经有“本周日历”。新增的学习点是：

```js
Array.from({ length: DAYS_PER_LOOP }, (_, index) => {
  const day = index + 1;
})
```

这段代码会生成 7 个日历格子。`index` 从 0 开始，所以真正显示的天数要用 `index + 1`。

日历不是另外写死一份事件表，而是从 `checks` 里读取当前周目的关键事件：

```js
checks.filter((check) => check.loop === state.loop)
```

意思是：只拿当前周目的事件。

下一步最适合做：

现在关键事件已经有“对话选择”。新增的学习点是：

```js
phase: "choice"
```

这表示当前不是选择日程行动，而是在关键事件里选择回应。

每个关键事件现在有 `choices`：

```js
choices: [
  { text: "说出正确回应", correct: true },
  { text: "说出错误回应", correct: false }
]
```

最终是否成功由两部分共同决定：

```js
const passed = statPassed && choicePassed;
```

意思是：属性达标，并且回应方向正确，事件才完整成功。

下一步最适合做：

现在结局有了更明显的演出差异。新增的学习点是：函数不一定只返回一句话，也可以返回一个“对象”。

```js
return {
  title: "普通真相线",
  type: "truth",
  text: "你触碰到了苏晚晴的真相。",
  achieved: truthRequirements,
  missing: perfectRequirements.filter((item) => !item.met)
};
```

这个对象里同时放了结局标题、类型、说明、已达成条件、未达成条件。

页面显示时，`renderEnding()` 会读取这个对象：

```js
const ending = getEnding();
sceneTitle.textContent = ending.title;
sceneText.textContent = ending.text;
```

这就是“数据”和“显示”分开的写法。以后要换结局文案，只改数据；要换界面样式，只改显示和 CSS。

下一步最适合做：

现在加入了一个数值平衡检查脚本：

```powershell
node balance-check.js
```

它会自动模拟两条路线：

1. `plannedRoute`：规划路线，应该进入“完美入口”。
2. `carelessRoute`：随意路线，应该进不了“完美入口”。

这类脚本的作用是帮我们避免“凭感觉调数值”。如果以后改了行动收益或结局门槛，只要运行它，就能知道有没有把游戏调坏。

这一步还加了资源上限：

```js
const flagLimits = {
  affectionSu: 100,
  trustLin: 100,
  presenceXu: 100,
  anchors: 6
};
```

这样好感、信任、存在感、锚点不会无限增长。尤其是 `anchors: 6`，表示这个 demo 里最多只有 6 个关键记忆锚点。

下一步最适合做：

现在加入了简单存档。新增的学习点是浏览器的 `localStorage`。

```js
localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
```

这句会把当前 `state` 变成字符串，存进浏览器。

读档时反过来：

```js
const saved = JSON.parse(raw);
```

`JSON.stringify` 是把对象变成文本，`JSON.parse` 是把文本变回对象。

这就是最简单的网页游戏存档。它只保存在当前浏览器里，不会上传到服务器。

下一步最适合做：

1. 做一个结局图鉴，记录打出过的结局。
2. 继续增加事件，让平衡检查覆盖更多路线。
3. 把更多剧情文本放进单独的数据结构，减少规则代码里的长文本。
