const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

code = code.replace(
    `<ShiftEfficiencyBox 
                        shift="เช้า" 
                        weight={totals.morningDispWeight} 
                        staffCount={morningStats.count}
                        normalHours={morningStats.totalNormal}
                        otHours={morningStats.totalOt}
                        onNavigateToStaff={() => setActiveTab('staff')}
                    />`,
    `<ShiftEfficiencyBox 
                        shift="เช้า" 
                        weight={totals.morningDispWeight} 
                        staffCount={morningStats.count}
                        normalCount={morningStats.normalCount}
                        otCount={morningStats.otCount}
                        normalHours={morningStats.totalNormal}
                        otHours={morningStats.totalOt}
                        onNavigateToStaff={() => setActiveTab('staff')}
                    />`
);

code = code.replace(
    `<ShiftEfficiencyBox 
                        shift="ดึก" 
                        weight={totals.nightDispWeight} 
                        staffCount={nightStats.count}
                        normalHours={nightStats.totalNormal}
                        otHours={nightStats.totalOt}
                        onNavigateToStaff={() => setActiveTab('staff')}
                    />`,
    `<ShiftEfficiencyBox 
                        shift="ดึก" 
                        weight={totals.nightDispWeight} 
                        staffCount={nightStats.count}
                        normalCount={nightStats.normalCount}
                        otCount={nightStats.otCount}
                        normalHours={nightStats.totalNormal}
                        otHours={nightStats.totalOt}
                        onNavigateToStaff={() => setActiveTab('staff')}
                    />`
);

code = code.replace(
    `<TotalEfficiencyBox 
                        weight={totals.totalDispWeight} 
                        staffCount={totalStats.count}
                        normalHours={totalStats.totalNormal}
                        otHours={totalStats.totalOt}
                    />`,
    `<TotalEfficiencyBox 
                        weight={totals.totalDispWeight} 
                        staffCount={totalStats.count}
                        normalCount={totalStats.normalCount}
                        otCount={totalStats.otCount}
                        normalHours={totalStats.totalNormal}
                        otHours={totalStats.totalOt}
                    />`
);

fs.writeFileSync('App.tsx', code);
