const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

code = code.replace(
    `const ShiftEfficiencyBox: React.FC<{ 
    shift: 'เช้า' | 'ดึก', 
    weight: number, 
    staffCount: number,
    normalHours: number,
    otHours: number,
    onNavigateToStaff: () => void
}> = ({ shift, weight, staffCount, normalHours, otHours, onNavigateToStaff }) => {`,
    `const ShiftEfficiencyBox: React.FC<{ 
    shift: 'เช้า' | 'ดึก', 
    weight: number, 
    staffCount: number,
    normalCount: number,
    otCount: number,
    normalHours: number,
    otHours: number,
    onNavigateToStaff: () => void
}> = ({ shift, weight, staffCount, normalCount, otCount, normalHours, otHours, onNavigateToStaff }) => {`
);

code = code.replace(
    `            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 pl-1">
                    <span>• ปกติ (8h)</span>
                </div>
                <span className="text-sm font-bold text-slate-600 dark:text-slate-300">{normalOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</span>
            </div>
            
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-rose-500 pl-1">
                    <span>• OT (3h)</span>
                </div>
                <span className="text-sm font-bold text-rose-500">{otOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</span>
            </div>`,
    `            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 pl-1">
                    <span>• ปกติ (8h) <span className="text-slate-400 dark:text-slate-500 font-normal ml-1">พนักงาน {normalCount} คน</span></span>
                </div>
                <span className="text-sm font-bold text-slate-600 dark:text-slate-300">{normalOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</span>
            </div>
            
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-rose-500 pl-1">
                    <span>• OT (3h) <span className="text-rose-400/80 font-normal ml-1">พนักงาน {otCount} คน</span></span>
                </div>
                <span className="text-sm font-bold text-rose-500">{otOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</span>
            </div>`
);

fs.writeFileSync('App.tsx', code);
