// Read-only, bounded Accessibility dump for Xcode's first window.
function run(argv) {
    const depthLimit = Number(argv[0] || 6);
    const nodeLimit = Number(argv[1] || 200);
    if (!Number.isInteger(depthLimit) || depthLimit < 0 || depthLimit > 30 ||
        !Number.isInteger(nodeLimit) || nodeLimit < 1 || nodeLimit > 5000) {
        throw new Error('Usage: ax_dump.js [depth 0..30] [nodes 1..5000]');
    }
    const process = Application('System Events').applicationProcesses.byName('Xcode');
    if (!process.exists()) return 'Xcode is not running.';
    const windows = process.windows();
    if (!windows.length) return 'Xcode has no accessible windows.';
    let visited = 0;
    let limited = false;
    const lines = [];
    function field(node, name) {
        try {
            const value = node[name]();
            if (value === undefined || value === null || value === '') return '';
            return name + '=' + JSON.stringify(String(value).slice(0, 240));
        } catch (_) { return ''; }
    }
    function walk(node, depth) {
        if (visited >= nodeLimit) { limited = true; return; }
        visited++;
        lines.push('  '.repeat(depth) + ['role', 'title', 'description', 'value']
            .map(name => field(node, name)).filter(Boolean).join(' '));
        if (depth >= depthLimit) return;
        let children;
        try { children = node.uiElements(); } catch (_) { return; }
        for (let i = 0; i < children.length; i++) {
            walk(children[i], depth + 1);
            if (visited >= nodeLimit) { limited = i < children.length - 1 || limited; break; }
        }
    }
    walk(windows[0], 0);
    lines.push('[nodes=' + visited + ', maxDepth=' + depthLimit +
        (limited ? ', node limit reached' : '') + ']');
    return lines.join('\n');
}
