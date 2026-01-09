import { StudentRecord, ClassStats, GroupedStats } from './types';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

// Helper to normalize ethnicity
const getRaceCategory = (race: string): 'MELAYU' | 'CINA' | 'INDIA' | 'LAIN' => {
  const r = (race || '').toUpperCase().trim();
  if (r.includes('MELAYU')) return 'MELAYU';
  if (r.includes('CINA') || r.includes('CHINESE')) return 'CINA';
  if (r.includes('INDIA') || r.includes('INDIAN')) return 'INDIA';
  return 'LAIN';
};

// Helper to sort forms logically
const formOrder: { [key: string]: number } = {
  'PERALIHAN': 0,
  'TINGKATAN SATU': 1,
  'TINGKATAN DUA': 2,
  'TINGKATAN TIGA': 3,
  'TINGKATAN EMPAT': 4,
  'TINGKATAN LIMA': 5,
  'TINGKATAN ENAM': 6
};

const getFormOrder = (formName: string) => {
  const normalized = formName.toUpperCase().trim();
  if (formOrder[normalized] !== undefined) return formOrder[normalized];
  
  if (normalized.includes('SATU') || normalized.includes('1')) return 1;
  if (normalized.includes('DUA') || normalized.includes('2')) return 2;
  if (normalized.includes('TIGA') || normalized.includes('3')) return 3;
  if (normalized.includes('EMPAT') || normalized.includes('4')) return 4;
  if (normalized.includes('LIMA') || normalized.includes('5')) return 5;
  if (normalized.includes('ENAM') || normalized.includes('6')) return 6;
  if (normalized.includes('PERALIHAN')) return 0;
  
  return 99;
};

// Flexible Column Mapping for APDM / idMe
const COLUMN_ALIASES = {
  FORM: ['KETERANGAN TINGKATAN TAHUN', 'TINGKATAN / TAHUN', 'TAHUN / TINGKATAN', 'TINGKATAN', 'TAHUN', 'LEVEL'],
  CLASS: ['NAMA KELAS', 'KELAS', 'CLASS NAME', 'CLASS'],
  GENDER: ['JANTINA', 'GENDER', 'SEX'],
  RACE: ['KAUM', 'BANGSA', 'RACE'],
  RELIGION: ['AGAMA', 'RELIGION'],
  CITIZENSHIP: ['WARGANEGARA', 'KEWARGANEGARAAN', 'CITIZENSHIP'],
  STREAM: ['KETERANGAN ALIRAN', 'ALIRAN', 'STREAM']
};

const getValue = (row: any, aliases: string[]): string => {
  for (const alias of aliases) {
    if (row[alias] !== undefined && row[alias] !== null) return String(row[alias]);
  }
  return '';
};

export const parseFile = async (file: File): Promise<StudentRecord[]> => {
  const extension = file.name.split('.').pop()?.toLowerCase();

  if (extension === 'csv') {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: 'greedy',
        transformHeader: (h) => h.trim().toUpperCase(),
        complete: (results) => resolve(results.data as StudentRecord[]),
        error: (error) => reject(error),
      });
    });
  } else if (extension === 'xlsx' || extension === 'xls') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const json = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
          
          // Normalize headers to uppercase for consistency
          const normalizedData = json.map((row: any) => {
            const newRow: any = {};
            Object.keys(row).forEach(key => {
              newRow[key.trim().toUpperCase()] = row[key];
            });
            return newRow;
          });
          resolve(normalizedData as StudentRecord[]);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = (err) => reject(err);
      reader.readAsBinaryString(file);
    });
  } else {
    throw new Error("Format fail tidak disokong. Sila gunakan fail .csv atau .xlsx");
  }
};

export const validateData = (data: StudentRecord[]): string | null => {
  if (!data || data.length === 0) return "Fail kosong.";
  
  const sampleRow = data.find(row => Object.keys(row).length > 5) || data[0];
  if (!sampleRow) return "Tiada data yang sah dijumpai.";

  const hasForm = COLUMN_ALIASES.FORM.some(key => sampleRow.hasOwnProperty(key));
  const hasClass = COLUMN_ALIASES.CLASS.some(key => sampleRow.hasOwnProperty(key));

  if (!hasForm || !hasClass) {
    return "Lajur utama (Tingkatan/Kelas) tidak dijumpai. Pastikan fail mengandungi maklumat tersebut.";
  }
  return null;
};

export const processData = (data: StudentRecord[]): GroupedStats => {
  const statsMap = new Map<string, ClassStats>();

  data.forEach((student) => {
    const form = getValue(student, COLUMN_ALIASES.FORM).toUpperCase().trim();
    const className = getValue(student, COLUMN_ALIASES.CLASS).toUpperCase().trim();
    
    if (!form && !className) return;

    const gender = getValue(student, COLUMN_ALIASES.GENDER).toUpperCase().trim(); 
    const raceRaw = getValue(student, COLUMN_ALIASES.RACE);
    const religion = getValue(student, COLUMN_ALIASES.RELIGION).toUpperCase().trim();
    const citizenship = getValue(student, COLUMN_ALIASES.CITIZENSHIP).toUpperCase().trim();
    const stream = getValue(student, COLUMN_ALIASES.STREAM).toUpperCase().trim();

    // Logic for PPKI
    const isPPKI = stream.includes('KHAS') || 
                   stream.includes('PPKI') ||
                   form.includes('KHAS') || 
                   form.includes('PPKI') ||
                   ['ARIF', 'BESTARI', 'CEKAL'].some(k => className.includes(k) && (stream.includes('KHAS') || form.includes('KHAS')));

    const key = `${isPPKI ? 'PPKI' : 'MAIN'}_${form}_${className}`;

    if (!statsMap.has(key)) {
      statsMap.set(key, {
        id: key,
        formName: form || 'TIDAK DIKETAHUI',
        className: className || 'TIDAK DIKETAHUI',
        isPPKI,
        melayu_l: 0, melayu_p: 0,
        cina_l: 0, cina_p: 0,
        india_l: 0, india_p: 0,
        lain_l: 0, lain_p: 0,
        islam: 0,
        nonIslam: 0,
        citizen: 0,
        nonCitizen: 0,
        total_l: 0,
        total_p: 0,
        grand_total: 0
      });
    }

    const stat = statsMap.get(key)!;
    const raceCat = getRaceCategory(raceRaw);
    const isMale = gender === 'L' || gender === 'LELAKI' || gender === 'M' || gender === 'MALE';

    if (raceCat === 'MELAYU') isMale ? stat.melayu_l++ : stat.melayu_p++;
    else if (raceCat === 'CINA') isMale ? stat.cina_l++ : stat.cina_p++;
    else if (raceCat === 'INDIA') isMale ? stat.india_l++ : stat.india_p++;
    else isMale ? stat.lain_l++ : stat.lain_p++;

    if (religion.includes('ISLAM')) stat.islam++;
    else stat.nonIslam++;

    if (citizenship.includes('WARGANEGARA') && !citizenship.includes('BUKAN')) stat.citizen++;
    else stat.nonCitizen++;

    if (isMale) stat.total_l++;
    else stat.total_p++;
    stat.grand_total++;
  });

  const allStats = Array.from(statsMap.values());

  const mainStream = allStats
    .filter(s => !s.isPPKI)
    .sort((a, b) => {
      const formDiff = getFormOrder(a.formName) - getFormOrder(b.formName);
      if (formDiff !== 0) return formDiff;
      return a.className.localeCompare(b.className);
    });

  const ppki = allStats
    .filter(s => s.isPPKI)
    .sort((a, b) => a.className.localeCompare(b.className));

  return { mainStream, ppki };
};