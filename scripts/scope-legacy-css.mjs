import fs from 'node:fs';
import postcss from 'postcss';

const input = fs.readFileSync('client/src/styles/legacy-flow.css', 'utf8');
const root = postcss.parse(input);

const prefix = '.legacy-flow-page';
const isInsideKeyframes = (node) => {
  let parent = node.parent;
  while (parent) {
    if (parent.type === 'atrule' && /keyframes$/i.test(parent.name)) return true;
    parent = parent.parent;
  }
  return false;
};

root.walkRules((rule) => {
  if (isInsideKeyframes(rule)) return;
  rule.selectors = rule.selectors.map((selector) => {
    const trimmed = selector.trim();
    if (/^(html|body|#app)(\b|::|:)/.test(trimmed)) {
      return trimmed.replace(/^(html|body|#app)/, prefix);
    }
    if (trimmed === ':root') return prefix;
    if (trimmed.startsWith(prefix)) return trimmed;
    if (trimmed.startsWith('.flow-page')) return `${prefix}${trimmed}`;
    return `${prefix} ${trimmed}`;
  });
});

fs.writeFileSync('client/src/styles/legacy-flow-scoped.css', root.toString());
console.log('scoped legacy css written');

