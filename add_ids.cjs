const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

code = code.replace(
    `<section ref={chartsRef} className="w-full grid grid-cols-1 xl:grid-cols-3 gap-6">`,
    `<section id="charts-container" ref={chartsRef} className="w-full grid grid-cols-1 xl:grid-cols-3 gap-6">`
);

code = code.replace(
    `          <section id="charts-container" ref={chartsRef} className="w-full grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="w-full xl:col-span-1">`,
    `          <section id="charts-container" ref={chartsRef} className="w-full grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div id="cf-chart-section" className="w-full xl:col-span-1">`
);

code = code.replace(
    `            </div>
                        
            <div className="w-full xl:col-span-2">
              <Card 
                title={chartView === 'pending' ? "งานค้างรายเครื่องจักร TM"`,
    `            </div>
                        
            <div id="tm-chart-section" className="w-full xl:col-span-2">
              <Card 
                title={chartView === 'pending' ? "งานค้างรายเครื่องจักร TM"`
);

code = code.replace(
    `          {/* Table Section */}
          <div className="space-y-8">`,
    `          {/* Table Section */}
          <div id="table-section" className="space-y-8">`
);

fs.writeFileSync('App.tsx', code);
