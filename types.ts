export interface StudentRecord {
  "BIL.": string;
  "NAMA": string;
  "TAHUN / TINGKATAN": string;
  "NAMA KELAS": string;
  "JANTINA": string;
  "KAUM": string;
  "AGAMA": string;
  "WARGANEGARA": string;
  "KETERANGAN ALIRAN": string;
  [key: string]: string; // For other columns
}

export interface ClassStats {
  id: string; // Unique ID for sorting
  formName: string; // TINGKATAN SATU, etc.
  className: string; // ANGGERIK, etc.
  isPPKI: boolean;
  
  // Race & Gender Counts
  melayu_l: number;
  melayu_p: number;
  cina_l: number;
  cina_p: number;
  india_l: number;
  india_p: number;
  lain_l: number;
  lain_p: number;

  // Specific Columns
  islam: number;
  nonIslam: number; // X
  citizen: number; // W
  nonCitizen: number; // BKN W
  
  total_l: number;
  total_p: number;
  grand_total: number;
}

export type GroupedStats = {
  mainStream: ClassStats[];
  ppki: ClassStats[];
};
