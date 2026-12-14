// Runs on linear.app: checks for to-do tickets and shows a popover offering to work on them.
const CHECK_EVERY_MS = 10 * 60 * 1000;
const DEFAULT_FOLDER = '/Users/adi.mintz/Documents/Projects/v4';
const HOST_ID = 'linear-todo-nudge';

// Linear's look: Inter, compact 13px rows, hairline borders, indigo accent, dashed circle for "Todo".
const STYLE = `
  .card {
    --bg: #ffffff; --fg: #282a30; --muted: #6b6f76; --border: #e4e5e9; --hover: #f4f5f8;
    --btn: #ffffff; --btn-border: #dfe1e4; --accent: #5e6ad2; --accent-hover: #4e5ac0; --error: #eb5757;
    position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 360px; max-width: calc(100vw - 32px);
    box-sizing: border-box; font: 400 13px/1.45 "Inter", "Inter UI", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased; color: var(--fg); background: var(--bg);
    border: 1px solid var(--border); border-radius: 8px;
    box-shadow: 0 4px 24px rgba(0, 0, 0, .12), 0 1px 2px rgba(0, 0, 0, .06);
    animation: rise .18s ease-out;
  }
  .card.dark {
    --bg: #1c1d21; --fg: #e3e4e8; --muted: #8a8f98; --border: #2c2d33; --hover: #26272c;
    --btn: #26272c; --btn-border: #35363c; --accent-hover: #6d79e0;
    box-shadow: 0 8px 32px rgba(0, 0, 0, .5), 0 0 0 1px rgba(255, 255, 255, .02);
  }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  .header { display: flex; align-items: center; gap: 8px; padding: 12px 12px 8px 14px; }
  .title { flex: 1; font-weight: 500; font-size: 13px; }
  .count { color: var(--muted); font-weight: 400; margin-left: 4px; }
  .close { all: unset; cursor: pointer; color: var(--muted); width: 22px; height: 22px; border-radius: 4px;
    display: grid; place-items: center; font-size: 15px; line-height: 1; }
  .close:hover { background: var(--hover); color: var(--fg); }
  .message { margin: 0; padding: 0 14px 12px; color: var(--muted); }
  .message.error { color: var(--error); }
  .rows { padding: 0 6px 6px; max-height: 220px; overflow: auto; }
  .row { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: 4px; min-width: 0; }
  label.row { cursor: pointer; }
  label.row:hover { background: var(--hover); }
  .check { appearance: none; flex: none; width: 14px; height: 14px; margin: 0; border-radius: 3px;
    border: 1px solid var(--btn-border); background: var(--btn); cursor: pointer; display: grid; place-items: center; }
  .check:checked { background: var(--accent); border-color: var(--accent); }
  .check:checked::after { content: ""; width: 4px; height: 8px; margin-top: -2px;
    border: solid #fff; border-width: 0 2px 2px 0; transform: rotate(45deg); }
  a.id { color: var(--muted); text-decoration: none; }
  a.id:hover { color: var(--fg); text-decoration: underline; }
  .status { flex: none; width: 10px; height: 10px; border-radius: 50%; border: 1.5px dashed var(--muted); box-sizing: border-box; }
  .id { flex: none; color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; min-width: 64px; }
  .name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .actions { display: flex; gap: 8px; justify-content: flex-end; padding: 10px 12px; border-top: 1px solid var(--border); }
  button.action { font: 500 12px/1 inherit; font-family: inherit; height: 28px; padding: 0 12px; border-radius: 5px; cursor: pointer; }
  .secondary { color: var(--fg); background: var(--btn); border: 1px solid var(--btn-border); }
  .secondary:hover { background: var(--hover); }
  .primary { color: #fff; background: var(--accent); border: 1px solid var(--accent); }
  .primary:disabled { opacity: .5; cursor: default; }
  .primary:hover:not(:disabled) { background: var(--accent-hover); border-color: var(--accent-hover); }
  button:focus-visible, a:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
`;

// Linear has its own light/dark setting, so match the page's background rather than the OS setting.
function isDarkPage() {
  // Skip transparent backgrounds (rgba(0, 0, 0, 0)); with none set, the page is white.
  const color = [document.body, document.documentElement]
    .map((node) => getComputedStyle(node).backgroundColor.match(/[\d.]+/g)?.map(Number))
    .find((channels) => channels && (channels[3] ?? 1) > 0);
  const [red, green, blue] = color ?? [255, 255, 255];
  return 0.299 * red + 0.587 * green + 0.114 * blue < 128;
}

function removePopover() {
  document.getElementById(HOST_ID)?.remove();
}

function element(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function showPopover(title, bodyNodes, buttons) {
  removePopover();
  const host = element('div', { id: HOST_ID });
  const root = host.attachShadow({ mode: 'open' });
  const close = element('button', { className: 'close', textContent: '×', title: 'Close' });
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', removePopover);
  root.append(
    element('style', { textContent: STYLE }),
    element('div', { className: isDarkPage() ? 'card dark' : 'card', role: 'dialog' }, [
      element('div', { className: 'header' }, [element('div', { className: 'title' }, title), close]),
      ...bodyNodes,
      element('div', { className: 'actions' }, buttons)
    ])
  );
  document.body.append(host);
}

function button(label, variant, onClick) {
  const node = element('button', { textContent: label, className: `action ${variant}` });
  node.addEventListener('click', onClick);
  return node;
}

function openClaudeSession(tickets, folder) {
  const ids = tickets.map((ticket) => ticket.identifier).join(' ');
  const params = new URLSearchParams({ q: `Use the tickets skill on these tickets: ${ids}`, folder });
  // Navigating the page to the claude:// URL makes Chrome hand it to the Claude app (with an "Open Claude?" prompt).
  window.location.href = `claude://code/new?${params}`;
}

const TICKET_PATH = /\/issue\/([A-Za-z][A-Za-z0-9]*-\d+)/;

let todoTickets = [];
let fetchError = null;
let dismissedView = null;
let renderedView = null;

function currentView() {
  return location.pathname.match(TICKET_PATH)?.[1].toUpperCase() ?? 'list';
}

function dismiss() {
  dismissedView = currentView();
  removePopover();
}

function ticketRow(ticket, checkbox) {
  return element(checkbox ? 'label' : 'div', { className: 'row', title: ticket.title }, [
    checkbox ?? element('span', { className: 'status' }),
    element('a', { className: 'id', href: ticket.url, textContent: ticket.identifier }),
    element('span', { className: 'name', textContent: ticket.title })
  ]);
}

async function startWork(tickets) {
  const { addressed = [], folder = DEFAULT_FOLDER } = await chrome.storage.local.get(['addressed', 'folder']);
  await chrome.storage.local.set({ addressed: [...new Set([...addressed, ...tickets.map((ticket) => ticket.identifier)])] });
  removePopover();
  openClaudeSession(tickets, folder);
}

function showTicketPopover(ticket) {
  showPopover([`Work on ${ticket.identifier}?`], [element('div', { className: 'rows' }, [ticketRow(ticket)])], [
    button('Not now', 'secondary', dismiss),
    button('Open in Claude', 'primary', () => startWork([ticket]))
  ]);
}

function showListPopover(tickets) {
  const openButton = button('Open in Claude', 'primary', () => startWork(tickets.filter((_, index) => checkboxes[index].checked)));
  const checkboxes = tickets.map(() => element('input', { type: 'checkbox', className: 'check' }));
  const updateOpenButton = () => {
    const selectedCount = checkboxes.filter((checkbox) => checkbox.checked).length;
    openButton.disabled = selectedCount === 0;
    openButton.textContent = selectedCount ? `Open ${selectedCount} in Claude` : 'Open in Claude';
  };
  checkboxes.forEach((checkbox) => checkbox.addEventListener('change', updateOpenButton));
  updateOpenButton();
  showPopover(
    ['Pick to-do tickets to work on', element('span', { className: 'count', textContent: tickets.length })],
    [element('div', { className: 'rows' }, tickets.map((ticket, index) => ticketRow(ticket, checkboxes[index])))],
    [button('Not now', 'secondary', dismiss), openButton]
  );
}

async function render() {
  const view = currentView();
  renderedView = view;
  removePopover();
  if (dismissedView === view) return;
  if (fetchError === 'no-key') {
    showPopover(['To-do nudge'], [element('p', { className: 'message', textContent: 'Add your Linear API key to start.' })], [
      button('Not now', 'secondary', dismiss),
      button('Open settings', 'primary', () => { chrome.runtime.sendMessage({ type: 'open-options' }); removePopover(); })
    ]);
  } else if (fetchError) {
    showPopover(['To-do nudge'], [element('p', { className: 'message error', textContent: fetchError })], [button('Close', 'secondary', dismiss)]);
  } else if (view === 'list') {
    const { addressed = [] } = await chrome.storage.local.get('addressed');
    const tickets = todoTickets.filter((ticket) => !addressed.includes(ticket.identifier));
    if (tickets.length && renderedView === view) showListPopover(tickets);
  } else {
    // On a ticket's own page the popover is only about that ticket, addressed or not.
    const ticket = todoTickets.find((todo) => todo.identifier === view);
    if (ticket) showTicketPopover(ticket);
  }
}

async function refresh() {
  const result = await chrome.runtime.sendMessage({ type: 'fetch-todo' });
  fetchError = result.error ?? null;
  todoTickets = result.tickets ?? [];
  dismissedView = null;
  render();
}

refresh();
setInterval(refresh, CHECK_EVERY_MS);
// Linear is a single-page app, so watch the URL for moves between the list and a ticket.
setInterval(() => { if (currentView() !== renderedView) render(); }, 500);
