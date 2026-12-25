const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

// replace morning
code = code.replace(
    `                                 กะเช้า ({staffData.filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'เช้า').reduce((sum, s) => sum + s.headcount, 0)} คน)
                             </div>
                             <div className="text-sm font-bold text-amber-700 dark:text-amber-400">
                                 รวม OT: {staffData.filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'เช้า').reduce((sum, s) => sum + (s.otHours * s.headcount), 0)} ชม.
                             </div>
                         </div>
                         <div className="overflow-x-auto flex-1">
                             <table className="w-full text-sm text-left">
                                 <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-black tracking-wider border-b border-slate-100 dark:border-slate-800">
                                     <tr>
                                         <th className="px-4 py-3">จำนวนคน</th>
                                         <th className="px-4 py-3 text-center">OT (ชม.)</th>
                                         <th className="px-4 py-3 text-center">เลิกงาน</th>
                                         <th className="px-4 py-3 text-center">จัดการ</th>
                                     </tr>
                                 </thead>
                                 <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                     {staffData
                                        .filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'เช้า')
                                        .map(staff => (
                                         <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                             <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-200">{staff.headcount} คน</td>
                                             <td className="px-4 py-3 text-center">
                                                 <select 
                                                    value={staff.otHours}
                                                    onChange={(e) => handleUpdateStaffOt(staff.id, Number(e.target.value))}
                                                    className="w-24 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold focus:ring-2 focus:ring-amber-500 outline-none text-slate-900 dark:text-slate-100 cursor-pointer text-xs"
                                                 >
                                                    {generateOTOptions().map(option => (
                                                        <option key={option.value} value={option.value}>
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                 </select>
                                             </td>
                                             <td className="px-4 py-3 text-center font-medium text-slate-600 dark:text-slate-400">
                                                 {getEndTimeStr(staff.shift, staff.otHours)}
                                             </td>`,
    `                                 กะเช้า ({staffData.filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'เช้า').reduce((sum, s) => sum + Math.max(s.normalHeadcount, s.otHeadcount), 0)} คน)
                             </div>
                             <div className="text-sm font-bold text-amber-700 dark:text-amber-400">
                                 รวม OT: {staffData.filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'เช้า').reduce((sum, s) => sum + (s.otHeadcount * 3), 0)} ชม.
                             </div>
                         </div>
                         <div className="overflow-x-auto flex-1">
                             <table className="w-full text-sm text-left">
                                 <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-black tracking-wider border-b border-slate-100 dark:border-slate-800">
                                     <tr>
                                         <th className="px-4 py-3">จำนวนคน (8 ชม.)</th>
                                         <th className="px-4 py-3 text-center">จำนวนคน OT (3 ชม.)</th>
                                         <th className="px-4 py-3 text-center">จัดการ</th>
                                     </tr>
                                 </thead>
                                 <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                     {staffData
                                        .filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'เช้า')
                                        .map(staff => (
                                         <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                             <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-200">{staff.normalHeadcount} คน</td>
                                             <td className="px-4 py-3 text-center font-bold text-rose-500">{staff.otHeadcount} คน</td>`
);

// replace night
code = code.replace(
    `                                 กะดึก ({staffData.filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'ดึก').reduce((sum, s) => sum + s.headcount, 0)} คน)
                             </div>
                             <div className="text-sm font-bold text-indigo-700 dark:text-indigo-400">
                                 รวม OT: {staffData.filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'ดึก').reduce((sum, s) => sum + (s.otHours * s.headcount), 0)} ชม.
                             </div>
                         </div>
                         <div className="overflow-x-auto flex-1">
                             <table className="w-full text-sm text-left">
                                 <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-black tracking-wider border-b border-slate-100 dark:border-slate-800">
                                     <tr>
                                         <th className="px-4 py-3">จำนวนคน</th>
                                         <th className="px-4 py-3 text-center">OT (ชม.)</th>
                                         <th className="px-4 py-3 text-center">เลิกงาน</th>
                                         <th className="px-4 py-3 text-center">จัดการ</th>
                                     </tr>
                                 </thead>
                                 <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                     {staffData
                                        .filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'ดึก')
                                        .map(staff => (
                                         <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                             <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-200">{staff.headcount} คน</td>
                                             <td className="px-4 py-3 text-center">
                                                 <select 
                                                    value={staff.otHours}
                                                    onChange={(e) => handleUpdateStaffOt(staff.id, Number(e.target.value))}
                                                    className="w-24 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 dark:text-slate-100 cursor-pointer text-xs"
                                                 >
                                                    {generateOTOptions().map(option => (
                                                        <option key={option.value} value={option.value}>
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                 </select>
                                             </td>
                                             <td className="px-4 py-3 text-center font-medium text-slate-600 dark:text-slate-400">
                                                 {getEndTimeStr(staff.shift, staff.otHours)}
                                             </td>`,
    `                                 กะดึก ({staffData.filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'ดึก').reduce((sum, s) => sum + Math.max(s.normalHeadcount, s.otHeadcount), 0)} คน)
                             </div>
                             <div className="text-sm font-bold text-indigo-700 dark:text-indigo-400">
                                 รวม OT: {staffData.filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'ดึก').reduce((sum, s) => sum + (s.otHeadcount * 3), 0)} ชม.
                             </div>
                         </div>
                         <div className="overflow-x-auto flex-1">
                             <table className="w-full text-sm text-left">
                                 <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-black tracking-wider border-b border-slate-100 dark:border-slate-800">
                                     <tr>
                                         <th className="px-4 py-3">จำนวนคน (8 ชม.)</th>
                                         <th className="px-4 py-3 text-center">จำนวนคน OT (3 ชม.)</th>
                                         <th className="px-4 py-3 text-center">จัดการ</th>
                                     </tr>
                                 </thead>
                                 <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                     {staffData
                                        .filter(s => (selectedDate === '' || s.date === selectedDate) && s.shift === 'ดึก')
                                        .map(staff => (
                                         <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                             <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-200">{staff.normalHeadcount} คน</td>
                                             <td className="px-4 py-3 text-center font-bold text-rose-500">{staff.otHeadcount} คน</td>`
);

fs.writeFileSync('App.tsx', code);
