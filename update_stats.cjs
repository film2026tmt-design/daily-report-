const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

code = code.replace(
    `      const count = filteredStaff.reduce((sum, s) => sum + Math.max(s.normalHeadcount, s.otHeadcount), 0);
      const totalNormal = filteredStaff.reduce((sum, s) => sum + (s.normalHeadcount * 8), 0);
      const totalOt = filteredStaff.reduce((sum, s) => sum + (s.otHeadcount * 3), 0);
      const totalManHours = totalNormal + totalOt;

      return { count, totalNormal, totalOt, totalManHours };
  };`,
    `      const count = filteredStaff.reduce((sum, s) => sum + Math.max(s.normalHeadcount, s.otHeadcount), 0);
      const normalCount = filteredStaff.reduce((sum, s) => sum + s.normalHeadcount, 0);
      const otCount = filteredStaff.reduce((sum, s) => sum + s.otHeadcount, 0);
      const totalNormal = filteredStaff.reduce((sum, s) => sum + (s.normalHeadcount * 8), 0);
      const totalOt = filteredStaff.reduce((sum, s) => sum + (s.otHeadcount * 3), 0);
      const totalManHours = totalNormal + totalOt;

      return { count, normalCount, otCount, totalNormal, totalOt, totalManHours };
  };`
);

fs.writeFileSync('App.tsx', code);
