import * as XLSX from 'xlsx';
import { ClassStats, GroupedStats } from './types';

export const generateExcel = (data: GroupedStats, month: string, year: string) => {
  const wb = XLSX.utils.book_new();
  
  // Define header structure
  const wsData: (string | number | null)[][] = [];

  // Title Rows
  wsData.push(["SMK BANDAR BARU SULTAN SULEIMAN"]); // A1
  wsData.push(["ENROLMEN MURID"]); // A2
  wsData.push([`BULAN ${month.toUpperCase()} ${year}`]); // A3
  wsData.push([]); // Empty row

  // Table Header Construction
  // Row 5: Main Headers
  const headerRow1 = [
    "BIL.", "TINGKATAN", 
    "MELAYU", null, null, 
    "CINA", null, null, 
    "INDIA", null, null, 
    "LAIN-LAIN", null, null, 
    "JUMLAH", null, null, 
    "JUMLAH BESAR", null, null,
    "JUMLAH", "JUMLAH"
  ];
  // Row 6: Sub Headers
  const headerRow2 = [
    null, null,
    "L", "P", "JUM",
    "L", "P", "JUM",
    "L", "P", "JUM",
    "L", "P", "JUM",
    "L", "P", "JUM",
    "L", "P", "JUM", // Usually Grand Total L, P, Total
    "ISLAM", "X", "W", "BKN W"
  ];

  // Helper object to track totals
  interface StatAccumulator {
    melayu_l: number; melayu_p: number;
    cina_l: number; cina_p: number;
    india_l: number; india_p: number;
    lain_l: number; lain_p: number;
    total_l: number; total_p: number;
    grand_l: number; grand_p: number;
    islam: number; nonIslam: number;
    citizen: number; nonCitizen: number;
  }

  const createAccumulator = (): StatAccumulator => ({
    melayu_l: 0, melayu_p: 0,
    cina_l: 0, cina_p: 0,
    india_l: 0, india_p: 0,
    lain_l: 0, lain_p: 0,
    total_l: 0, total_p: 0,
    grand_l: 0, grand_p: 0,
    islam: 0, nonIslam: 0,
    citizen: 0, nonCitizen: 0
  });

  const accumulate = (acc: StatAccumulator, s: ClassStats) => {
    acc.melayu_l += s.melayu_l; acc.melayu_p += s.melayu_p;
    acc.cina_l += s.cina_l; acc.cina_p += s.cina_p;
    acc.india_l += s.india_l; acc.india_p += s.india_p;
    acc.lain_l += s.lain_l; acc.lain_p += s.lain_p;
    
    // Derived for this row
    const row_all_l = s.melayu_l + s.cina_l + s.india_l + s.lain_l;
    const row_all_p = s.melayu_p + s.cina_p + s.india_p + s.lain_p;
    
    acc.total_l += row_all_l; acc.total_p += row_all_p;
    acc.grand_l += row_all_l; acc.grand_p += row_all_p;
    
    acc.islam += s.islam; acc.nonIslam += s.nonIslam;
    acc.citizen += s.citizen; acc.nonCitizen += s.nonCitizen;
  };

  const writeRow = (label: string | number, name: string, stats: StatAccumulator | ClassStats, isTotal: boolean = false) => {
    // If stats is ClassStats, calculate derived sums on the fly.
    // If stats is StatAccumulator, values are already sums.
    
    let m_l, m_p, c_l, c_p, i_l, i_p, l_l, l_p, islam, nonIslam, citizen, nonCitizen;
    
    // Safe casting/access
    const s = stats as any; 
    
    m_l = s.melayu_l; m_p = s.melayu_p;
    c_l = s.cina_l; c_p = s.cina_p;
    i_l = s.india_l; i_p = s.india_p;
    l_l = s.lain_l; l_p = s.lain_p;
    islam = s.islam; nonIslam = s.nonIslam;
    citizen = s.citizen; nonCitizen = s.nonCitizen;

    const m_j = m_l + m_p;
    const c_j = c_l + c_p;
    const i_j = i_l + i_p;
    const l_j = l_l + l_p;
    
    const all_l = m_l + c_l + i_l + l_l;
    const all_p = m_p + c_p + i_p + l_p;
    const all_j = all_l + all_p;

    wsData.push([
      label, name,
      m_l, m_p, m_j,
      c_l, c_p, c_j,
      i_l, i_p, i_j,
      l_l, l_p, l_j,
      all_l, all_p, all_j, // JUMLAH
      all_l, all_p, all_j, // JUMLAH BESAR (Often redundant in these forms, but requested)
      islam, nonIslam,
      citizen, nonCitizen
    ]);
  };

  // Helper to add a section (Main or PPKI)
  // For Main stream, we group by Form. For PPKI, we just list them.
  const addMainSection = (stats: ClassStats[]) => {
    wsData.push(headerRow1);
    wsData.push(headerRow2);

    let counter = 1;
    const grandTotal = createAccumulator();
    let currentForm = "";
    let formTotal = createAccumulator();
    
    // Sort logic in utils ensures they are ordered by Form then Class.
    // We iterate to find boundaries.
    
    stats.forEach((s, index) => {
      // Check for form change
      if (s.formName !== currentForm) {
        // If not the very first item, print the previous form's total
        if (currentForm !== "") {
           writeRow("", `JUMLAH ${currentForm}`, formTotal, true);
           // Empty row separator optional? Usually tight in these forms.
        }
        // Reset for new form
        currentForm = s.formName;
        formTotal = createAccumulator();
      }

      const name = `${getShortFormName(s.formName)} ${s.className}`;
      writeRow(counter++, name, s);

      accumulate(formTotal, s);
      accumulate(grandTotal, s);

      // If last item, print the final form total
      if (index === stats.length - 1) {
        writeRow("", `JUMLAH ${currentForm}`, formTotal, true);
      }
    });

    // Grand Total Row
    writeRow("JUMLAH", "KESELURUHAN", grandTotal, true);
  };

  const addPpkiSection = (stats: ClassStats[]) => {
    wsData.push(headerRow1);
    wsData.push(headerRow2);
    
    let counter = 1;
    const grandTotal = createAccumulator();

    stats.forEach(s => {
      writeRow(counter++, s.className, s);
      accumulate(grandTotal, s);
    });

    // Grand Total Row
    writeRow("JUMLAH", "KESELURUHAN", grandTotal, true);
  };

  // Build Data
  addMainSection(data.mainStream);
  
  wsData.push([]); // Spacer
  wsData.push(["PROGRAM PENDIDIKAN KHAS INTEGRASI (PPKI)"]);
  
  addPpkiSection(data.ppki);

  // Create Sheet
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Merges
  const merges = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 23 } }, // Title 1
    { s: { r: 1, c: 0 }, e: { r: 1, c: 23 } }, // Title 2
    { s: { r: 2, c: 0 }, e: { r: 2, c: 23 } }, // Title 3
  ];
  
  // Calculate dynamic merge positions
  // Header 1 starts at index 4 (Row 5)
  // Main Stream Data length + Form Total Rows + Grand Total Row
  
  // To avoid complex row counting, we can just find where headers are inserted in `wsData` if we were scanning, 
  // but since we build `wsData` linearly, we can just push merges relative to where we are. 
  // However, `wsData` is just an array. We need to know row indices.
  
  // Let's recalculate row indices for merges.
  let currentRow = 4; // Start of first header block
  
  const pushHeaderMerges = (r: number) => {
    merges.push({ s: { r: r, c: 0 }, e: { r: r + 1, c: 0 } }); // BIL
    merges.push({ s: { r: r, c: 1 }, e: { r: r + 1, c: 1 } }); // TINGKATAN
    merges.push({ s: { r: r, c: 2 }, e: { r: r, c: 4 } }); // MELAYU
    merges.push({ s: { r: r, c: 5 }, e: { r: r, c: 7 } }); // CINA
    merges.push({ s: { r: r, c: 8 }, e: { r: r, c: 10 } }); // INDIA
    merges.push({ s: { r: r, c: 11 }, e: { r: r, c: 13 } }); // LAIN
    merges.push({ s: { r: r, c: 14 }, e: { r: r, c: 16 } }); // JUMLAH
    merges.push({ s: { r: r, c: 17 }, e: { r: r, c: 19 } }); // JUMLAH BESAR
    merges.push({ s: { r: r, c: 20 }, e: { r: r, c: 21 } }); // JUMLAH AGAMA
    merges.push({ s: { r: r, c: 22 }, e: { r: r, c: 23 } }); // JUMLAH WARGANEGARA
  };

  pushHeaderMerges(currentRow);

  // Calculate distinct forms to know how many subtotal rows
  const distinctForms = new Set(data.mainStream.map(s => s.formName)).size;
  // Rows added: 2 (header) + data.length + distinctForms (subtotals) + 1 (grand total)
  
  currentRow += 2 + data.mainStream.length + distinctForms + 1;
  
  currentRow += 2; // Spacer + PPKI Title
  
  // PPKI Header
  pushHeaderMerges(currentRow);

  ws['!merges'] = merges;

  // Basic Column Widths
  ws['!cols'] = [
    { wch: 5 }, { wch: 25 }, // BIL, Class
    { wch: 4 }, { wch: 4 }, { wch: 5 }, // M
    { wch: 4 }, { wch: 4 }, { wch: 5 }, // C
    { wch: 4 }, { wch: 4 }, { wch: 5 }, // I
    { wch: 4 }, { wch: 4 }, { wch: 5 }, // L
    { wch: 5 }, { wch: 5 }, { wch: 6 }, // JUM
    { wch: 5 }, { wch: 5 }, { wch: 6 }, // JUM BESAR
    { wch: 6 }, { wch: 6 }, // ISLAM/X
    { wch: 6 }, { wch: 6 }  // W/BKN
  ];

  XLSX.utils.book_append_sheet(wb, ws, "Enrolmen");
  XLSX.writeFile(wb, `Enrolmen_Murid_${month}_${year}.xlsx`);
};

function getShortFormName(full: string): string {
  if (full.includes('SATU')) return '1';
  if (full.includes('DUA')) return '2';
  if (full.includes('TIGA')) return '3';
  if (full.includes('EMPAT')) return '4';
  if (full.includes('LIMA')) return '5';
  if (full.includes('ENAM')) return '6';
  if (full.includes('PERALIHAN')) return 'P';
  return full;
}