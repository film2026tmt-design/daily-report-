const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

// replace morning
code = code.replace(
    `                                         <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                             <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-200">{staff.normalHeadcount} คน</td>
                                             <td className="px-4 py-3 text-center font-bold text-rose-500">{staff.otHeadcount} คน</td>`,
    `                                         <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                             <td className="px-4 py-3">
                                                <div className="flex items-center gap-1">
                                                    <input 
                                                        type="number" 
                                                        min="0"
                                                        value={staff.normalHeadcount}
                                                        onChange={(e) => handleUpdateNormalHeadcount(staff.id, Number(e.target.value))}
                                                        className="w-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold focus:ring-2 focus:ring-amber-500 outline-none text-slate-900 dark:text-slate-100 text-sm"
                                                    />
                                                    <span className="text-slate-500 text-xs">คน</span>
                                                </div>
                                             </td>
                                             <td className="px-4 py-3 text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    <input 
                                                        type="number" 
                                                        min="0"
                                                        value={staff.otHeadcount}
                                                        onChange={(e) => handleUpdateOtHeadcount(staff.id, Number(e.target.value))}
                                                        className="w-20 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold text-rose-500 focus:ring-2 focus:ring-rose-500 outline-none text-sm"
                                                    />
                                                    <span className="text-slate-500 text-xs">คน</span>
                                                </div>
                                             </td>`
);

// replace night
code = code.replace(
    `                                         <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                             <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-200">{staff.normalHeadcount} คน</td>
                                             <td className="px-4 py-3 text-center font-bold text-rose-500">{staff.otHeadcount} คน</td>`,
    `                                         <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                             <td className="px-4 py-3">
                                                <div className="flex items-center gap-1">
                                                    <input 
                                                        type="number" 
                                                        min="0"
                                                        value={staff.normalHeadcount}
                                                        onChange={(e) => handleUpdateNormalHeadcount(staff.id, Number(e.target.value))}
                                                        className="w-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 dark:text-slate-100 text-sm"
                                                    />
                                                    <span className="text-slate-500 text-xs">คน</span>
                                                </div>
                                             </td>
                                             <td className="px-4 py-3 text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    <input 
                                                        type="number" 
                                                        min="0"
                                                        value={staff.otHeadcount}
                                                        onChange={(e) => handleUpdateOtHeadcount(staff.id, Number(e.target.value))}
                                                        className="w-20 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold text-rose-500 focus:ring-2 focus:ring-rose-500 outline-none text-sm"
                                                    />
                                                    <span className="text-slate-500 text-xs">คน</span>
                                                </div>
                                             </td>`
);

fs.writeFileSync('App.tsx', code);
