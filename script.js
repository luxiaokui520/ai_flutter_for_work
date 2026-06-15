const samples = {
  requirement: {
    title: "需求输入",
    hint: "输入产品需求、交互说明、设备链路和页面目标。",
    value: `需求名称：设备详情页增加远程控制能力

背景：
用户进入设备详情页后，需要查看设备在线状态、电量、固件版本，并支持对设备执行开关机控制。

页面模块：
1. 顶部设备状态卡片：展示设备名称、在线状态、电量。
2. 设备信息区：展示固件版本、SN、最近连接时间。
3. 控制区：开机、关机、刷新状态。

交互：
- 进入页面时加载设备详情。
- 点击刷新时重新查询设备状态。
- 点击开机/关机后下发控制命令，并轮询命令结果。
- 控制中按钮不可重复点击。
- 设备离线时控制按钮置灰。

异常场景：
- 接口失败、设备离线、控制超时、权限不足、页面退出后接口返回。`,
  },
  interface: {
    title: "接口说明",
    hint: "输入接口路径、字段、错误码和示例 JSON。",
    value: `GET /api/device/detail
request:
- deviceId: string, required
response:
- deviceId: string
- deviceName: string
- onlineStatus: string, enum: online/offline/unknown
- batteryLevel: int?, 0-100
- firmwareVersion: string?
- sn: string
- lastConnectedAt: string?

POST /api/device/command
request:
- deviceId: string, required
- command: string, enum: power_on/power_off
response:
- commandId: string
- accepted: bool

GET /api/device/command/result
request:
- commandId: string, required
response:
- status: string, enum: pending/success/failed/timeout
- message: string?

错误码：
40101 权限不足
40404 设备不存在
50012 设备无响应
50030 控制命令超时`,
  },
  component: {
    title: "组件索引",
    hint: "输入项目已有组件，AI 会给出复用和扩展建议。",
    value: `CommonAppBar
- 路径：lib/common/widgets/common_app_bar.dart
- 用途：标准页面标题栏

LoadingView
- 路径：lib/common/widgets/loading_view.dart
- 用途：页面加载状态

EmptyView
- 路径：lib/common/widgets/empty_view.dart
- 用途：空数据状态

ErrorRetryView
- 路径：lib/common/widgets/error_retry_view.dart
- 用途：接口失败后展示错误和重试按钮

PrimaryActionButton
- 路径：lib/common/widgets/primary_action_button.dart
- 用途：主操作按钮，支持 loading/disabled

DeviceStatusBadge
- 路径：lib/features/device/widgets/device_status_badge.dart
- 用途：展示在线、离线、未知状态

DeviceInfoRow
- 路径：lib/features/device/widgets/device_info_row.dart
- 用途：设备详情字段展示`,
  },
  bug: {
    title: "QA Bug",
    hint: "输入 Bug 现象、复现步骤、日志和相关接口返回。",
    value: `Bug 现象：
用户点击关机后退出页面，再进入设备详情页，按钮一直显示“控制中”。

复现步骤：
1. 进入设备详情页。
2. 点击关机。
3. 立即返回上一页。
4. 重新进入同一设备详情页。

期望结果：
重新进入页面后展示设备最新状态，按钮可根据状态恢复。

实际结果：
按钮一直 loading，无法再次点击。

相关日志：
command result returned after page disposed
controller state ignored because mounted=false

接口返回：
status=success, message=null`,
  },
};

const state = {
  panel: "requirement",
  output: "tasks",
  generatedAt: Date.now(),
};

const input = document.querySelector("#sourceInput");
const panelTitle = document.querySelector("#panelTitle");
const panelHint = document.querySelector("#panelHint");
const resultView = document.querySelector("#resultView");
const statusPill = document.querySelector("#statusPill");
const toast = document.querySelector("#toast");

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setPanel(panel) {
  state.panel = panel;
  const sample = samples[panel];
  panelTitle.textContent = sample.title;
  panelHint.textContent = sample.hint;
  input.value = sample.value;

  document.querySelectorAll(".step").forEach((button) => {
    button.classList.toggle("active", button.dataset.panel === panel);
  });
}

function setOutput(output) {
  state.output = output;
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.output === output);
  });
  renderOutput();
}

function detectKeywords() {
  const value = input.value;
  return {
    hasDevice: /设备|device/i.test(value),
    hasCommand: /控制|开机|关机|command/i.test(value),
    hasInterface: /GET|POST|response|request|接口/i.test(value),
    hasBug: /Bug|复现|实际结果|日志/i.test(value),
  };
}

function renderOutput() {
  const data = builders[state.output](detectKeywords());
  resultView.innerHTML = data;
}

function card(title, tag, content, tone = "") {
  return `<article class="result-card"><h3>${title}<span class="tag ${tone}">${tag}</span></h3>${content}</article>`;
}

const builders = {
  tasks() {
    return `<div class="result-grid">
      ${card(
        "页面与模块拆解",
        "开发前",
        `<ol>
          <li>新增或改造 <b>DeviceDetailPage</b>，包含状态卡片、设备信息区、控制区。</li>
          <li>页面状态统一拆分为 loading、success、empty、error、offline、commandSending。</li>
          <li>控制按钮根据设备在线状态和命令状态计算 enabled/loading 文案。</li>
          <li>页面退出时取消轮询，重新进入时以服务端状态为准恢复 UI。</li>
        </ol>`,
        "good",
      )}
      ${card(
        "需要确认的问题",
        "风险",
        `<ul>
          <li>控制命令成功后，设备真实状态是否一定同步更新，还是需要继续查询详情接口？</li>
          <li>控制超时时按钮文案是“重试”还是恢复为原控制按钮？</li>
          <li>权限不足时是否隐藏控制区，还是展示置灰和原因文案？</li>
          <li>页面退出后命令结果返回，是否需要全局缓存 commandId？</li>
        </ul>`,
        "high",
      )}
      ${card(
        "开发任务清单",
        "排期",
        `<ol>
          <li>补充 detail、command、commandResult 三组 repository 方法。</li>
          <li>定义 DeviceDetailState 和 DeviceCommandState。</li>
          <li>接入页面 loading/error/empty 状态。</li>
          <li>实现控制命令轮询和超时处理。</li>
          <li>补充 mock 数据、自测清单和关键日志。</li>
        </ol>`,
        "mid",
      )}
    </div>`;
  },
  reuse() {
    return `<table class="reuse-table">
      <thead><tr><th>页面模块</th><th>建议组件</th><th>处理方式</th><th>注意点</th></tr></thead>
      <tbody>
        <tr><td>标题栏</td><td>CommonAppBar</td><td>直接复用</td><td>标题使用“设备详情”。</td></tr>
        <tr><td>加载态</td><td>LoadingView</td><td>直接复用</td><td>首屏加载使用页面级 loading。</td></tr>
        <tr><td>错误态</td><td>ErrorRetryView</td><td>扩展埋点参数</td><td>重试按钮触发 reloadDetail。</td></tr>
        <tr><td>在线状态</td><td>DeviceStatusBadge</td><td>直接复用</td><td>新增 unknown 映射文案。</td></tr>
        <tr><td>设备字段</td><td>DeviceInfoRow</td><td>组合复用</td><td>空值显示 “--”。</td></tr>
        <tr><td>控制按钮</td><td>PrimaryActionButton</td><td>扩展 loading 文案</td><td>控制中禁止重复点击。</td></tr>
        <tr><td>设备状态卡片</td><td>新增 DeviceStatusCard</td><td>业务组件</td><td>放在 feature/device/widgets。</td></tr>
      </tbody>
    </table>`;
  },
  state() {
    return `<div class="result-grid">
      ${card(
        "状态枚举建议",
        "核心",
        `<pre><code>enum DeviceConnectionState {
  unknown,
  loading,
  online,
  offline,
  error,
}

enum DeviceCommandState {
  idle,
  sending,
  success,
  failed,
  timeout,
}</code></pre>`,
        "good",
      )}
      <article class="result-card">
        <h3>状态流转表<span class="tag mid">控制链路</span></h3>
        <table class="state-table">
          <thead><tr><th>当前状态</th><th>触发动作</th><th>下一状态</th><th>UI 行为</th></tr></thead>
          <tbody>
            <tr><td>online + idle</td><td>点击开机/关机</td><td>sending</td><td>按钮 loading，禁止重复点击</td></tr>
            <tr><td>sending</td><td>轮询 success</td><td>success -> idle</td><td>提示成功，刷新详情</td></tr>
            <tr><td>sending</td><td>轮询 failed</td><td>failed -> idle</td><td>提示失败，按钮恢复</td></tr>
            <tr><td>sending</td><td>超过超时时间</td><td>timeout -> idle</td><td>展示重试入口</td></tr>
            <tr><td>offline</td><td>点击控制</td><td>offline</td><td>按钮置灰，提示设备离线</td></tr>
            <tr><td>page disposed</td><td>接口返回</td><td>ignore/cache</td><td>不更新已销毁页面，可缓存结果</td></tr>
          </tbody>
        </table>
      </article>
    </div>`;
  },
  code() {
    return `<div class="result-grid">
      ${card(
        "Flutter 页面骨架",
        "初稿",
        `<pre><code>class DeviceDetailPage extends ConsumerWidget {
  const DeviceDetailPage({super.key, required this.deviceId});

  final String deviceId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(deviceDetailControllerProvider(deviceId));

    return Scaffold(
      appBar: const CommonAppBar(title: '设备详情'),
      body: state.when(
        loading: () => const LoadingView(),
        error: (error, stack) => ErrorRetryView(
          message: error.toString(),
          onRetry: () => ref.invalidate(deviceDetailControllerProvider(deviceId)),
        ),
        data: (detail) => DeviceDetailContent(detail: detail),
      ),
    );
  }
}</code></pre>`,
        "good",
      )}
      ${card(
        "Repository 初稿",
        "接口",
        `<pre><code>abstract class DeviceRepository {
  Future&lt;DeviceDetailResponse&gt; fetchDeviceDetail(String deviceId);

  Future&lt;DeviceCommandResponse&gt; sendCommand({
    required String deviceId,
    required DeviceCommand command,
  });

  Future&lt;DeviceCommandResultResponse&gt; fetchCommandResult(
    String commandId,
  );
}</code></pre>`,
        "mid",
      )}
    </div>`;
  },
  qa() {
    return `<div class="result-grid">
      ${card(
        "自测 Checklist",
        "提测前",
        `<ul>
          <li>进入页面正常加载详情，字段为空时展示占位。</li>
          <li>设备离线时开机/关机按钮置灰，并展示明确原因。</li>
          <li>控制命令发送中，重复点击不会重复下发命令。</li>
          <li>控制成功后刷新设备详情，状态和按钮恢复。</li>
          <li>控制失败、超时、设备无响应分别展示正确提示。</li>
          <li>弱网下接口慢返回，页面不会出现错乱状态。</li>
          <li>页面退出后接口返回，不更新已销毁页面。</li>
          <li>权限不足时不展示可执行控制动作。</li>
        </ul>`,
        "good",
      )}
      ${card(
        "Bug 分析建议",
        "QA",
        `<ol>
          <li>优先检查 commandId 是否只保存在页面 controller 内，页面销毁后丢失。</li>
          <li>检查按钮 loading 是否由本地 sending 状态驱动，而不是服务端命令结果驱动。</li>
          <li>建议把未完成命令状态写入 provider/cache，重新进入页面时先恢复并查询结果。</li>
          <li>补充日志：deviceId、commandId、页面生命周期、轮询开始/结束原因。</li>
        </ol>`,
        "high",
      )}
    </div>`;
  },
  pitch() {
    return `<div class="result-grid">
      ${card(
        "30 秒介绍",
        "开场",
        `<p>这个 demo 解决的是 Flutter 设备管理开发中最耗时、最容易遗漏的前置分析问题。开发者把产品需求、接口说明和项目组件索引输入后，AI 会自动生成开发拆解、组件复用建议、设备状态机、接口代码初稿和自测清单，帮助开发在写代码前先发现风险。</p>`,
        "good",
      )}
      ${card(
        "比赛亮点",
        "价值",
        `<ul>
          <li>不是让 AI 替代开发，而是把 AI 放在需求分析、初稿生成和质量前置环节。</li>
          <li>特别针对设备控制场景，强调状态机、异常链路和真机验证。</li>
          <li>可沉淀组件索引、Prompt 模板和项目规则，能从个人提效扩展到团队流程。</li>
        </ul>`,
        "mid",
      )}
      ${card(
        "结尾表达",
        "收束",
        `<p>我的目标是把开发方式从“人工读需求、人工查组件、人工补异常”，升级成“AI 辅助结构化、开发者 review 接入、测试风险前置”。这样既能提高个人效率，也能减少团队返工。</p>`,
        "good",
      )}
    </div>`;
  },
};

function buildPrompt() {
  return `请作为 Flutter 设备管理项目的 AI 研发助手，根据下面输入输出结构化分析。

要求：
1. 先拆解页面、接口、状态和异常场景。
2. 优先复用已有组件，不要直接新建重复组件。
3. 涉及设备控制时必须输出状态机。
4. 代码只生成初稿，并标注需要人工确认的问题。
5. 补充自测 Checklist 和 QA 风险点。

输入内容：
${input.value}`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1700);
}

document.querySelectorAll(".step").forEach((button) => {
  button.addEventListener("click", () => setPanel(button.dataset.panel));
});

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => setOutput(button.dataset.output));
});

document.querySelector("#resetBtn").addEventListener("click", () => {
  setPanel(state.panel);
  renderOutput();
  showToast("已恢复示例内容");
});

document.querySelector("#generateBtn").addEventListener("click", () => {
  statusPill.textContent = "生成中";
  statusPill.style.background = "#fff4dc";
  statusPill.style.color = "#7a4b00";
  setTimeout(() => {
    state.generatedAt = Date.now();
    statusPill.textContent = "已生成";
    statusPill.style.background = "#eaf8f4";
    statusPill.style.color = "#075c4c";
    document.querySelector("#savedTime").textContent = detectKeywords().hasInterface ? "42%" : "38%";
    document.querySelector("#riskCount").textContent = detectKeywords().hasBug ? "15" : "12";
    renderOutput();
    showToast("分析结果已更新");
  }, 450);
});

document.querySelector("#copyPromptBtn").addEventListener("click", async () => {
  const prompt = buildPrompt();
  try {
    await navigator.clipboard.writeText(prompt);
    showToast("Prompt 已复制");
  } catch {
    input.value = prompt;
    showToast("已放入输入框");
  }
});

setPanel("requirement");
renderOutput();
