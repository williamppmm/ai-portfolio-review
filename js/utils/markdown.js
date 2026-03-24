export function md2html(md) {
  return md
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^#{3}\s+(.+)$/gm, '<h3>$1</h3>')
    .replace(/^#{2}\s+(.+)$/gm, '<h2>$1</h2>')
    .replace(/^#{1}\s+(.+)$/gm,  '<h2>$1</h2>')
    .replace(/^---+$/gm, '<hr>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^\|(.+)\|$/gm, row => {
      const cells = row.split('|').slice(1, -1).map(c => c.trim());
      return '<tr>' + cells.map(c =>
        `<td style="padding:4px 8px;border-bottom:1px solid var(--border);font-family:'DM Mono',monospace;font-size:12px;color:var(--text)">${c}</td>`
      ).join('') + '</tr>';
    })
    .replace(/<tr><td[^>]+>[-:\s|]+<\/td><\/tr>\n?/g, '')
    .replace(/(<tr>[\s\S]+?<\/tr>\n?)+/g, m =>
      `<table style="width:100%;border-collapse:collapse;margin:8px 0">${m}</table>`)
    .replace(/^[-*]\s+(.+)$/gm, '<li>$1</li>')
    .replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*?<\/li>\n?)+/g, m => `<ul>${m}</ul>`)
    .replace(/^>\s+(.+)$/gm, '<blockquote>$1</blockquote>')
    .split(/\n{2,}/)
    .map(block => {
      if (/^<[htubl]/.test(block.trim())) return block;
      return `<p>${block.replace(/\n/g, '<br>')}</p>`;
    })
    .join('\n')
    .replace(/<p><\/p>/g, '');
}
