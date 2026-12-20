// Read an uploaded spreadsheet into { sheets: [{ name, rows }] }.
// .xlsx via read-excel-file, .csv/.tsv/.txt via Papa Parse. Both load on demand.
import Papa from 'papaparse';

export function parseCsv(text) {
  const { data } = Papa.parse(text.replace(/^\uFEFF/, ''), { skipEmptyLines: false });
  while (data.length && data[data.length - 1].every((c) => !String(c).trim())) data.pop();
  return data;
}

export async function readSpreadsheet(file) {
  const name = file.name || '';
  const ext = name.toLowerCase().split('.').pop();
  if (['csv', 'tsv', 'txt'].includes(ext) || file.type === 'text/csv') {
    return { sheets: [{ name: name.replace(/\.[^.]+$/, '') || 'Sheet 1', rows: parseCsv(await file.text()) }] };
  }
  if (ext === 'xlsx' || ext === 'xlsm' || file.type.includes('spreadsheetml')) {
    const { default: readExcel } = await import('read-excel-file/browser');
    const sheets = await readExcel(file);
    return { sheets: sheets.map((s) => ({ name: s.sheet, rows: s.data.map((r) => r.map((v) => (v === null ? '' : v))) })) };
  }
  if (ext === 'xls') {
    throw new Error('This is an old-style .xls file. In Excel choose File → Save As → Excel Workbook (.xlsx) or CSV, then import that.');
  }
  if (ext === 'numbers') {
    throw new Error('In Numbers choose File → Export To → Excel or CSV, then import that file.');
  }
  throw new Error('Choose an Excel (.xlsx) or CSV file.');
}

// A ready-made template people can open in Excel or Google Sheets.
export const TEMPLATE_HEADERS = [
  'First Name', 'Last Name', 'Company', 'Title', 'Type', 'Tags', 'Mobile', 'Email', 'Website',
  'Instagram', 'SoundCloud', 'Street', 'City', 'State', 'Zip', 'Country', 'Notes', 'Deadline', 'Next Step',
];
export const TEMPLATE_EXAMPLE = [
  'Jordan', 'Reyes', 'Nightshift Events', 'Talent Buyer', 'Promoter', 'hip-hop, bass', '512-555-0142',
  'jordan@nightshiftevents.com', 'nightshiftevents.com', '@nightshift.atx', '', '1100 E 6th St', 'Austin', 'TX',
  '78702', 'US', 'Met at SXSW', '2027-01-05', 'Send EP for March show',
];
