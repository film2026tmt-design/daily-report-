const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

const newCaptureFunc = `  const handleCapture = async (ref: React.RefObject<HTMLDivElement | null>, fileName: string) => { 
     if (ref.current) {
      try {
        const tmChart = document.getElementById('tm-chart-section');
        const tableSection = document.getElementById('table-section');
        const cfChart = document.getElementById('cf-chart-section');
        const chartsContainer = document.getElementById('charts-container');
        
        // Save original styles/classes
        const origTmDisplay = tmChart ? tmChart.style.display : '';
        const origTableDisplay = tableSection ? tableSection.style.display : '';
        const origChartsClass = chartsContainer ? chartsContainer.className : '';
        const origCfClass = cfChart ? cfChart.className : '';

        // Temporary hide unwanted elements
        if (tmChart) tmChart.style.display = 'none';
        if (tableSection) tableSection.style.display = 'none';
        
        // Make CF chart full width for the screenshot
        if (chartsContainer) chartsContainer.className = "w-full grid grid-cols-1 gap-6";
        if (cfChart) cfChart.className = "w-full";

        // Wait a tick for styles to apply
        await new Promise(resolve => setTimeout(resolve, 50));

        const bgColor = isDarkMode ? '#020617' : '#f8fafc';
        const canvas = await html2canvas(ref.current, {
          backgroundColor: bgColor,
          scale: 2,
          useCORS: true,
          logging: false
        });

        // Restore original
        if (tmChart) tmChart.style.display = origTmDisplay;
        if (tableSection) tableSection.style.display = origTableDisplay;
        if (chartsContainer) chartsContainer.className = origChartsClass;
        if (cfChart) cfChart.className = origCfClass;

        const link = document.createElement('a');
        link.download = \`\${fileName}-\${new Date().toISOString().split('T')[0]}.png\`;
        link.href = canvas.toDataURL();
        link.click();
      } catch (error) {
        console.error("Screenshot failed", error);
        alert("เกิดข้อผิดพลาดในการบันทึกภาพ");
      }
    }
  };`;

code = code.replace(
    /const handleCapture = async \(ref: React\.RefObject<HTMLDivElement \| null>, fileName: string\) => \{[\s\S]*?alert\("เกิดข้อผิดพลาดในการบันทึกภาพ"\);\s*\}\s*\}\s*\};/,
    newCaptureFunc
);

fs.writeFileSync('App.tsx', code);
