
import React, { useState, useMemo } from 'react';
import { parseFile, processData, validateData } from './utils';
import { generateExcel } from './excelService';
import { GroupedStats } from './types';

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [stats, setStats] = useState<GroupedStats | null>(null);
  const [month, setMonth] = useState<string>('DISEMBER');
  const [year, setYear] = useState<string>(new Date().getFullYear().toString());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const years = Array.from({ length: 11 }, (_, i) => (2020 + i).toString());

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
      setStats(null);
    }
  };

  const handleProcess = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const rawData = await parseFile(file);
      if (rawData.length === 0) {
        throw new Error("Fail kosong atau format tidak sah.");
      }
      
      const validationError = validateData(rawData);
      if (validationError) {
        throw new Error(validationError);
      }
      
      const processed = processData(rawData);
      setStats(processed);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Ralat semasa memproses fail. Sila pastikan format APDM/idMe betul.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (stats) {
      generateExcel(stats, month, year);
    }
  };

  const summary = useMemo(() => {
    if (!stats) return null;
    let totalL = 0, totalP = 0, m = 0, c = 0, i = 0, l = 0, islam = 0, nonIslam = 0, w = 0, bw = 0;
    
    [...stats.mainStream, ...stats.ppki].forEach(s => {
      totalL += s.total_l;
      totalP += s.total_p;
      m += (s.melayu_l + s.melayu_p);
      c += (s.cina_l + s.cina_p);
      i += (s.india_l + s.india_p);
      l += (s.lain_l + s.lain_p);
      islam += s.islam;
      nonIslam += s.nonIslam;
      w += s.citizen;
      bw += s.nonCitizen;
    });

    return {
      total: totalL + totalP,
      l: totalL,
      p: totalP,
      melayu: m,
      cina: c,
      india: i,
      lain: l,
      islam,
      nonIslam,
      citizen: w,
      nonCitizen: bw,
      classes: stats.mainStream.length + stats.ppki.length
    };
  }, [stats]);

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-900 font-sans flex flex-col">
      <header className="bg-indigo-900 text-white py-10 px-6 shadow-xl relative overflow-hidden">
        {/* Decorative background element */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-indigo-500 rounded-xl shadow-lg ring-4 ring-indigo-500/20">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h1 className="text-2xl font-black tracking-tight uppercase">Analisis Enrolmen Murid</h1>
            </div>
            <p className="text-indigo-200 text-xs font-bold tracking-widest uppercase ml-14 opacity-80">Dashboard Pengurusan HEM</p>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 p-2 rounded-xl">
               <label className="block text-[10px] uppercase font-black text-indigo-300 mb-0.5 px-2">Bulan Analisis</label>
               <select 
                value={month} 
                onChange={(e) => setMonth(e.target.value)}
                className="bg-transparent text-white border-none focus:ring-0 font-bold cursor-pointer text-sm"
              >
                {['JANUARI', 'FEBRUARI', 'MAC', 'APRIL', 'MEI', 'JUN', 'JULAI', 'OGOS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DISEMBER'].map(m => (
                  <option key={m} value={m} className="bg-indigo-950">{m}</option>
                ))}
              </select>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/20 p-2 rounded-xl">
               <label className="block text-[10px] uppercase font-black text-indigo-300 mb-0.5 px-2">Tahun</label>
               <select 
                value={year} 
                onChange={(e) => setYear(e.target.value)}
                className="bg-transparent text-white border-none focus:ring-0 font-bold cursor-pointer text-sm"
              >
                {years.map(y => (
                  <option key={y} value={y} className="bg-indigo-950">{y}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto w-full px-6 -mt-8 pb-20 relative z-20">
        {/* Upload Card */}
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/60 p-1 mb-10 overflow-hidden">
          <div className="p-8">
            <div className={`relative border-2 border-dashed rounded-2xl p-8 transition-all text-center ${file ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'}`}>
              <input 
                type="file" 
                accept=".csv, .xlsx, .xls" 
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex flex-col items-center">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm ${file ? 'bg-indigo-600 text-white animate-bounce' : 'bg-slate-100 text-slate-400'}`}>
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                </div>
                {file ? (
                  <div className="animate-in fade-in slide-in-from-bottom-2">
                    <p className="text-base font-black text-slate-800">{file.name}</p>
                    <p className="text-xs text-indigo-600 font-bold mt-1">Sedia untuk diproses</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-base font-black text-slate-800">Muat Naik Data Murid (APDM / idMe)</p>
                    <p className="text-xs text-slate-400 font-medium mt-1">Sila pilih fail CSV atau Excel dari komputer anda</p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8 flex flex-col md:flex-row gap-4 items-center justify-center">
              <button
                onClick={handleProcess}
                disabled={!file || loading}
                className={`w-full md:w-auto px-12 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl active:scale-[0.98]
                  ${!file || loading ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'}`}
              >
                {loading ? 'Sila Tunggu...' : 'Analisis Data Murid'}
              </button>

              {stats && (
                <button
                  onClick={handleDownload}
                  className="w-full md:w-auto px-12 py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-100 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Muat Turun Excel
                </button>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-8 p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-100 flex items-center gap-3 animate-in slide-in-from-top-4 duration-300">
             <div className="bg-rose-500 text-white p-1 rounded-full">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
             </div>
            <span className="font-bold text-sm">{error}</span>
          </div>
        )}

        {/* Results Summary Section */}
        {stats && summary && (
          <div className="space-y-8 animate-in fade-in zoom-in duration-500">
            {/* Top Stat Row: Primary Totals */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-16 h-16 bg-slate-50 rounded-bl-3xl -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Jumlah Keseluruhan</p>
                <p className="text-4xl font-black text-slate-900">{summary.total}</p>
                <div className="mt-4 h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-slate-400 w-full"></div>
                </div>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 group">
                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">Pecahan Jantina (L)</p>
                <p className="text-4xl font-black text-indigo-600">{summary.l}</p>
                <div className="mt-4 flex items-center gap-2">
                  <div className="flex-grow h-1 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500" style={{ width: `${(summary.l / summary.total) * 100}%` }}></div>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-500">{Math.round((summary.l / summary.total) * 100)}%</span>
                </div>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 group">
                <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-2">Pecahan Jantina (P)</p>
                <p className="text-4xl font-black text-rose-600">{summary.p}</p>
                <div className="mt-4 flex items-center gap-2">
                  <div className="flex-grow h-1 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-500" style={{ width: `${(summary.p / summary.total) * 100}%` }}></div>
                  </div>
                  <span className="text-[10px] font-bold text-rose-500">{Math.round((summary.p / summary.total) * 100)}%</span>
                </div>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 group">
                <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2">Warganegara (W)</p>
                <p className="text-4xl font-black text-emerald-600">{summary.citizen}</p>
                <p className="text-[10px] font-bold text-slate-400 mt-2">Bukan Warganegara: <span className="text-slate-700">{summary.nonCitizen}</span></p>
              </div>
            </div>

            {/* Second Stat Row: Kaum & Agama Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
               <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200/60">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2">
                      <div className="w-1.5 h-4 bg-indigo-600 rounded-full"></div>
                      Analisis Komposisi Kaum
                    </h4>
                    <span className="text-[10px] font-bold text-slate-400">JUMLAH BESAR</span>
                  </div>
                  <div className="space-y-5">
                    {[
                      { label: 'MELAYU', val: summary.melayu, color: 'bg-indigo-600' },
                      { label: 'CINA', val: summary.cina, color: 'bg-amber-500' },
                      { label: 'INDIA', val: summary.india, color: 'bg-rose-500' },
                      { label: 'LAIN-LAIN', val: summary.lain, color: 'bg-slate-400' }
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="flex justify-between text-[11px] font-bold mb-1.5">
                          <span className="text-slate-600 tracking-wide">{item.label}</span>
                          <span className="text-slate-900">{item.val} Murid</span>
                        </div>
                        <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden">
                          <div className={`h-full ${item.color} transition-all duration-1000`} style={{ width: `${(item.val / summary.total) * 100}%` }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
               </div>

               <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200/60 flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2">
                      <div className="w-1.5 h-4 bg-teal-500 rounded-full"></div>
                      Analisis Pegangan Agama
                    </h4>
                  </div>
                  <div className="flex-grow flex flex-col justify-center gap-8">
                    <div className="flex items-center gap-6">
                      <div className="w-20 h-20 rounded-full border-[6px] border-teal-500 flex items-center justify-center">
                        <span className="text-lg font-black text-teal-600">{Math.round((summary.islam/summary.total)*100)}%</span>
                      </div>
                      <div>
                        <p className="text-2xl font-black text-slate-800">{summary.islam}</p>
                        <p className="text-[10px] font-black text-teal-500 uppercase tracking-widest">Beragama Islam</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="w-20 h-20 rounded-full border-[6px] border-slate-200 flex items-center justify-center">
                        <span className="text-lg font-black text-slate-400">{Math.round((summary.nonIslam/summary.total)*100)}%</span>
                      </div>
                      <div>
                        <p className="text-2xl font-black text-slate-800">{summary.nonIslam}</p>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bukan Islam (X)</p>
                      </div>
                    </div>
                  </div>
               </div>
            </div>

            {/* Detailed Class Tables */}
            <div className="space-y-8">
              {/* MainStream Table */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200/60 overflow-hidden">
                <div className="bg-slate-50/80 px-8 py-5 border-b border-slate-200/60 flex justify-between items-center">
                  <h3 className="font-black text-slate-800 uppercase text-xs flex items-center gap-3">
                    <span className="w-2.5 h-6 bg-indigo-600 rounded-lg shadow-sm shadow-indigo-200"></span>
                    Jadual Enrolmen Aliran Perdana
                  </h3>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 bg-white border border-slate-200 rounded-full text-[10px] font-bold text-slate-500 shadow-sm">
                      {stats.mainStream.length} KELAS
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50/30 text-slate-400 text-[9px] uppercase font-black border-b border-slate-100">
                      <tr>
                        <th className="px-8 py-4 w-48">Kelas</th>
                        <th className="px-4 py-4 text-center bg-indigo-50/30 text-indigo-600">Kaum (M-C-I-L)</th>
                        <th className="px-4 py-4 text-center bg-rose-50/30 text-rose-600">Jantina (L-P)</th>
                        <th className="px-4 py-4 text-center">Agama (Isl-X)</th>
                        <th className="px-4 py-4 text-center">Warganegara</th>
                        <th className="px-8 py-4 text-right">JUMLAH</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.mainStream.map((s) => (
                        <tr key={s.id} className="hover:bg-indigo-50/30 transition-all group">
                          <td className="px-8 py-5">
                            <p className="font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{s.formName.replace('TINGKATAN', '')} {s.className}</p>
                            <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">ALIRAN PERDANA</p>
                          </td>
                          <td className="px-4 py-5">
                            <div className="flex flex-col items-center gap-1.5">
                              <div className="flex gap-1">
                                <span className="w-6 py-0.5 bg-indigo-100 text-indigo-700 text-[9px] font-bold rounded flex items-center justify-center">{s.melayu_l + s.melayu_p}</span>
                                <span className="w-6 py-0.5 bg-amber-100 text-amber-700 text-[9px] font-bold rounded flex items-center justify-center">{s.cina_l + s.cina_p}</span>
                                <span className="w-6 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-bold rounded flex items-center justify-center">{s.india_l + s.india_p}</span>
                                <span className="w-6 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-bold rounded flex items-center justify-center">{s.lain_l + s.lain_p}</span>
                              </div>
                              {/* Mini Distribution Bar */}
                              <div className="w-28 h-1 bg-slate-100 rounded-full flex overflow-hidden">
                                <div className="h-full bg-indigo-500" style={{ width: `${((s.melayu_l+s.melayu_p)/s.grand_total)*100}%` }}></div>
                                <div className="h-full bg-amber-500" style={{ width: `${((s.cina_l+s.cina_p)/s.grand_total)*100}%` }}></div>
                                <div className="h-full bg-rose-500" style={{ width: `${((s.india_l+s.india_p)/s.grand_total)*100}%` }}></div>
                                <div className="h-full bg-slate-400" style={{ width: `${((s.lain_l+s.lain_p)/s.grand_total)*100}%` }}></div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-5">
                            <div className="flex justify-center gap-2">
                              <span className="text-xs font-bold text-indigo-600">{s.total_l}</span>
                              <span className="text-xs font-bold text-slate-300">|</span>
                              <span className="text-xs font-bold text-rose-600">{s.total_p}</span>
                            </div>
                          </td>
                          <td className="px-4 py-5 text-center">
                            <span className="text-xs font-bold text-slate-700">{s.islam}</span>
                            <span className="text-xs font-bold text-slate-300 mx-2">/</span>
                            <span className="text-xs font-bold text-slate-400">{s.nonIslam}</span>
                          </td>
                          <td className="px-4 py-5 text-center">
                            <div className="inline-flex flex-col">
                              <span className="text-[10px] font-black text-emerald-600">{s.citizen}W</span>
                              <span className="text-[9px] font-bold text-slate-400">{s.nonCitizen}BW</span>
                            </div>
                          </td>
                          <td className="px-8 py-5 text-right">
                            <span className="px-3 py-1 bg-slate-900 text-white text-sm font-black rounded-lg shadow-sm">{s.grand_total}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* PPKI Table */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200/60 overflow-hidden">
                <div className="bg-purple-50/80 px-8 py-5 border-b border-purple-100 flex justify-between items-center">
                  <h3 className="font-black text-purple-900 uppercase text-xs flex items-center gap-3">
                    <span className="w-2.5 h-6 bg-purple-600 rounded-lg shadow-sm shadow-purple-200"></span>
                    Jadual Enrolmen PPKI
                  </h3>
                  <span className="px-3 py-1 bg-white border border-purple-100 rounded-full text-[10px] font-bold text-purple-500 shadow-sm">
                    {stats.ppki.length} KELAS
                  </span>
                </div>
                {stats.ppki.length === 0 ? (
                  <div className="p-16 text-center text-slate-300 font-bold uppercase tracking-widest text-[10px]">Tiada Data PPKI</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-purple-50/30 text-purple-300 text-[9px] uppercase font-black border-b border-purple-50">
                        <tr>
                          <th className="px-8 py-4 w-48">Kelas</th>
                          <th className="px-4 py-4 text-center">Kaum (M-C-I-L)</th>
                          <th className="px-4 py-4 text-center">Jantina (L-P)</th>
                          <th className="px-4 py-4 text-center">Agama (Isl-X)</th>
                          <th className="px-8 py-4 text-right">JUMLAH</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-50">
                        {stats.ppki.map((s) => (
                          <tr key={s.id} className="hover:bg-purple-50/50 transition-all group">
                            <td className="px-8 py-5">
                              <p className="font-black text-slate-800 group-hover:text-purple-600 transition-colors">{s.className}</p>
                              <p className="text-[9px] text-purple-400 font-bold uppercase mt-0.5">PENDIDIKAN KHAS</p>
                            </td>
                            <td className="px-4 py-5 text-center">
                              <div className="flex justify-center gap-1">
                                <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded">{s.melayu_l + s.melayu_p}</span>
                                <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 text-[10px] font-black rounded">{s.cina_l + s.cina_p}</span>
                                <span className="px-1.5 py-0.5 bg-rose-50 text-rose-600 text-[10px] font-black rounded">{s.india_l + s.india_p}</span>
                                <span className="px-1.5 py-0.5 bg-slate-50 text-slate-500 text-[10px] font-black rounded">{s.lain_l + s.lain_p}</span>
                              </div>
                            </td>
                            <td className="px-4 py-5 text-center">
                              <span className="text-xs font-black text-indigo-600">{s.total_l}L</span>
                              <span className="mx-1 text-slate-200">-</span>
                              <span className="text-xs font-black text-rose-600">{s.total_p}P</span>
                            </td>
                            <td className="px-4 py-5 text-center text-xs font-bold text-slate-600">
                              {s.islam} Islam / {s.nonIslam} X
                            </td>
                            <td className="px-8 py-5 text-right">
                              <span className="px-3 py-1 bg-purple-600 text-white text-sm font-black rounded-lg shadow-sm">{s.grand_total}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="mt-auto py-10 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 flex flex-col items-center justify-center gap-4 text-center">
          <div className="w-12 h-1 bg-slate-100 rounded-full mb-2"></div>
          <div className="flex flex-col gap-1">
            <p className="text-slate-400 text-[9px] font-black uppercase tracking-[0.4em]">Sistem Analisis Enrolmen Murid Bersepadu</p>
            <p className="text-indigo-900 font-black italic text-lg tracking-tight">UnitHEMSMKBBSS</p>
          </div>
          <div className="flex gap-4 text-[10px] font-bold text-slate-300 uppercase">
             <span>SMK Bandar Baru Sultan Suleiman</span>
             <span>•</span>
             <span>{new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
