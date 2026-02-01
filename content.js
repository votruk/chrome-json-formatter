// content.js

// Configuration
const INDENT_LEVELS = ['1x', '2x', '4x'];
let currentIndentIndex = 0;

function init() {
  // 1. Detect JSON
  const rawContent = document.body.innerText.trim();
  
  // Basic heuristic
  if (!((rawContent.startsWith('{') && rawContent.endsWith('}')) || 
        (rawContent.startsWith('[') && rawContent.endsWith(']')))) {
    return;
  }

  let jsonData;
  try {
    jsonData = JSON.parse(rawContent);
  } catch (e) {
    return;
  }

  // 2. Prepare the UI
  document.body.classList.add('json-formatter-active');
  document.body.classList.add('view-mode-raw'); // Default to raw as requested
  document.body.classList.add('indent-1x');

  // Clear existing body
  document.body.innerHTML = '';

  // Toolbar
  const toolbar = document.createElement('div');
  toolbar.id = 'json-formatter-toolbar';
  
  const rawBtn = document.createElement('button');
  rawBtn.textContent = 'Default View';
  rawBtn.classList.add('active'); // Default active
  rawBtn.onclick = () => setViewMode('raw');

  const prettifyBtn = document.createElement('button');
  prettifyBtn.textContent = 'Prettify';
  prettifyBtn.onclick = () => setViewMode('pretty');

  const indentBtn = document.createElement('button');
  indentBtn.textContent = '1x';
  indentBtn.onclick = () => toggleIndent(indentBtn);

  const spacer = document.createElement('div');
  spacer.className = 'toolbar-spacer';

  const expandAllBtn = document.createElement('button');
  expandAllBtn.textContent = 'Expand All';
  expandAllBtn.onclick = () => toggleAll(false);

  const collapseAllBtn = document.createElement('button');
  collapseAllBtn.textContent = 'Collapse All';
  collapseAllBtn.onclick = () => toggleAll(true);

  toolbar.appendChild(rawBtn);
  toolbar.appendChild(prettifyBtn);
  toolbar.appendChild(indentBtn);
  toolbar.appendChild(spacer);
  toolbar.appendChild(expandAllBtn);
  toolbar.appendChild(collapseAllBtn);
  document.body.appendChild(toolbar);

  // Raw View Container
  const rawContainer = document.createElement('div');
  rawContainer.id = 'json-formatter-raw';
  rawContainer.textContent = rawContent; // Preserve original formatting
  document.body.appendChild(rawContainer);

  // Parsed View Container
  const parsedContainer = document.createElement('div');
  parsedContainer.id = 'json-formatter-parsed';
  document.body.appendChild(parsedContainer);

  // Render JSON
  parsedContainer.appendChild(renderJSON(jsonData, 0, false));

  // Smart Copy Listener
  document.addEventListener('copy', handleCopy);

  // Helper functions for UI
  function setViewMode(mode) {
    if (mode === 'pretty') {
      document.body.classList.remove('view-mode-raw');
      document.body.classList.add('view-mode-pretty');
      prettifyBtn.classList.add('active');
      rawBtn.classList.remove('active');
    } else {
      document.body.classList.remove('view-mode-pretty');
      document.body.classList.add('view-mode-raw');
      prettifyBtn.classList.remove('active');
      rawBtn.classList.add('active');
    }
  }

  function toggleIndent(btn) {
    document.body.classList.remove(`indent-${INDENT_LEVELS[currentIndentIndex]}`);
    currentIndentIndex = (currentIndentIndex + 1) % INDENT_LEVELS.length;
    const newLevel = INDENT_LEVELS[currentIndentIndex];
    document.body.classList.add(`indent-${newLevel}`);
    btn.textContent = newLevel;
  }

  function toggleAll(collapse) {
    const collapsibles = document.querySelectorAll('.json-collapsible');
    collapsibles.forEach(el => {
      if (collapse) el.classList.add('collapsed');
      else el.classList.remove('collapsed');
    });
  }
}

function renderJSON(data, depth, addComma) {
  if (data === null) return wrapWithComma(createSpan('null', 'json-null'), addComma);
  if (typeof data === 'boolean') return wrapWithComma(createSpan(data.toString(), 'json-boolean'), addComma);
  if (typeof data === 'number') return wrapWithComma(createSpan(data.toString(), 'json-number'), addComma);
  if (typeof data === 'string') return wrapWithComma(createSpan(`"${escapeString(data)}"`, 'json-string'), addComma);

  if (Array.isArray(data)) {
    if (data.length === 0) return wrapWithComma(createSpan('[]', 'json-bracket'), addComma);
    return createCollapsible('[', ']', data, depth, addComma, (item, idx, arr) => {
      return renderJSON(item, depth + 1, idx < arr.length - 1);
    });
  }

  if (typeof data === 'object') {
    const keys = Object.keys(data);
    if (keys.length === 0) return wrapWithComma(createSpan('{}', 'json-bracket'), addComma);
    return createCollapsible('{', '}', keys, depth, addComma, (key, idx, arr) => {
      const line = document.createElement('div');
      line.classList.add('json-line');
      line.appendChild(createSpan(`"${key}"`, 'json-key'));
      line.appendChild(createSpan(': ', 'json-bracket'));
      line.appendChild(renderJSON(data[key], depth + 1, idx < arr.length - 1));
      return line;
    });
  }
  
  return document.createTextNode(String(data));
}

function wrapWithComma(element, addComma) {
  if (!addComma) return element;
  const fragment = document.createDocumentFragment();
  fragment.appendChild(element);
  fragment.appendChild(createSpan(',', 'json-bracket'));
  return fragment;
}

function createSpan(text, className) {
  const span = document.createElement('span');
  span.textContent = text;
  span.className = className;
  return span;
}

function createCollapsible(openChar, closeChar, items, depth, addComma, renderItemFn) {
  const container = document.createElement('div');
  container.className = 'json-collapsible';

  // Toggle Button
  const toggler = document.createElement('span');
  toggler.className = 'json-toggler';
  toggler.onclick = (e) => {
    e.stopPropagation();
    container.classList.toggle('collapsed');
  };
  
  // Gutter logic: offset margin-left to pull back to the left edge
  // Formula: -1 * (depth * indentSize)
  // We use inline style for this dynamic calculation
  // Since content is indented by depth, we need to pull back by depth
  // The toggler is rendered inside the content flow initially
  // depth 0: margin 0
  // depth 1: margin -1x
  // Note: indent-size is in CSS var, so we can't easily calc in JS without reading computed styles
  // Workaround: Use calc() in style
  toggler.style.marginLeft = `calc(-1 * var(--indent-size) * ${depth})`;
  
  // Header: Toggler + Open Bracket
  const header = document.createElement('span');
  header.appendChild(toggler);
  header.appendChild(createSpan(openChar, 'json-bracket'));
  
  // Placeholder for collapsed state
  const placeholder = document.createElement('span');
  placeholder.className = 'json-placeholder';
  header.appendChild(placeholder);

  container.appendChild(header);

  // Content Block
  const block = document.createElement('div');
  block.className = 'json-block';

  items.forEach((item, index) => {
    const rendered = renderItemFn(item, index, items);
    
    // If rendered is a div.json-line, append directly
    // If rendered is a fragment (primitive), wrap in div.json-line? 
    // Wait, array items (primitives) need a line wrapper?
    // In arrays, items don't have keys. renderItemFn returns Fragment (primitive) or Collapsible (complex).
    // Collapsible is div. Fragment is spans.
    // If Fragment, we need a line wrapper to enforce block structure.
    
    let line;
    if (rendered.nodeType === Node.ELEMENT_NODE && rendered.classList.contains('json-line')) {
      line = rendered;
    } else {
      line = document.createElement('div');
      line.className = 'json-line';
      line.appendChild(rendered);
    }
    
    block.appendChild(line);
  });

  container.appendChild(block);

  // Close Bracket + Optional Comma
  const footer = document.createElement('span');
  footer.appendChild(createSpan(closeChar, 'json-bracket'));
  if (addComma) {
    footer.appendChild(createSpan(',', 'json-bracket'));
  }
  container.appendChild(footer);

  return container;
}

function escapeString(str) {
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

// Smart Copy Implementation
function handleCopy(e) {
  const selection = window.getSelection();
  if (selection.isCollapsed) return;
  if (!document.body.classList.contains('view-mode-pretty')) return;

  const text = selection.toString();
  if (!text) return;

  const lines = text.split('\n');
  if (lines.length <= 1) return;

  let minIndent = Infinity;
  const indentRegex = /^(\s*)/;
  const nonEmptyLines = lines.filter(line => line.trim().length > 0);
  
  if (nonEmptyLines.length === 0) return;

  nonEmptyLines.forEach(line => {
    const match = line.match(indentRegex);
    if (match) {
      minIndent = Math.min(minIndent, match[1].length);
    }
  });

  if (minIndent === Infinity || minIndent === 0) return;

  const processedText = lines.map(line => {
    if (line.trim().length === 0) return '';
    return line.substring(minIndent);
  }).join('\n');

  e.clipboardData.setData('text/plain', processedText);
  e.preventDefault();
}

init();
