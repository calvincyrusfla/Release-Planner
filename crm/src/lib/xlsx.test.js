// Real .xlsx files: written by write-excel-file, read back by read-excel-file,
// the same library the browser uses.
import { describe, it, expect } from 'vitest';
import writeExcelFile from 'write-excel-file/node';
import readExcel from 'read-excel-file/node';
import { findHeaderRow, guessMapping, planImport } from './importer.js';

describe('xlsx import', () => {
  it('reads a multi-sheet workbook with a title row, date cells and numbers', async () => {
    const buffer = await writeExcelFile([
      {
        sheet: 'Promoters',
        data: [
          ['West coast promoters'],
          [],
          ['Name', 'Company', 'Phone', 'E-mail', 'Location', 'Genres', 'Follow up date', 'Follow up note'],
          ['Rico Diaz', 'Neon Desert', 7025550101, 'rico@neondesert.com', 'Las Vegas, NV', 'Hip-Hop; Bass', { value: new Date(Date.UTC(2027, 0, 5)), format: 'mm/dd/yyyy' }, 'Send contract'],
          ['Ann Lee', null, '775-555-0100', 'ann@x.co', 'Reno NV', 'hip hop', null, null],
        ],
      },
      { sheet: 'Venues', data: [['Venue', 'City'], ['The Warehouse', 'Austin']] },
    ]).toBuffer();

    const sheets = await readExcel(buffer);
    expect(sheets.map((s) => s.sheet)).toEqual(['Promoters', 'Venues']);
    const rows = sheets[0].data.map((r) => r.map((v) => (v === null ? '' : v)));
    const h = findHeaderRow(rows);
    expect(h).toBe(2);
    const headers = rows[h];
    const mapping = guessMapping(headers);
    expect(mapping).toEqual(['name', 'company', 'phone', 'email', 'address', 'tags', 'deadline', 'deadlineNote']);
    const plan = planImport(rows.slice(h + 1), mapping, headers, [], { defaultTypes: ['promoter'] });
    expect(plan).toHaveLength(2);
    const rico = plan[0].contact;
    expect(rico.phones[0].value).toBe('7025550101');
    expect(rico.tags).toEqual(['Hip-Hop', 'Bass']);
    expect(rico.types).toEqual(['promoter']);
    expect(rico.addresses[0]).toMatchObject({ city: 'Las Vegas', region: 'NV' });
    expect(rico.notes[0]).toMatchObject({ deadline: '2027-01-05', text: 'Send contract' });
    expect(plan[1].contact.addresses[0]).toMatchObject({ city: 'Reno', region: 'NV' });
  });
});
