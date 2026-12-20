// Excel downloads: the import template and a contacts export.
import { TEMPLATE_HEADERS, TEMPLATE_EXAMPLE } from './importFile.js';
import { contactsToRows } from './csv.js';

async function writer() {
  return (await import('write-excel-file/browser')).default;
}

const header = (cells) => cells.map((value) => ({ value, fontWeight: 'bold' }));

export async function templateXlsx() {
  const write = await writer();
  return write([header(TEMPLATE_HEADERS), TEMPLATE_EXAMPLE], {
    columns: TEMPLATE_HEADERS.map(() => ({ width: 18 })),
    stickyRowsCount: 1,
  }).toBlob();
}

export async function contactsXlsx(contacts) {
  const write = await writer();
  const [head, ...rows] = contactsToRows(contacts);
  return write([header(head), ...rows], {
    columns: head.map(() => ({ width: 22 })),
    stickyRowsCount: 1,
  }).toBlob();
}
