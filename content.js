// content.js

// Configuration
const INDENT_LEVELS = ['1x', '2x', '4x'];
let currentIndentIndex = 1;

function init() {
  // 1. Detect JSON
  const rawContent = document.body.innerText.trim();
  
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
  document.body.classList.add('view-mode-pretty');
  document.body.classList.add(`indent-${INDENT_LEVELS[currentIndentIndex]}`);

  document.body.innerHTML = '';

  // Toolbar
  const toolbar = document.createElement('div');
  toolbar.id = 'json-formatter-toolbar';
  
  const viewToggleBtn = document.createElement('button');
  viewToggleBtn.textContent = 'Prettify';
  viewToggleBtn.classList.add('active');
  viewToggleBtn.onclick = () => toggleViewMode();

  const copyBtn = document.createElement('button');
  copyBtn.textContent = 'Copy';
  copyBtn.className = 'copy-btn';
  copyBtn.onclick = () => {
    const text = generatePrettifiedJSON();
    
    const showSuccess = () => {
      const originalText = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => copyBtn.textContent = originalText, 1500);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showSuccess).catch(err => {
        fallbackCopy(text);
        showSuccess();
      });
    } else {
      fallbackCopy(text);
      showSuccess();
    }
  };

  const controlsGroup = document.createElement('div');
  controlsGroup.className = 'controls-group';

  const indentBtn = document.createElement('button');
  indentBtn.textContent = INDENT_LEVELS[currentIndentIndex];
  indentBtn.onclick = () => toggleIndent(indentBtn);
  
  const expandAllBtn = document.createElement('button');
  expandAllBtn.textContent = 'Expand All';
  expandAllBtn.onclick = () => toggleAll(false);

  const collapseAllBtn = document.createElement('button');
  collapseAllBtn.textContent = 'Collapse All';
  collapseAllBtn.onclick = () => toggleAll(true);

  controlsGroup.appendChild(indentBtn);
  controlsGroup.appendChild(expandAllBtn);
  controlsGroup.appendChild(collapseAllBtn);

  toolbar.appendChild(viewToggleBtn);
  toolbar.appendChild(copyBtn);
  toolbar.appendChild(controlsGroup);
  document.body.appendChild(toolbar);

  // Raw View
  const rawContainer = document.createElement('div');
  rawContainer.id = 'json-formatter-raw';
  rawContainer.textContent = rawContent;
  document.body.appendChild(rawContainer);

  // Parsed View
  const parsedContainer = document.createElement('div');
  parsedContainer.id = 'json-formatter-parsed';
  document.body.appendChild(parsedContainer);

  // Render JSON
  parsedContainer.appendChild(renderJSON(jsonData, 0, false));

  // Listen for copy
  document.addEventListener('copy', handleCopy);

  function toggleViewMode() {
    const isPretty = document.body.classList.contains('view-mode-pretty');
    setViewMode(isPretty ? 'raw' : 'pretty');
  }

  function setViewMode(mode) {
    if (mode === 'pretty') {
      document.body.classList.remove('view-mode-raw');
      document.body.classList.add('view-mode-pretty');
      viewToggleBtn.textContent = 'Prettify';
      viewToggleBtn.classList.add('active');
      controlsGroup.style.display = 'flex';
      copyBtn.style.display = 'block';
    } else {
      document.body.classList.remove('view-mode-pretty');
      document.body.classList.add('view-mode-raw');
      viewToggleBtn.textContent = 'Raw';
      viewToggleBtn.classList.remove('active');
      controlsGroup.style.display = 'none';
      copyBtn.style.display = 'none';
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
      if (collapse) {
        // Don't collapse the root level (depth 0)
        const depth = parseInt(el.getAttribute('data-depth') || '0', 10);
        if (depth > 0) {
            el.classList.add('collapsed');
        }
      } else {
        el.classList.remove('collapsed');
      }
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
      line.setAttribute('data-depth', depth + 1);
      line.appendChild(createSpan(`"${key}"`, 'json-key'));
      line.appendChild(createSpan(': ', 'json-bracket'));
      const value = data[key];
      const isComplex = (typeof value === 'object' && value !== null && (Array.isArray(value) ? value.length > 0 : Object.keys(value).length > 0));
      const renderedValue = renderJSON(value, depth + 1, idx < arr.length - 1);
      if (isComplex) {
          renderedValue.classList.add('json-inline-value');
      }
      line.appendChild(renderedValue);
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
  container.setAttribute('data-depth', depth);

  const toggler = document.createElement('span');
  toggler.className = 'json-toggler';
  toggler.onclick = (e) => {
    e.stopPropagation();
    container.classList.toggle('collapsed');
  };
  
  const header = document.createElement('span');
  header.className = 'json-header';
  header.appendChild(toggler);
  header.appendChild(createSpan(openChar, 'json-bracket'));
  
  const placeholder = document.createElement('span');
  placeholder.className = 'json-placeholder';
  placeholder.textContent = '...';
  placeholder.onclick = (e) => {
    e.stopPropagation();
    container.classList.toggle('collapsed');
  };
  header.appendChild(placeholder);
  
  const count = items.length;
  const label = openChar === '[' ? 'items' : 'keys';
  const summary = document.createElement('span');
  summary.className = 'json-summary';
  summary.textContent = ` // ${count} ${label}`;
  header.appendChild(summary);

  container.appendChild(header);
  
  const block = document.createElement('div');
  block.className = 'json-block';
  items.forEach((item, index) => {
    const rendered = renderItemFn(item, index, items);
    let line;
    if (rendered.nodeType === Node.ELEMENT_NODE && rendered.classList.contains('json-line')) {
      line = rendered;
    } else {
      line = document.createElement('div');
      line.className = 'json-line';
      line.setAttribute('data-depth', depth + 1);
      line.appendChild(rendered);
    }
    block.appendChild(line);
  });
  container.appendChild(block);
  
  const footer = document.createElement('span');
  footer.className = 'json-footer';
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

// Copy Handler
function handleCopy(e) {
  if (!document.body.classList.contains('view-mode-pretty')) return;

  const selection = window.getSelection();
  if (selection.isCollapsed) return;

  const range = selection.getRangeAt(0);
  const container = document.getElementById('json-formatter-parsed');
  
  if (!container.contains(range.commonAncestorContainer)) return;

  const textNodes = [];
  const textWalker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_TEXT,
      {
          acceptNode: (node) => {
              if (selection.containsNode(node, true)) {
                  // Check if node is visible
                  const parent = node.parentElement;
                  if (parent && parent.offsetParent !== null) {
                      return NodeFilter.FILTER_ACCEPT;
                  }
              }
              return NodeFilter.FILTER_REJECT;
          }
      }
  );
  
  while(textWalker.nextNode()) {
      textNodes.push(textWalker.currentNode);
  }
  
  if (textNodes.length === 0) return;

  const linesMap = new Map();
  
  textNodes.forEach(node => {
      let parent = node.parentElement;
      let lineEl = null;
      
      while(parent && parent !== container) {
          if (parent.classList.contains('json-line') || 
              parent.classList.contains('json-header') || 
              parent.classList.contains('json-footer')) {
              lineEl = parent;
              break;
          }
          parent = parent.parentElement;
      }
      
      if (lineEl) {
          let grouper = lineEl;
          
          // Fix: Only group HEADER with the line. 
          // Footer should remain separate to enforce new line.
          if (lineEl.classList.contains('json-header')) {
              const p = lineEl.closest('.json-line');
              if (p) grouper = p;
          }

          // If footer is collapsed, group it with the line (or header) to keep it inline
          if (lineEl.classList.contains('json-footer')) {
              const collapsible = lineEl.closest('.json-collapsible');
              if (collapsible && collapsible.classList.contains('collapsed')) {
                  const p = lineEl.closest('.json-line');
                  if (p) {
                      grouper = p;
                  } else {
                      // Root element case: group with header
                      const header = collapsible.querySelector('.json-header');
                      if (header) grouper = header;
                  }
              }
          }
          // Note: We deliberately DO NOT merge json-footer into parent line
          // so it creates a new entry in linesMap and thus a new line in output.
          
          if (!linesMap.has(grouper)) {
              linesMap.set(grouper, []);
          }
          linesMap.get(grouper).push(node.textContent);
      }
  });
  
  let resultLines = [];
  
  for (const [lineEl, texts] of linesMap) {
      let depth = 0;
      if (lineEl.hasAttribute('data-depth')) {
          depth = parseInt(lineEl.getAttribute('data-depth'), 10);
      } else {
          // If it's a footer without data-depth (it doesn't have it on span), check parent container
          // Footer span is inside .json-collapsible
          const collapsible = lineEl.closest('.json-collapsible');
          if (collapsible && collapsible.hasAttribute('data-depth')) {
             depth = parseInt(collapsible.getAttribute('data-depth'), 10);
          } else {
             const withDepth = lineEl.closest('[data-depth]');
             if (withDepth) depth = parseInt(withDepth.getAttribute('data-depth'), 10);
          }
      }
      
      let lineText = texts.join('');
      const indentSize = parseInt(INDENT_LEVELS[currentIndentIndex], 10);
      const prefix = ' '.repeat(indentSize * depth);
      resultLines.push(prefix + lineText);
  }
  
  if (resultLines.length > 0) {
      let minIndent = Infinity;
      const indentRegex = /^(\s*)/;
      
      resultLines.forEach(l => {
         const match = l.match(indentRegex);
         if (match) minIndent = Math.min(minIndent, match[1].length);
      });
      
      if (minIndent !== Infinity && minIndent > 0) {
          resultLines = resultLines.map(l => l.substring(minIndent));
      }
      
      const finalText = resultLines.join('\n');
      e.clipboardData.setData('text/plain', finalText);
      e.preventDefault();
  }
}

function generatePrettifiedJSON() {
  const container = document.getElementById('json-formatter-parsed');
  if (!container) return '';

  const textNodes = [];
  const textWalker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_TEXT,
      {
          acceptNode: (node) => {
              // Check if node is visible
              const parent = node.parentElement;
              if (parent && parent.offsetParent !== null) {
                  return NodeFilter.FILTER_ACCEPT;
              }
              return NodeFilter.FILTER_REJECT;
          }
      }
  );
  
  while(textWalker.nextNode()) {
      textNodes.push(textWalker.currentNode);
  }
  
  if (textNodes.length === 0) return '';

  const linesMap = new Map();
  
  textNodes.forEach(node => {
      let parent = node.parentElement;
      let lineEl = null;
      
      while(parent && parent !== container) {
          if (parent.classList.contains('json-line') || 
              parent.classList.contains('json-header') || 
              parent.classList.contains('json-footer')) {
              lineEl = parent;
              break;
          }
          parent = parent.parentElement;
      }
      
      if (lineEl) {
          let grouper = lineEl;
          
          if (lineEl.classList.contains('json-header')) {
              const p = lineEl.closest('.json-line');
              if (p) grouper = p;
          }

          if (lineEl.classList.contains('json-footer')) {
              const collapsible = lineEl.closest('.json-collapsible');
              if (collapsible && collapsible.classList.contains('collapsed')) {
                  const p = lineEl.closest('.json-line');
                  if (p) {
                      grouper = p;
                  } else {
                      const header = collapsible.querySelector('.json-header');
                      if (header) grouper = header;
                  }
              }
          }
          
          if (!linesMap.has(grouper)) {
              linesMap.set(grouper, []);
          }
          linesMap.get(grouper).push(node.textContent);
      }
  });
  
  let resultLines = [];
  
  for (const [lineEl, texts] of linesMap) {
      let depth = 0;
      if (lineEl.hasAttribute('data-depth')) {
          depth = parseInt(lineEl.getAttribute('data-depth'), 10);
      } else {
          const collapsible = lineEl.closest('.json-collapsible');
          if (collapsible && collapsible.hasAttribute('data-depth')) {
             depth = parseInt(collapsible.getAttribute('data-depth'), 10);
          } else {
             const withDepth = lineEl.closest('[data-depth]');
             if (withDepth) depth = parseInt(withDepth.getAttribute('data-depth'), 10);
          }
      }
      
      let lineText = texts.join('');
      const indentSize = parseInt(INDENT_LEVELS[currentIndentIndex], 10);
      const prefix = ' '.repeat(indentSize * depth);
      resultLines.push(prefix + lineText);
  }
  
  // For global copy, we don't necessarily need to dedent because minIndent should be 0 (root level), 
  // but it's safe to keep it in case there's some offset.
  if (resultLines.length > 0) {
      let minIndent = Infinity;
      const indentRegex = /^(\s*)/;
      
      resultLines.forEach(l => {
         const match = l.match(indentRegex);
         if (match) minIndent = Math.min(minIndent, match[1].length);
      });
      
      if (minIndent !== Infinity && minIndent > 0) {
          resultLines = resultLines.map(l => l.substring(minIndent));
      }
      
      return resultLines.join('\n');
  }
  return '';
}

init();
