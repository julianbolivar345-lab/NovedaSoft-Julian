export function descargarCSV({ filename, headers, rows }) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(';'), ...rows.map((r) => r.map(esc).join(';'))];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportarPDFVentana({ title, htmlContent, onPrint = true }) {
  const win = window.open('', '_blank', 'width=1050,height=850');
  if (!win) return false;
  win.document.write(`
    <!DOCTYPE html><html><head><title>${title}</title>
    <style>body{font-family:'Segoe UI',Arial,sans-serif;padding:32px;color:#0F172A;}</style>
    </head><body>${htmlContent}</body></html>
  `);
  win.document.close();
  win.focus();
  if (onPrint) setTimeout(() => win.print(), 300);
  return win;
}
