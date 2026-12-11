// Unwraps CSS @layer blocks in declared cascade order without specificity inflation
// so Android WebView 95 (no @layer) keeps unlayered CSS Modules winning over preflight.
// ponytail: assumes top-level layer ordering matches @layer declaration; upgrade when min WebView >= 99.
module.exports = () => ({
  postcssPlugin: 'posmivo-unwrap-layers',
  OnceExit(root) {
    const order = [];
    const buckets = new Map();
    const unlayered = [];
    const register = (name) => {
      if (name && !order.includes(name)) order.push(name);
    };
    const unwrapNested = (node) => {
      if (!node.nodes) return;
      for (const child of [...node.nodes]) {
        if (child.type === 'atrule' && child.name === 'layer') {
          if (child.nodes) {
            unwrapNested(child);
            child.replaceWith(child.nodes);
          } else {
            child.remove();
          }
        } else {
          unwrapNested(child);
        }
      }
    };
    for (const node of [...root.nodes]) {
      if (node.type === 'atrule' && node.name === 'layer') {
        if (!node.nodes) {
          node.params.split(',').forEach((n) => register(n.trim()));
          node.remove();
          continue;
        }
        const name = node.params.trim() || '__anonymous__';
        register(name);
        unwrapNested(node);
        const list = buckets.get(name) ?? [];
        list.push(...node.nodes);
        buckets.set(name, list);
        node.remove();
      } else {
        unwrapNested(node);
        unlayered.push(node);
        node.remove();
      }
    }
    for (const name of order) {
      for (const child of buckets.get(name) ?? []) root.append(child);
    }
    for (const child of unlayered) root.append(child);
  },
});
module.exports.postcss = true;
