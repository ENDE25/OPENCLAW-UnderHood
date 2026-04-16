/* ======================================
   OPENCLAW — Presentation JS
   Diagram + navigation logic
   ====================================== */

'use strict';

// ── Colour palette (mirrors CSS variables) ─────────────────────────────────
const C = {
  gateway:  '#ef4444',   // red — OpenClaw identity
  channels: '#fb923c',   // orange
  control:  '#f472b6',   // pink
  nodes:    '#34d399',   // green
  model:    '#fbbf24',   // amber
  tools:    '#fb7185',   // rose
  memory:   '#818cf8',   // purple
  sandbox:  '#a78bfa',   // violet
  muted:    '#242428',
  border:   '#2e2e36',
  text:     '#f0f0f2',
  textDim:  '#5a5a6e',
};

// ── Node definitions ────────────────────────────────────────────────────────
// Each node has: id, label, sublabel, colour, x, y (0–600 SVG coords), r (radius)
const NODES = {
  gateway: {
    id: 'gateway', label: 'Gateway', sublabel: ':18789 ws',
    col: C.gateway, x: 300, y: 285, r: 52,
  },
  whatsapp: {
    id: 'whatsapp', label: 'WhatsApp', sublabel: 'bridge',
    col: C.channels, x: 96, y: 175, r: 34,
  },
  telegram: {
    id: 'telegram', label: 'Telegram', sublabel: 'bridge',
    col: C.channels, x: 96, y: 300, r: 34,
  },
  slack: {
    id: 'slack', label: 'Slack', sublabel: '+ 50 more',
    col: C.channels, x: 96, y: 425, r: 34,
  },
  desktop: {
    id: 'desktop', label: 'Desktop', sublabel: 'app / CLI',
    col: C.control, x: 300, y: 90, r: 32,
  },
  webui: {
    id: 'webui', label: 'Web UI', sublabel: 'admin',
    col: C.control, x: 430, y: 130, r: 28,
  },
  node_mac: {
    id: 'node_mac', label: 'macOS', sublabel: 'node',
    col: C.nodes, x: 504, y: 300, r: 28,
  },
  node_ios: {
    id: 'node_ios', label: 'iOS', sublabel: 'node',
    col: C.nodes, x: 480, y: 200, r: 24,
  },
  model: {
    id: 'model', label: 'LLM', sublabel: 'Anthropic / OAI',
    col: C.model, x: 300, y: 510, r: 36,
  },
  tools: {
    id: 'tools', label: 'Tools', sublabel: 'shell · fs · browser',
    col: C.tools, x: 430, y: 470, r: 34,
  },
  sandbox: {
    id: 'sandbox', label: 'Docker', sublabel: 'sandbox',
    col: C.sandbox, x: 500, y: 400, r: 26,
  },
  memory: {
    id: 'memory', label: 'Memory', sublabel: 'JSONL · md · sqlite',
    col: C.memory, x: 170, y: 470, r: 34,
  },
  skills: {
    id: 'skills', label: 'Skills', sublabel: 'ClawHub · local',
    col: C.control, x: 170, y: 130, r: 28,
  },
  queue: {
    id: 'queue', label: 'Lane Queue', sublabel: 'FIFO · serial',
    col: C.gateway, x: 300, y: 210, r: 26,
  },
};

// ── Connection definitions ──────────────────────────────────────────────────
const CONNECTIONS = {
  gw_whatsapp: { from: 'gateway', to: 'whatsapp', col: C.channels },
  gw_telegram: { from: 'gateway', to: 'telegram', col: C.channels },
  gw_slack:    { from: 'gateway', to: 'slack',    col: C.channels },
  gw_desktop:  { from: 'gateway', to: 'desktop',  col: C.control  },
  gw_webui:    { from: 'gateway', to: 'webui',    col: C.control  },
  gw_node_mac: { from: 'gateway', to: 'node_mac', col: C.nodes    },
  gw_node_ios: { from: 'gateway', to: 'node_ios', col: C.nodes    },
  gw_model:    { from: 'gateway', to: 'model',    col: C.model    },
  gw_tools:    { from: 'gateway', to: 'tools',    col: C.tools    },
  gw_memory:   { from: 'gateway', to: 'memory',   col: C.memory   },
  gw_queue:    { from: 'gateway', to: 'queue',    col: C.gateway  },
  tools_sandbox: { from: 'tools', to: 'sandbox',  col: C.sandbox  },
  model_tools: { from: 'model',  to: 'tools',     col: C.tools    },
  gw_skills:   { from: 'gateway', to: 'skills',   col: C.control  },
};

// ── Slide states ────────────────────────────────────────────────────────────
// Each slide declares which nodes/connections are visible and which are "active" (highlighted)
const SLIDE_STATES = [
  // Slide 1 — title, empty diagram
  {
    nodes: [],
    conns: [],
    active_nodes: [],
    active_conns: [],
    legend: [],
  },
  // Slide 2 — single daemon concept
  {
    nodes: ['gateway'],
    conns: [],
    active_nodes: ['gateway'],
    active_conns: [],
    legend: [{ col: C.gateway, label: 'Gateway — the single process' }],
  },
  // Slide 3 — hub-and-spoke architecture
  {
    nodes: ['gateway', 'whatsapp', 'telegram', 'slack', 'desktop', 'webui', 'node_mac', 'node_ios'],
    conns: ['gw_whatsapp', 'gw_telegram', 'gw_slack', 'gw_desktop', 'gw_webui', 'gw_node_mac', 'gw_node_ios'],
    active_nodes: ['gateway'],
    active_conns: ['gw_whatsapp', 'gw_telegram', 'gw_slack'],
    legend: [
      { col: C.gateway,  label: 'Gateway (hub)' },
      { col: C.channels, label: 'Channel bridges' },
      { col: C.control,  label: 'Control clients' },
      { col: C.nodes,    label: 'Nodes (devices)' },
    ],
  },
  // Slide 4 — message lifecycle
  {
    nodes: ['gateway', 'whatsapp', 'telegram', 'slack', 'queue', 'model'],
    conns: ['gw_whatsapp', 'gw_telegram', 'gw_slack', 'gw_queue', 'gw_model'],
    active_nodes: ['whatsapp', 'queue', 'gateway', 'model'],
    active_conns: ['gw_whatsapp', 'gw_queue', 'gw_model'],
    legend: [
      { col: C.channels, label: 'Channel bridge normalises' },
      { col: C.gateway,  label: 'Session resolution + Lane Queue' },
      { col: C.model,    label: 'Agent Runtime' },
    ],
  },
  // Slide 5 — prompt assembly
  {
    nodes: ['gateway', 'model', 'skills', 'memory'],
    conns: ['gw_model', 'gw_skills', 'gw_memory'],
    active_nodes: ['model', 'skills', 'memory'],
    active_conns: ['gw_model', 'gw_skills', 'gw_memory'],
    legend: [
      { col: C.model,   label: 'LLM receives assembled prompt' },
      { col: C.control, label: 'Skills (tool schemas)' },
      { col: C.memory,  label: 'Workspace files injected' },
    ],
  },
  // Slide 6 — agentic loop
  {
    nodes: ['gateway', 'model', 'tools'],
    conns: ['gw_model', 'gw_tools', 'model_tools'],
    active_nodes: ['model', 'tools'],
    active_conns: ['gw_model', 'model_tools'],
    legend: [
      { col: C.model, label: 'Model (text or tool call)' },
      { col: C.tools, label: 'Tool execution → result → re-send' },
    ],
  },
  // Slide 7 — tools + sandbox
  {
    nodes: ['gateway', 'model', 'tools', 'sandbox'],
    conns: ['gw_model', 'gw_tools', 'model_tools', 'tools_sandbox'],
    active_nodes: ['tools', 'sandbox'],
    active_conns: ['model_tools', 'tools_sandbox'],
    legend: [
      { col: C.tools,   label: 'Built-in tools (shell, fs, browser…)' },
      { col: C.sandbox, label: 'Docker sandbox (isolated execution)' },
    ],
  },
  // Slide 8 — memory
  {
    nodes: ['gateway', 'model', 'memory'],
    conns: ['gw_model', 'gw_memory'],
    active_nodes: ['memory', 'model'],
    active_conns: ['gw_memory'],
    legend: [
      { col: C.memory,  label: 'Session history (JSONL)' },
      { col: C.memory,  label: 'Disk memory + FTS5 hybrid search' },
      { col: C.gateway, label: 'Compaction when context fills' },
    ],
  },
  // Slide 9 — extensibility
  {
    nodes: ['gateway', 'skills', 'whatsapp', 'telegram', 'model'],
    conns: ['gw_skills', 'gw_whatsapp', 'gw_telegram', 'gw_model'],
    active_nodes: ['skills'],
    active_conns: ['gw_skills'],
    legend: [
      { col: C.control,  label: 'Skills (SKILL.md + scripts)' },
      { col: C.channels, label: 'Channel plugins' },
      { col: C.model,    label: 'Provider plugins' },
    ],
  },
  // Slide 10 — security
  {
    nodes: ['gateway', 'whatsapp', 'telegram', 'slack', 'tools', 'model'],
    conns: ['gw_whatsapp', 'gw_telegram', 'gw_slack', 'gw_tools', 'gw_model'],
    active_nodes: ['gateway'],
    active_conns: [],
    legend: [
      { col: C.gateway, label: 'Bind to loopback (not 0.0.0.0)' },
      { col: C.tools,   label: 'Tool allowlists + sandboxing' },
      { col: '#f87171', label: 'CVE-2026-25253 — bind exposure' },
    ],
  },
  // Slide 11 — full picture
  {
    nodes: Object.keys(NODES),
    conns: Object.keys(CONNECTIONS),
    active_nodes: Object.keys(NODES),
    active_conns: Object.keys(CONNECTIONS),
    legend: [
      { col: C.gateway,  label: 'Gateway (hub)' },
      { col: C.channels, label: 'Channels' },
      { col: C.model,    label: 'LLM' },
      { col: C.tools,    label: 'Tools' },
      { col: C.memory,   label: 'Memory' },
      { col: C.sandbox,  label: 'Sandbox' },
    ],
  },
];

// ── Slide 3 category sub-states ─────────────────────────────────────────────
let slide3ActiveCategory    = null;
let fileTreeHighlightsOverride = null;

const SLIDE3_CATEGORY_STATES = {
  channels: {
    diagram: {
      nodes:        ['gateway', 'whatsapp', 'telegram', 'slack', 'desktop', 'webui', 'node_mac', 'node_ios'],
      conns:        ['gw_whatsapp', 'gw_telegram', 'gw_slack', 'gw_desktop', 'gw_webui', 'gw_node_mac', 'gw_node_ios'],
      active_nodes: ['gateway', 'whatsapp', 'telegram', 'slack'],
      active_conns: ['gw_whatsapp', 'gw_telegram', 'gw_slack'],
      legend: [
        { col: C.channels, label: 'Channel bridges' },
        { col: C.channels, label: 'WhatsApp · Telegram · Slack · 50+ more' },
      ],
    },
    tree: new Set(['src-channels', 'src-channels-transport', 'src-channels-web', 'src-channels-plugins', 'extensions', 'ext-whatsapp', 'ext-telegram', 'ext-slack']),
  },
  control: {
    diagram: {
      nodes:        ['gateway', 'whatsapp', 'telegram', 'slack', 'desktop', 'webui', 'node_mac', 'node_ios'],
      conns:        ['gw_whatsapp', 'gw_telegram', 'gw_slack', 'gw_desktop', 'gw_webui', 'gw_node_mac', 'gw_node_ios'],
      active_nodes: ['gateway', 'desktop', 'webui'],
      active_conns: ['gw_desktop', 'gw_webui'],
      legend: [
        { col: C.control, label: 'Control clients' },
        { col: C.control, label: 'Desktop app · CLI · Web UI admin' },
      ],
    },
    tree: new Set(['src-gateway', 'src-gateway-ctrl', 'apps', 'app-macos', 'app-ios', 'app-android']),
  },
  nodes: {
    diagram: {
      nodes:        ['gateway', 'whatsapp', 'telegram', 'slack', 'desktop', 'webui', 'node_mac', 'node_ios'],
      conns:        ['gw_whatsapp', 'gw_telegram', 'gw_slack', 'gw_desktop', 'gw_webui', 'gw_node_mac', 'gw_node_ios'],
      active_nodes: ['gateway', 'node_mac', 'node_ios'],
      active_conns: ['gw_node_mac', 'gw_node_ios'],
      legend: [
        { col: C.nodes, label: 'Nodes (devices)' },
        { col: C.nodes, label: 'macOS · iOS · Android · headless' },
      ],
    },
    tree: new Set(['apps', 'app-macos', 'app-ios', 'app-android']),
  },
};

// ── Slide 11 summary step sub-states ────────────────────────────────────────
let slide11ActiveStep = null;

const SLIDE11_ALL_NODES = Object.keys(NODES);
const SLIDE11_ALL_CONNS = Object.keys(CONNECTIONS);

const SLIDE11_STEP_STATES = {
  1: {
    diagram: {
      nodes: SLIDE11_ALL_NODES, conns: SLIDE11_ALL_CONNS,
      active_nodes: ['whatsapp', 'telegram', 'slack'],
      active_conns: [],
      legend: [{ col: C.channels, label: 'Incoming message from the platform' }],
    },
    tree: new Set(['src-channels', 'extensions', 'ext-whatsapp', 'ext-telegram', 'ext-slack']),
  },
  2: {
    diagram: {
      nodes: SLIDE11_ALL_NODES, conns: SLIDE11_ALL_CONNS,
      active_nodes: ['whatsapp', 'telegram', 'slack', 'gateway'],
      active_conns: ['gw_whatsapp', 'gw_telegram', 'gw_slack'],
      legend: [{ col: C.channels, label: 'Channel bridge normalises to internal envelope' }],
    },
    tree: new Set(['src-channels', 'src-channels-transport', 'src-channels-web', 'extensions', 'ext-whatsapp', 'ext-telegram', 'ext-slack']),
  },
  3: {
    diagram: {
      nodes: SLIDE11_ALL_NODES, conns: SLIDE11_ALL_CONNS,
      active_nodes: ['gateway'],
      active_conns: [],
      legend: [{ col: C.gateway, label: 'Session resolution: main · group · isolated' }],
    },
    tree: new Set(['src-gateway', 'src-sessions', 'src-sessions-mgr', 'src-routing']),
  },
  4: {
    diagram: {
      nodes: SLIDE11_ALL_NODES, conns: SLIDE11_ALL_CONNS,
      active_nodes: ['gateway', 'queue'],
      active_conns: ['gw_queue'],
      legend: [{ col: C.gateway, label: 'Lane Queue — FIFO, one run per session' }],
    },
    tree: new Set(['src-sessions', 'src-sessions-lane']),
  },
  5: {
    diagram: {
      nodes: SLIDE11_ALL_NODES, conns: SLIDE11_ALL_CONNS,
      active_nodes: ['gateway', 'model', 'memory', 'skills'],
      active_conns: ['gw_model', 'gw_memory', 'gw_skills'],
      legend: [{ col: C.model, label: 'Prompt assembled from workspace + memory' }],
    },
    tree: new Set(['src-bootstrap', 'src-bootstrap-builder', 'src-bootstrap-ws', 'ws-dir', 'ws-soul', 'ws-agents', 'ws-memory', 'src-memory-sdk']),
  },
  6: {
    diagram: {
      nodes: SLIDE11_ALL_NODES, conns: SLIDE11_ALL_CONNS,
      active_nodes: ['model', 'tools', 'sandbox'],
      active_conns: ['model_tools', 'tools_sandbox'],
      legend: [{ col: C.model, label: 'Model ↔ tools loop until text response' }],
    },
    tree: new Set(['src-agents', 'src-agents-runner', 'src-agents-loop', 'src-agents-tools', 'src-tools-exec', 'src-tools-fs', 'src-tools-browser', 'dockerfile']),
  },
  7: {
    diagram: {
      nodes: SLIDE11_ALL_NODES, conns: SLIDE11_ALL_CONNS,
      active_nodes: ['gateway', 'whatsapp', 'telegram', 'slack', 'desktop'],
      active_conns: ['gw_whatsapp', 'gw_telegram', 'gw_slack', 'gw_desktop'],
      legend: [{ col: C.channels, label: 'Response streamed token-by-token to channel' }],
    },
    tree: new Set(['src-channels', 'src-channels-transport', 'src-gateway']),
  },
};

// ── Slide 9 extensibility plugin sub-states ──────────────────────────────────
let slide9ActivePlugin = null;

const SLIDE9_BASE = {
  nodes: ['gateway', 'skills', 'whatsapp', 'telegram', 'model'],
  conns: ['gw_skills', 'gw_whatsapp', 'gw_telegram', 'gw_model'],
};

const SLIDE9_PLUGIN_STATES = {
  skills: {
    diagram: {
      ...SLIDE9_BASE,
      active_nodes: ['gateway', 'skills'],
      active_conns: ['gw_skills'],
      legend: [{ col: C.control, label: 'Skills — SKILL.md + scripts, hot-loaded' }],
    },
    tree: new Set(['skills', 'skill-github', 'skill-github-md', 'skill-notion', 'skill-coding', 'ws-skills', 'oc-skills']),
  },
  channels: {
    diagram: {
      ...SLIDE9_BASE,
      active_nodes: ['gateway', 'whatsapp', 'telegram'],
      active_conns: ['gw_whatsapp', 'gw_telegram'],
      legend: [{ col: C.channels, label: 'Channel plugins — messaging platform adapters' }],
    },
    tree: new Set(['src-channels', 'src-channels-plugins', 'extensions', 'ext-whatsapp', 'ext-telegram', 'ext-slack', 'packages', 'pkg-plugin-sdk']),
  },
  providers: {
    diagram: {
      ...SLIDE9_BASE,
      active_nodes: ['gateway', 'model'],
      active_conns: ['gw_model'],
      legend: [{ col: C.model, label: 'Provider plugins — Anthropic, OpenAI, local' }],
    },
    tree: new Set(['extensions', 'ext-anthropic', 'ext-openai', 'packages', 'pkg-plugin-sdk']),
  },
  memory: {
    diagram: {
      ...SLIDE9_BASE,
      active_nodes: ['gateway'],
      active_conns: [],
      legend: [{ col: C.memory, label: 'Memory plugins — alternative backends' }],
    },
    tree: new Set(['src-memory-sdk', 'src-memory-store', 'src-memory-search', 'extensions', 'ext-memory', 'packages', 'pkg-memory-sdk']),
  },
};

// ── Slide 8 memory level sub-states ─────────────────────────────────────────
let slide8ActiveLevel = null;

const SLIDE8_BASE = {
  nodes: ['gateway', 'model', 'memory'],
  conns: ['gw_model', 'gw_memory'],
};

const SLIDE8_LEVEL_STATES = {
  1: {
    diagram: {
      ...SLIDE8_BASE,
      active_nodes: ['memory', 'model'],
      active_conns: ['gw_memory'],
      legend: [{ col: C.memory, label: 'Session history — JSONL replayed every turn' }],
    },
    tree: new Set(['oc-sessions', 'oc-session-main', 'src-memory-sdk', 'src-memory-store']),
  },
  2: {
    diagram: {
      ...SLIDE8_BASE,
      active_nodes: ['memory', 'model'],
      active_conns: ['gw_memory'],
      legend: [
        { col: C.memory, label: 'Daily notes → distilled to MEMORY.md' },
        { col: C.memory, label: 'Vector search + SQLite FTS5' },
      ],
    },
    tree: new Set(['ws-memory', 'ws-memory-dir', 'ws-memory-today', 'ws-memory-prev', 'ws-dir', 'oc-memory', 'oc-memory-db', 'src-memory-sdk', 'src-memory-store', 'src-memory-search']),
  },
  3: {
    diagram: {
      ...SLIDE8_BASE,
      active_nodes: ['gateway', 'model'],
      active_conns: ['gw_model'],
      legend: [{ col: C.gateway, label: 'Compaction — oldest turns summarized' }],
    },
    tree: new Set(['src-memory-sdk', 'src-memory-compact']),
  },
};

// ── Slide 4 step sub-states ──────────────────────────────────────────────────
let slide4ActiveStep = null;

const SLIDE4_BASE = {
  nodes: ['gateway', 'whatsapp', 'telegram', 'slack', 'queue', 'model'],
  conns: ['gw_whatsapp', 'gw_telegram', 'gw_slack', 'gw_queue', 'gw_model'],
};

const SLIDE4_STEP_STATES = {
  1: {
    diagram: {
      ...SLIDE4_BASE,
      active_nodes: ['whatsapp', 'telegram', 'slack', 'gateway'],
      active_conns: ['gw_whatsapp', 'gw_telegram', 'gw_slack'],
      legend: [{ col: C.channels, label: 'Channel bridge normalises the message' }],
    },
    tree: new Set(['src-channels', 'src-channels-transport', 'src-channels-web', 'src-channels-plugins', 'extensions', 'ext-whatsapp', 'ext-telegram', 'ext-slack']),
  },
  2: {
    diagram: {
      ...SLIDE4_BASE,
      active_nodes: ['gateway'],
      active_conns: [],
      legend: [{ col: C.gateway, label: 'Session resolution: main · group · isolated' }],
    },
    tree: new Set(['src-sessions', 'src-sessions-mgr', 'src-routing']),
  },
  3: {
    diagram: {
      ...SLIDE4_BASE,
      active_nodes: ['gateway', 'queue'],
      active_conns: ['gw_queue'],
      legend: [{ col: C.gateway, label: 'Lane Queue — FIFO, one run per session' }],
    },
    tree: new Set(['src-sessions', 'src-sessions-lane']),
  },
  4: {
    diagram: {
      ...SLIDE4_BASE,
      active_nodes: ['gateway', 'model'],
      active_conns: ['gw_model'],
      legend: [{ col: C.model, label: 'Agent Runtime — prompt assembly + agentic loop' }],
    },
    tree: new Set(['src-agents', 'src-agents-runner', 'src-agents-loop', 'src-bootstrap', 'src-bootstrap-builder']),
  },
};

// ── State ───────────────────────────────────────────────────────────────────
let currentSlide = 1;
const totalSlides = SLIDE_STATES.length;

// ── DOM refs ─────────────────────────────────────────────────────────────────
const svgConn   = document.getElementById('connections');
const svgNodes  = document.getElementById('nodes');
const svgLabels = document.getElementById('labels');
const legend    = document.getElementById('diagramLegend');
const btnPrev   = document.getElementById('btnPrev');
const btnNext   = document.getElementById('btnNext');
const slideNum  = document.getElementById('slideNumber');
const navDots   = document.getElementById('navDots');

// ── Build nav dots ───────────────────────────────────────────────────────────
function buildDots() {
  navDots.innerHTML = '';
  for (let i = 1; i <= totalSlides; i++) {
    const d = document.createElement('div');
    d.className = 'nav-dot' + (i === currentSlide ? ' active' : '');
    d.addEventListener('click', () => goTo(i));
    navDots.appendChild(d);
  }
}

// ── SVG helpers ──────────────────────────────────────────────────────────────
function svgEl(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

// ── Draw Gateway mascot node ─────────────────────────────────────────────────
function drawGatewayMascot(cx, cy, r, alpha) {
  const size = r * 2.2;

  // Outer glow ring
  const glow = svgEl('circle', {
    cx, cy, r: r + 10,
    fill: 'none',
    stroke: C.gateway,
    'stroke-width': 1.5,
    'stroke-opacity': 0.2 * alpha,
  });
  svgNodes.appendChild(glow);

  // Inner glow fill
  const glow2 = svgEl('circle', {
    cx, cy, r: r + 4,
    fill: 'rgba(239,68,68,0.07)',
    stroke: C.gateway,
    'stroke-width': 1,
    'stroke-opacity': 0.3 * alpha,
  });
  svgNodes.appendChild(glow2);

  // Image via foreignObject (works in browser SVG)
  const fo = svgEl('image', {
    href: 'openclaw.png',
    x: cx - size / 2,
    y: cy - size / 2,
    width: size,
    height: size,
    opacity: alpha,
    class: 'node-circle node-gateway',
    style: 'image-rendering: auto;',
  });
  svgNodes.appendChild(fo);

  // "Gateway" label below
  const label = svgEl('text', {
    x: cx, y: cy + r + 16,
    fill: C.gateway,
    'fill-opacity': alpha,
    class: 'node-label',
    style: 'font-size: 11px; font-weight: 700',
  });
  label.textContent = 'Gateway';
  svgLabels.appendChild(label);

  const sub = svgEl('text', {
    x: cx, y: cy + r + 27,
    fill: C.gateway,
    'fill-opacity': alpha * 0.6,
    class: 'node-sub-label',
  });
  sub.textContent = ':18789 ws';
  svgLabels.appendChild(sub);
}

// ── Render diagram ───────────────────────────────────────────────────────────
function renderDiagram(state) {
  svgConn.innerHTML   = '';
  svgNodes.innerHTML  = '';
  svgLabels.innerHTML = '';
  legend.innerHTML    = '';

  const visibleNodes = new Set(state.nodes);
  const visibleConns = new Set(state.conns);
  const activeNodes  = new Set(state.active_nodes);
  const activeConns  = new Set(state.active_conns);

  // Draw connections
  for (const [id, conn] of Object.entries(CONNECTIONS)) {
    if (!visibleConns.has(id)) continue;
    const from = NODES[conn.from];
    const to   = NODES[conn.to];
    const isActive = activeConns.has(id);

    const line = svgEl('line', {
      x1: from.x, y1: from.y,
      x2: to.x,   y2: to.y,
      stroke: conn.col,
      'stroke-width': isActive ? 2 : 1,
      'stroke-opacity': isActive ? 0.75 : 0.2,
      class: 'conn-line' + (isActive ? ' active' : ''),
    });
    svgConn.appendChild(line);
  }

  // Draw nodes
  for (const [id, node] of Object.entries(NODES)) {
    if (!visibleNodes.has(id)) continue;
    const isActive  = activeNodes.has(id);
    const isGateway = id === 'gateway';
    const alpha     = isActive ? 1 : 0.28;

    if (isGateway) {
      drawGatewayMascot(node.x, node.y, node.r, alpha);
      continue;
    }

    // Outer glow ring for active non-gateway nodes
    if (isActive) {
      const glow = svgEl('circle', {
        cx: node.x, cy: node.y,
        r: node.r + 7,
        fill: 'none',
        stroke: node.col,
        'stroke-width': 1,
        'stroke-opacity': 0.2,
      });
      svgNodes.appendChild(glow);
    }

    // Main circle
    const circle = svgEl('circle', {
      cx: node.x, cy: node.y, r: node.r,
      fill: 'rgba(12,12,14,0.9)',
      stroke: node.col,
      'stroke-width': isActive ? 1.5 : 1,
      'stroke-opacity': isActive ? 0.85 : 0.22,
      class: 'node-circle',
    });
    svgNodes.appendChild(circle);

    // Label
    const labelY = node.sublabel ? node.y - 6 : node.y;
    const label = svgEl('text', {
      x: node.x, y: labelY,
      fill: node.col,
      'fill-opacity': alpha,
      class: 'node-label',
      style: 'font-size: 10px; font-weight: 600',
    });
    label.textContent = node.label;
    svgLabels.appendChild(label);

    if (node.sublabel) {
      const sub = svgEl('text', {
        x: node.x, y: node.y + 9,
        fill: node.col,
        'fill-opacity': isActive ? 0.55 : 0.18,
        class: 'node-sub-label',
      });
      sub.textContent = node.sublabel;
      svgLabels.appendChild(sub);
    }
  }

  // Legend
  for (const item of state.legend) {
    const el = document.createElement('div');
    el.className = 'legend-item';
    el.innerHTML = `<div class="legend-dot" style="background:${item.col}"></div><span>${item.label}</span>`;
    legend.appendChild(el);
  }
}

// ════════════════════════════════════════════════════════
//  FILE TREE
// ════════════════════════════════════════════════════════

// ── Tree data ─────────────────────────────────────────────────────────────────
// Each node: { id, name, type:'dir'|'file', ext, badge?, children? }
const TREE_SOURCE = {
  id: 'root-src', name: 'openclaw/', type: 'dir', ext: 'dir', children: [
    { id: 'src', name: 'src/', type: 'dir', ext: 'dir', children: [
      { id: 'src-gateway', name: 'gateway/', type: 'dir', ext: 'dir', badge: ':18789', children: [
        { id: 'src-gateway-proto', name: 'protocol/', type: 'dir', ext: 'dir', children: [] },
        { id: 'src-gateway-server', name: 'server/', type: 'dir', ext: 'dir', children: [] },
        { id: 'src-gateway-auth', name: 'auth.ts', type: 'file', ext: 'ts' },
        { id: 'src-gateway-health', name: 'channel-health-monitor.ts', type: 'file', ext: 'ts' },
        { id: 'src-gateway-creds', name: 'credentials.ts', type: 'file', ext: 'ts' },
        { id: 'src-gateway-ctrl', name: 'control-ui.ts', type: 'file', ext: 'ts' },
      ]},
      { id: 'src-channels', name: 'channels/', type: 'dir', ext: 'dir', badge: '50+', children: [
        { id: 'src-channels-transport', name: 'transport/', type: 'dir', ext: 'dir', children: [] },
        { id: 'src-channels-web', name: 'web/', type: 'dir', ext: 'dir', children: [] },
        { id: 'src-channels-plugins', name: 'plugins/', type: 'dir', ext: 'dir', children: [] },
      ]},
      { id: 'src-sessions', name: 'sessions/', type: 'dir', ext: 'dir', children: [
        { id: 'src-sessions-mgr', name: 'SessionManager.ts', type: 'file', ext: 'ts' },
        { id: 'src-sessions-lane', name: 'LaneQueue.ts', type: 'file', ext: 'ts' },
      ]},
      { id: 'src-routing', name: 'routing/', type: 'dir', ext: 'dir', children: [] },
      { id: 'src-agents', name: 'agents/', type: 'dir', ext: 'dir', children: [
        { id: 'src-agents-runner', name: 'AgentRunner.ts', type: 'file', ext: 'ts' },
        { id: 'src-agents-loop', name: 'agenticLoop.ts', type: 'file', ext: 'ts' },
        { id: 'src-agents-tools', name: 'tools/', type: 'dir', ext: 'dir', children: [
          { id: 'src-tools-exec', name: 'exec.ts', type: 'file', ext: 'ts' },
          { id: 'src-tools-fs', name: 'fs.ts', type: 'file', ext: 'ts' },
          { id: 'src-tools-browser', name: 'browser.ts', type: 'file', ext: 'ts' },
          { id: 'src-tools-cron', name: 'cron.ts', type: 'file', ext: 'ts' },
          { id: 'src-tools-canvas', name: 'canvas.ts', type: 'file', ext: 'ts' },
        ]},
      ]},
      { id: 'src-bootstrap', name: 'bootstrap/', type: 'dir', ext: 'dir', children: [
        { id: 'src-bootstrap-builder', name: 'PromptBuilder.ts', type: 'file', ext: 'ts' },
        { id: 'src-bootstrap-ws', name: 'workspaceLoader.ts', type: 'file', ext: 'ts' },
      ]},
      { id: 'src-memory-sdk', name: 'memory-host-sdk/', type: 'dir', ext: 'dir', children: [
        { id: 'src-memory-store', name: 'MemoryStore.ts', type: 'file', ext: 'ts' },
        { id: 'src-memory-compact', name: 'Compactor.ts', type: 'file', ext: 'ts' },
        { id: 'src-memory-search', name: 'hybridSearch.ts', type: 'file', ext: 'ts' },
      ]},
      { id: 'src-mcp', name: 'mcp/', type: 'dir', ext: 'dir', children: [] },
      { id: 'src-plugins', name: 'plugins/', type: 'dir', ext: 'dir', children: [] },
      { id: 'src-daemon', name: 'daemon/', type: 'dir', ext: 'dir', children: [
        { id: 'src-daemon-entry', name: 'entry.ts', type: 'file', ext: 'ts' },
      ]},
      { id: 'src-security', name: 'security/', type: 'dir', ext: 'dir', children: [] },
      { id: 'src-config', name: 'config/', type: 'dir', ext: 'dir', children: [] },
    ]},
    { id: 'extensions', name: 'extensions/', type: 'dir', ext: 'dir', badge: '130+', children: [
      { id: 'ext-anthropic', name: 'anthropic/', type: 'dir', ext: 'dir', children: [] },
      { id: 'ext-openai', name: 'openai/', type: 'dir', ext: 'dir', children: [] },
      { id: 'ext-whatsapp', name: 'whatsapp-baileys/', type: 'dir', ext: 'dir', children: [] },
      { id: 'ext-telegram', name: 'telegram-grammy/', type: 'dir', ext: 'dir', children: [] },
      { id: 'ext-slack', name: 'slack-bolt/', type: 'dir', ext: 'dir', children: [] },
      { id: 'ext-memory', name: 'memory-core/', type: 'dir', ext: 'dir', children: [] },
    ]},
    { id: 'skills', name: 'skills/', type: 'dir', ext: 'dir', badge: '60+', children: [
      { id: 'skill-github', name: 'github/', type: 'dir', ext: 'dir', children: [
        { id: 'skill-github-md', name: 'SKILL.md', type: 'file', ext: 'md' },
      ]},
      { id: 'skill-notion', name: 'notion/', type: 'dir', ext: 'dir', children: [] },
      { id: 'skill-coding', name: 'coding-agent/', type: 'dir', ext: 'dir', children: [] },
    ]},
    { id: 'apps', name: 'apps/', type: 'dir', ext: 'dir', children: [
      { id: 'app-macos', name: 'macos/', type: 'dir', ext: 'dir', children: [] },
      { id: 'app-ios', name: 'ios/', type: 'dir', ext: 'dir', children: [] },
      { id: 'app-android', name: 'android/', type: 'dir', ext: 'dir', children: [] },
    ]},
    { id: 'packages', name: 'packages/', type: 'dir', ext: 'dir', children: [
      { id: 'pkg-plugin-sdk', name: 'plugin-sdk/', type: 'dir', ext: 'dir', children: [] },
      { id: 'pkg-memory-sdk', name: 'memory-host-sdk/', type: 'dir', ext: 'dir', children: [] },
    ]},
    { id: 'dockerfile', name: 'Dockerfile', type: 'file', ext: 'docker' },
    { id: 'pkg-json', name: 'package.json', type: 'file', ext: 'json' },
    { id: 'tsconfig', name: 'tsconfig.json', type: 'file', ext: 'json' },
  ],
};

const TREE_WORKSPACE = {
  id: 'root-ws', name: '~/.openclaw/', type: 'dir', ext: 'dir', children: [
    { id: 'ws-dir', name: 'workspace/', type: 'dir', ext: 'dir', children: [
      { id: 'ws-soul',     name: 'SOUL.md',     type: 'file', ext: 'md', badge: 'persona' },
      { id: 'ws-agents',   name: 'AGENTS.md',   type: 'file', ext: 'md', badge: 'ops' },
      { id: 'ws-user',     name: 'USER.md',     type: 'file', ext: 'md' },
      { id: 'ws-identity', name: 'IDENTITY.md', type: 'file', ext: 'md' },
      { id: 'ws-tools',    name: 'TOOLS.md',    type: 'file', ext: 'md' },
      { id: 'ws-memory',   name: 'MEMORY.md',   type: 'file', ext: 'md', badge: 'distilled' },
      { id: 'ws-heartbeat',name: 'HEARTBEAT.md',type: 'file', ext: 'md' },
      { id: 'ws-memory-dir', name: 'memory/', type: 'dir', ext: 'dir', children: [
        { id: 'ws-memory-today', name: '2026-04-14.md', type: 'file', ext: 'md' },
        { id: 'ws-memory-prev',  name: '2026-04-13.md', type: 'file', ext: 'md' },
      ]},
      { id: 'ws-skills', name: 'skills/', type: 'dir', ext: 'dir', children: [] },
      { id: 'ws-canvas', name: 'canvas/',  type: 'dir', ext: 'dir', children: [] },
    ]},
    { id: 'oc-sessions', name: 'sessions/', type: 'dir', ext: 'dir', children: [
      { id: 'oc-session-main', name: 'main.jsonl', type: 'file', ext: 'json' },
    ]},
    { id: 'oc-memory', name: 'memory/', type: 'dir', ext: 'dir', children: [
      { id: 'oc-memory-db', name: 'memory.db', type: 'file', ext: 'db', badge: 'FTS5' },
    ]},
    { id: 'oc-skills', name: 'skills/', type: 'dir', ext: 'dir', children: [] },
    { id: 'oc-credentials', name: 'credentials/', type: 'dir', ext: 'dir', badge: 'plaintext!' },
    { id: 'oc-config', name: 'openclaw.json', type: 'file', ext: 'json' },
  ],
};

// ── Highlight map per slide (set of node IDs, works across both trees) ────────
const SLIDE_HIGHLIGHTS = [
  // Slide 1 — intro
  new Set(),
  // Slide 2 — one process, one daemon
  new Set(['src-daemon', 'src-daemon-entry', 'src-gateway', 'pkg-json']),
  // Slide 3 — hub-and-spoke
  new Set(['src-gateway', 'src-gateway-server', 'src-gateway-proto', 'src-channels', 'apps', 'app-macos', 'app-ios']),
  // Slide 4 — message lifecycle
  new Set(['src-channels', 'src-sessions', 'src-sessions-mgr', 'src-sessions-lane', 'src-routing', 'src-agents', 'src-agents-runner']),
  // Slide 5 — prompt assembly
  new Set(['src-bootstrap', 'src-bootstrap-builder', 'src-bootstrap-ws', 'ws-soul', 'ws-agents', 'ws-user', 'ws-identity', 'ws-tools', 'ws-memory', 'ws-dir']),
  // Slide 6 — agentic loop
  new Set(['src-agents', 'src-agents-runner', 'src-agents-loop', 'extensions', 'ext-anthropic', 'ext-openai']),
  // Slide 7 — tools + sandbox
  new Set(['src-agents-tools', 'src-tools-exec', 'src-tools-fs', 'src-tools-browser', 'src-tools-cron', 'dockerfile']),
  // Slide 8 — memory
  new Set(['src-memory-sdk', 'src-memory-store', 'src-memory-compact', 'src-memory-search', 'ws-memory-dir', 'ws-memory-today', 'ws-memory', 'oc-memory', 'oc-memory-db', 'oc-sessions', 'oc-session-main']),
  // Slide 9 — extensibility / skills
  new Set(['skills', 'skill-github', 'skill-github-md', 'extensions', 'packages', 'pkg-plugin-sdk', 'ws-skills', 'oc-skills', 'src-mcp', 'src-plugins']),
  // Slide 10 — security
  new Set(['src-gateway-auth', 'src-gateway-creds', 'src-security', 'oc-credentials', 'oc-config', 'src-gateway']),
  // Slide 11 — full picture
  new Set(['src-gateway', 'src-channels', 'src-sessions', 'src-agents', 'src-bootstrap', 'src-memory-sdk', 'extensions', 'skills', 'ws-dir', 'oc-sessions', 'oc-memory', 'dockerfile']),
];

// ── Tree state ────────────────────────────────────────────────────────────────
let activeTree = 'source';  // 'source' | 'workspace'
const expanded = new Set(['root-src', 'src', 'root-ws']); // open by default

// ── DOM refs ──────────────────────────────────────────────────────────────────
const ftBody = document.getElementById('ftBody');
const ftTabs = document.querySelectorAll('.ft-tab');

// ── Collect all ancestors of a set of IDs ─────────────────────────────────────
function collectAncestors(node, targets, ancestors = new Set(), path = []) {
  const myPath = [...path, node.id];
  const childrenHit = node.children?.some(c => targets.has(c.id) || collectAncestors(c, targets, ancestors, myPath));
  if (targets.has(node.id) || childrenHit) {
    myPath.forEach(id => ancestors.add(id));
  }
  return targets.has(node.id) || childrenHit;
}

// ── Render a single tree ──────────────────────────────────────────────────────
function renderTree(node, highlights, depth = 0) {
  const isDir    = node.type === 'dir';
  const isHit    = highlights.has(node.id);
  const hasKids  = isDir && node.children && node.children.length > 0;
  const isOpen   = expanded.has(node.id);

  // Decide dim vs highlight vs neutral
  const hasSomeHighlight = highlights.size > 0;
  const isDim = hasSomeHighlight && !isHit;

  const wrap = document.createElement('div');

  // The clickable row
  const row = document.createElement('div');
  row.className = 'ft-node' + (isHit ? ' highlighted' : '') + (isDim && !isHit ? ' dim' : '');
  row.dataset.id = node.id;

  // Indent
  for (let i = 0; i < depth; i++) {
    const sp = document.createElement('span');
    sp.className = 'ft-indent';
    row.appendChild(sp);
  }

  // Arrow
  const arrow = document.createElement('span');
  arrow.className = 'ft-arrow' + (hasKids ? (isOpen ? ' open' : '') : ' leaf');
  arrow.textContent = '▶';
  row.appendChild(arrow);

  // Icon dot
  const icon = document.createElement('span');
  const extMap = { ts:'icon-ts', js:'icon-js', md:'icon-md', json:'icon-json', db:'icon-db', yml:'icon-yml', docker:'icon-docker', dir:'icon-dir' };
  icon.className = 'ft-icon ' + (extMap[node.ext] || 'icon-ts');
  if (isDir) {
    icon.style.cssText = 'width:10px;height:10px;border-radius:2px;background:none;border:1px solid #3d3d4a;';
    if (isHit) icon.style.borderColor = '#ef4444';
  }
  row.appendChild(icon);

  // Name
  const name = document.createElement('span');
  name.className = 'ft-name' + (isDir ? ' dir' : '');
  name.textContent = node.name;
  row.appendChild(name);

  // Badge
  if (node.badge) {
    const badge = document.createElement('span');
    badge.className = 'ft-badge';
    badge.textContent = node.badge;
    badge.style.cssText = `background: rgba(239,68,68,.1); color: #ef4444; border: 1px solid rgba(239,68,68,.2);`;
    row.appendChild(badge);
  }

  wrap.appendChild(row);

  // Children container
  if (hasKids) {
    const childWrap = document.createElement('div');
    childWrap.className = 'ft-children' + (isOpen ? ' open' : '');

    for (const child of node.children) {
      childWrap.appendChild(renderTree(child, highlights, depth + 1));
    }
    wrap.appendChild(childWrap);

    row.addEventListener('click', (e) => {
      e.stopPropagation();
      const isNowOpen = childWrap.classList.toggle('open');
      arrow.classList.toggle('open', isNowOpen);
      if (isNowOpen) expanded.add(node.id);
      else           expanded.delete(node.id);
    });
  }

  return wrap;
}

// ── Render the full tree panel ────────────────────────────────────────────────
function renderFileTree(slideIndex) {
  const highlights = fileTreeHighlightsOverride !== null
    ? fileTreeHighlightsOverride
    : (SLIDE_HIGHLIGHTS[slideIndex] || new Set());
  const tree = activeTree === 'source' ? TREE_SOURCE : TREE_WORKSPACE;

  // Auto-expand ancestors of highlighted nodes
  if (highlights.size > 0) {
    collectAncestors(tree, highlights, new Set());
    // Walk the tree and auto-open parents of highlighted items
    function autoExpand(node) {
      if (!node.children) return false;
      const hasHighlightedDesc = node.children.some(c => highlights.has(c.id) || autoExpand(c));
      if (hasHighlightedDesc) expanded.add(node.id);
      return hasHighlightedDesc || highlights.has(node.id);
    }
    autoExpand(tree);
  }

  ftBody.innerHTML = '';
  ftBody.appendChild(renderTree(tree, highlights, 0));

  // Scroll first highlighted item into view
  requestAnimationFrame(() => {
    const first = ftBody.querySelector('.ft-node.highlighted');
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

// ── Tab switching ─────────────────────────────────────────────────────────────
ftTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    ftTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeTree = tab.dataset.tree;
    renderFileTree(currentSlide - 1);
  });
});

// ── Slide 11 summary step click handler ──────────────────────────────────────
function applySlide11Step(step) {
  const items = document.querySelectorAll('[data-slide="11"] .sf-item');

  if (slide11ActiveStep === step) {
    slide11ActiveStep = null;
    fileTreeHighlightsOverride = null;
    items.forEach(el => el.classList.remove('active'));
    renderDiagram(SLIDE_STATES[10]);
    renderFileTree(10);
    return;
  }

  slide11ActiveStep = step;
  fileTreeHighlightsOverride = SLIDE11_STEP_STATES[step].tree;

  items.forEach(el => el.classList.toggle('active', Number(el.dataset.step) === step));
  renderDiagram(SLIDE11_STEP_STATES[step].diagram);
  renderFileTree(10);
}

// ── Slide 9 plugin click handler ─────────────────────────────────────────────
function applySlide9Plugin(plugin) {
  const items = document.querySelectorAll('[data-slide="9"] [data-plugin]');

  if (slide9ActivePlugin === plugin) {
    slide9ActivePlugin = null;
    fileTreeHighlightsOverride = null;
    items.forEach(el => el.classList.remove('active'));
    renderDiagram(SLIDE_STATES[8]);
    renderFileTree(8);
    return;
  }

  slide9ActivePlugin = plugin;
  fileTreeHighlightsOverride = SLIDE9_PLUGIN_STATES[plugin].tree;

  items.forEach(el => el.classList.toggle('active', el.dataset.plugin === plugin));
  renderDiagram(SLIDE9_PLUGIN_STATES[plugin].diagram);
  renderFileTree(8);
}

// ── Slide 8 memory level click handler ──────────────────────────────────────
function applySlide8Level(level) {
  const levels = document.querySelectorAll('[data-slide="8"] .memory-level');

  if (slide8ActiveLevel === level) {
    slide8ActiveLevel = null;
    fileTreeHighlightsOverride = null;
    levels.forEach(el => el.classList.remove('active'));
    renderDiagram(SLIDE_STATES[7]);
    renderFileTree(7);
    return;
  }

  slide8ActiveLevel = level;
  fileTreeHighlightsOverride = SLIDE8_LEVEL_STATES[level].tree;

  levels.forEach(el => el.classList.toggle('active', Number(el.dataset.level) === level));
  renderDiagram(SLIDE8_LEVEL_STATES[level].diagram);
  renderFileTree(7);
}

// ── Slide 4 step click handler ───────────────────────────────────────────────
function applySlide4Step(step) {
  const steps = document.querySelectorAll('[data-slide="4"] .flow-step');

  if (slide4ActiveStep === step) {
    // Toggle off — restore default slide 4 state
    slide4ActiveStep = null;
    fileTreeHighlightsOverride = null;
    steps.forEach(el => el.classList.remove('active'));
    renderDiagram(SLIDE_STATES[3]);
    renderFileTree(3);
    return;
  }

  slide4ActiveStep = step;
  fileTreeHighlightsOverride = SLIDE4_STEP_STATES[step].tree;

  steps.forEach(el => el.classList.toggle('active', Number(el.dataset.step) === step));
  renderDiagram(SLIDE4_STEP_STATES[step].diagram);
  renderFileTree(3);
}

// ── Slide 3 category click handler ──────────────────────────────────────────
function applySlide3Category(category) {
  const items = document.querySelectorAll('[data-slide="3"] [data-category]');

  if (slide3ActiveCategory === category) {
    // Toggle off — restore default slide 3 state
    slide3ActiveCategory = null;
    fileTreeHighlightsOverride = null;
    items.forEach(el => el.classList.remove('active'));
    renderDiagram(SLIDE_STATES[2]);
    renderFileTree(2);
    return;
  }

  slide3ActiveCategory = category;
  fileTreeHighlightsOverride = SLIDE3_CATEGORY_STATES[category].tree;

  items.forEach(el => el.classList.toggle('active', el.dataset.category === category));
  renderDiagram(SLIDE3_CATEGORY_STATES[category].diagram);
  renderFileTree(2);
}

// ── Go to slide ──────────────────────────────────────────────────────────────
function goTo(n) {
  if (n < 1 || n > totalSlides) return;

  // Clear slide 3 sub-state when leaving
  if (currentSlide === 3 && n !== 3) {
    slide3ActiveCategory = null;
    fileTreeHighlightsOverride = null;
    document.querySelectorAll('[data-slide="3"] [data-category]')
      .forEach(el => el.classList.remove('active'));
  }

  // Clear slide 4 sub-state when leaving; reset steps when entering
  if (currentSlide === 4 && n !== 4) {
    slide4ActiveStep = null;
    fileTreeHighlightsOverride = null;
  }
  if (n === 4) {
    slide4ActiveStep = null;
    fileTreeHighlightsOverride = null;
    document.querySelectorAll('[data-slide="4"] .flow-step')
      .forEach(el => el.classList.remove('active'));
  }

  // Clear slide 11 sub-state when leaving; reset steps when entering
  if (currentSlide === 11 && n !== 11) {
    slide11ActiveStep = null;
    fileTreeHighlightsOverride = null;
  }
  if (n === 11) {
    slide11ActiveStep = null;
    fileTreeHighlightsOverride = null;
    document.querySelectorAll('[data-slide="11"] .sf-item')
      .forEach(el => el.classList.remove('active'));
  }

  // Clear slide 9 sub-state when leaving; reset plugins when entering
  if (currentSlide === 9 && n !== 9) {
    slide9ActivePlugin = null;
    fileTreeHighlightsOverride = null;
  }
  if (n === 9) {
    slide9ActivePlugin = null;
    fileTreeHighlightsOverride = null;
    document.querySelectorAll('[data-slide="9"] [data-plugin]')
      .forEach(el => el.classList.remove('active'));
  }

  // Clear slide 8 sub-state when leaving; reset levels when entering
  if (currentSlide === 8 && n !== 8) {
    slide8ActiveLevel = null;
    fileTreeHighlightsOverride = null;
  }
  if (n === 8) {
    slide8ActiveLevel = null;
    fileTreeHighlightsOverride = null;
    document.querySelectorAll('[data-slide="8"] .memory-level')
      .forEach(el => el.classList.remove('active'));
  }

  // Hide old slide
  document.querySelector('.slide.active')?.classList.remove('active');
  // Show new slide
  const next = document.querySelector(`[data-slide="${n}"]`);
  if (next) next.classList.add('active');

  currentSlide = n;

  // Update counter
  slideNum.textContent = String(n).padStart(2, '0');

  // Update buttons
  btnPrev.disabled = n === 1;
  btnNext.disabled = n === totalSlides;

  // Update dots
  document.querySelectorAll('.nav-dot').forEach((d, i) => {
    d.classList.toggle('active', i + 1 === n);
  });

  // Render diagram
  renderDiagram(SLIDE_STATES[n - 1]);

  // Auto-switch file tree tab based on slide content
  const wsSlides = new Set([5, 8]);
  const targetTree = wsSlides.has(n) ? 'workspace' : 'source';
  if (activeTree !== targetTree) {
    activeTree = targetTree;
    ftTabs.forEach(t => t.classList.toggle('active', t.dataset.tree === targetTree));
  }
  renderFileTree(n - 1);

}

// ── Animate flow steps (slide 4) ────────────────────────────────────────────
function animateFlowSteps() {
  const steps = document.querySelectorAll('.flow-step');
  steps.forEach(s => s.classList.remove('active'));
  let i = 0;
  function nextStep() {
    if (i > 0) steps[i - 1].classList.remove('active');
    if (i < steps.length) {
      steps[i].classList.add('active');
      i++;
      setTimeout(nextStep, 1400);
    } else {
      // All visible at end
      steps.forEach(s => s.classList.add('active'));
    }
  }
  setTimeout(nextStep, 300);
}

// ── Event listeners ──────────────────────────────────────────────────────────
btnPrev.addEventListener('click', () => goTo(currentSlide - 1));
btnNext.addEventListener('click', () => goTo(currentSlide + 1));

document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
    e.preventDefault();
    goTo(currentSlide + 1);
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    e.preventDefault();
    goTo(currentSlide - 1);
  }
});

// Swipe support
let touchStartX = 0;
document.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].clientX; });
document.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 50) goTo(currentSlide + (dx < 0 ? 1 : -1));
});

// ── Keyboard hint ────────────────────────────────────────────────────────────
const hint = document.createElement('div');
hint.className = 'key-hint';
hint.textContent = '← → arrow keys';
document.body.appendChild(hint);
setTimeout(() => { hint.style.opacity = '0'; hint.style.transition = 'opacity 1s'; }, 4000);

// ── Slide 3 category listeners ───────────────────────────────────────────────
document.querySelectorAll('[data-slide="3"] [data-category]').forEach(el => {
  el.addEventListener('click', () => applySlide3Category(el.dataset.category));
});

// ── Slide 4 step listeners ───────────────────────────────────────────────────
document.querySelectorAll('[data-slide="4"] .flow-step').forEach(el => {
  el.addEventListener('click', () => applySlide4Step(Number(el.dataset.step)));
});

// ── Slide 11 summary step listeners ──────────────────────────────────────────
document.querySelectorAll('[data-slide="11"] .sf-item').forEach(el => {
  el.addEventListener('click', () => applySlide11Step(Number(el.dataset.step)));
});

// ── Slide 9 plugin listeners ──────────────────────────────────────────────────
document.querySelectorAll('[data-slide="9"] [data-plugin]').forEach(el => {
  el.addEventListener('click', () => applySlide9Plugin(el.dataset.plugin));
});

// ── Slide 8 memory level listeners ───────────────────────────────────────────
document.querySelectorAll('[data-slide="8"] .memory-level').forEach(el => {
  el.addEventListener('click', () => applySlide8Level(Number(el.dataset.level)));
});

// ── Init ─────────────────────────────────────────────────────────────────────
buildDots();
goTo(1);
