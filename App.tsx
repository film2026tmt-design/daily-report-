
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart as RechartsPieChart, Pie, Cell, LabelList 
} from 'recharts';
import { 
  LayoutDashboard, Filter, Calendar, Factory, 
  CheckCircle, AlertCircle, ArrowUpDown, ClipboardPaste, X, Trash2, AlertTriangle,
  ChevronDown, ChevronRight, Maximize2, Minimize2, Info, Package, Weight, Sun, Moon, TrendingUp,
  PieChart, ListChecks, BarChart3, Truck, Camera, Percent, FileText, Users, Gauge, Zap, Clock,
  Plus, UserPlus, Table as TableIcon, Activity, Timer, Save, ArrowRightLeft, CalendarDays, Menu, LogOut
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { ProductionData, StaffData, SortField, SortDirection, ActiveTab, isSunday } from './types';
import { mockProductionData, mockStaffData, mockSundayProductionData } from './mockData';
import { SundayOTView } from './SundayOTView';
import { Sidebar } from './Sidebar';
import { StaffManagementView } from './StaffManagementView';
import { LoginView, AuthSession } from './LoginView';

// Helper components with theme support
const Card: React.FC<{ children: React.ReactNode, title: string, icon?: React.ReactNode, extra?: React.ReactNode, cardRef?: React.RefObject<HTMLDivElement | null>, headerVertical?: boolean }> = ({ children, title, icon, extra, cardRef, headerVertical }) => (
  <div ref={cardRef} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col h-full transition-all duration-300">
    <div className={`flex flex-col ${headerVertical ? 'items-start' : 'sm:flex-row sm:items-center justify-between'} gap-4 mb-6`}>
      <div className="flex items-center gap-3">
        {icon && <div className="p-2.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl">{icon}</div>}
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">{title}</h3>
      </div>
      {extra && <div className={`flex items-center gap-2 flex-wrap ${headerVertical ? 'w-full' : ''}`}>{extra}</div>}
    </div>
    <div className="flex-grow flex flex-col">
      {children}
    </div>
  </div>
);

// ShiftStatBox
const ShiftStatBox: React.FC<{ 
  shift: 'เช้า' | 'ดึก', 
  qty: number, 
  weight: number
}> = ({ shift, qty, weight }) => {
  const weightInTons = weight / 1000;

  return (
    <div className={`p-5 rounded-2xl border bg-white dark:bg-slate-900 shadow-sm flex flex-col h-full transition-all hover:shadow-md duration-300 relative overflow-hidden group justify-center ${shift === 'เช้า' ? 'border-amber-100 dark:border-amber-900' : 'border-indigo-100 dark:border-indigo-900'}`}>
      <div className={`absolute top-0 left-0 right-0 h-1.5 ${shift === 'เช้า' ? 'bg-amber-400' : 'bg-indigo-400'}`}></div>
      
      <div className="flex items-center justify-center gap-2 mb-6">
        <div className={`p-2 rounded-full shadow-sm ${shift === 'เช้า' ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'} dark:bg-slate-800 dark:text-slate-200`}>
          {shift === 'เช้า' ? <Sun size={24} strokeWidth={2.5} /> : <Moon size={24} strokeWidth={2.5} />}
        </div>
        <span className={`text-xl font-black uppercase tracking-wide ${shift === 'เช้า' ? 'text-amber-700 dark:text-amber-300' : 'text-indigo-700 dark:text-indigo-300'}`}>จ่ายกะ{shift}</span>
      </div>
      
      <div className="grid grid-cols-2 gap-4 flex-grow content-center items-center">
        <div className="space-y-2 text-center border-r border-slate-100 dark:border-slate-800 last:border-0">
          <p className={`text-4xl font-black tabular-nums tracking-tight text-slate-800 dark:text-slate-100`}>{qty.toLocaleString()}</p>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">จำนวน (แถบ)</p>
        </div>
        <div className="space-y-2 text-center">
          <p className={`text-4xl font-black tabular-nums tracking-tight text-slate-800 dark:text-slate-100`}>{weightInTons.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">น้ำหนัก (ตัน)</p>
        </div>
      </div>
    </div>
  );
};

interface OtBreakdownItem {
    hours: number;
    count: number;
}

const OT_TIER_COLORS: Record<number, { label: string; sub: string; value: string }> = {
    1: { label: 'text-sky-600 dark:text-sky-400', sub: 'text-sky-500/80 dark:text-sky-300/80', value: 'text-sky-600 dark:text-sky-400' },
    2: { label: 'text-violet-600 dark:text-violet-400', sub: 'text-violet-500/80 dark:text-violet-300/80', value: 'text-violet-600 dark:text-violet-400' },
    3: { label: 'text-rose-500 dark:text-rose-400', sub: 'text-rose-400/80', value: 'text-rose-500 dark:text-rose-400' },
    4: { label: 'text-amber-600 dark:text-amber-400', sub: 'text-amber-500/80 dark:text-amber-300/80', value: 'text-amber-600 dark:text-amber-400' },
    5: { label: 'text-orange-600 dark:text-orange-400', sub: 'text-orange-500/80 dark:text-orange-300/80', value: 'text-orange-600 dark:text-orange-400' },
    6: { label: 'text-fuchsia-600 dark:text-fuchsia-400', sub: 'text-fuchsia-500/80 dark:text-fuchsia-300/80', value: 'text-fuchsia-600 dark:text-fuchsia-400' },
};

// ShiftEfficiencyBox that uses Real Data from Staff Tab (Separated Normal/OT)
const ShiftEfficiencyBox: React.FC<{ 
    shift: 'เช้า' | 'ดึก', 
    weight: number, 
    staffCount: number,
    normalCount: number,
    otCount: number,
    normalHours: number,
    otHours: number,
    otBreakdown?: OtBreakdownItem[],
    onNavigateToStaff: () => void
}> = ({ shift, weight, staffCount, normalCount, otCount, normalHours, otHours, otBreakdown = [], onNavigateToStaff }) => {
  const weightInTons = weight / 1000;
  const totalManHours = normalHours + otHours;
  
  // Rate: Tons per Man-Hour (Output per person per hour)
  const tonsPerManHour = totalManHours > 0 ? weightInTons / totalManHours : 0;
  
  // Calculate Output Contribution in Tons
  const normalOutput = totalManHours > 0 ? (normalHours / totalManHours) * weightInTons : 0;
  const activeOtBreakdown = otBreakdown.filter(item => item.count > 0);

  // Gross Productivity (Weight / Headcount)
  const productivity = staffCount > 0 ? weightInTons / staffCount : 0;

  const isMorning = shift === 'เช้า';
  const colorClass = isMorning ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-600 dark:text-indigo-400';
  const bgClass = isMorning ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-indigo-50 dark:bg-indigo-900/20';
  const borderClass = isMorning ? 'border-amber-200 dark:border-amber-800' : 'border-indigo-200 dark:border-indigo-800';

  return (
    <div className={`p-4 rounded-2xl border ${borderClass} ${bgClass} shadow-sm flex flex-col justify-between relative overflow-hidden h-full`}>
      <div className="flex items-center gap-3 mb-4 z-10">
        <div className={`p-2.5 rounded-xl bg-white dark:bg-slate-800 shadow-sm ${colorClass}`}>
            {isMorning ? <Sun size={20} strokeWidth={2.5} /> : <Moon size={20} strokeWidth={2.5} />}
        </div>
        <div>
            <h4 className={`text-xl font-black uppercase tracking-wide ${isMorning ? 'text-amber-800 dark:text-amber-200' : 'text-indigo-800 dark:text-indigo-200'}`}>ประสิทธิภาพกะ{shift}</h4>
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase cursor-pointer hover:underline" onClick={onNavigateToStaff}>
                <Users size={12} /> <span>พนักงาน {staffCount} คน</span>
            </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 z-10 mb-4">
        {/* Hours Breakdown Box */}
        <div className="bg-white/40 dark:bg-slate-800/40 p-3.5 rounded-xl border border-white/50 dark:border-slate-700/50">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-base font-bold text-slate-700 dark:text-slate-200">
                    <Clock size={18} />
                    <span>ชั่วโมงรวม</span>
                </div>
                <span className={`text-base font-black ${colorClass}`}>{totalManHours.toLocaleString()} ชม.</span>
            </div>
            
            {/* Divider */}
            <div className="h-px bg-slate-200 dark:bg-slate-700/50 mb-3"></div>

            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 pl-1">
                        <span>• ปกติ (8h) <span className="text-slate-400 dark:text-slate-500 font-normal ml-1">พนักงาน {normalCount} คน</span></span>
                    </div>
                    <span className="text-sm font-bold text-slate-600 dark:text-slate-300 shrink-0">{normalOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</span>
                </div>
                
                {activeOtBreakdown.map(item => {
                    const tierHours = item.count * item.hours;
                    const tierOutput = totalManHours > 0 ? (tierHours / totalManHours) * weightInTons : 0;
                    const colors = OT_TIER_COLORS[item.hours] || OT_TIER_COLORS[3];
                    return (
                        <div key={item.hours} className="flex items-center justify-between">
                            <div className={`flex items-center gap-2 text-sm font-medium pl-1 ${colors.label}`}>
                                <span>• OT ({item.hours}h) <span className={`font-normal ml-1 ${colors.sub}`}>พนักงาน {item.count} คน</span></span>
                            </div>
                            <span className={`text-sm font-bold shrink-0 ${colors.value}`}>{tierOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</span>
                        </div>
                    );
                })}
            </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 z-10">
         <div className="bg-white/60 dark:bg-slate-800/60 p-3 rounded-xl border border-white/50 dark:border-slate-700/50 shadow-sm flex flex-col justify-center">
             <div className="flex items-center gap-1.5 text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">
                <Activity size={16} /> Rate (จริง)
             </div>
             <div className={`text-3xl font-black leading-none mb-1 ${colorClass}`}>
                {tonsPerManHour.toFixed(2)}
             </div>
             <div className="text-xs font-medium text-slate-400">ตัน/ชม.</div>
         </div>
         
         <div className="bg-white/60 dark:bg-slate-800/60 p-3 rounded-xl border border-white/50 dark:border-slate-700/50 shadow-sm flex flex-col justify-center text-right">
             <div className="flex items-center justify-end gap-1.5 text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">
                <Weight size={16} /> Productivity
             </div>
             <div className={`text-3xl font-black leading-none mb-1 ${colorClass}`}>
                {productivity.toFixed(2)}
             </div>
             <div className="text-xs font-medium text-slate-400">ตัน/คน</div>
         </div>
      </div>
      
      <div className="absolute -right-6 -bottom-6 opacity-5 pointer-events-none">
          <Zap size={120} className={isMorning ? 'text-amber-500' : 'text-indigo-500'} />
      </div>
    </div>
  );
};

// TotalEfficiencyBox with Breakdown
const TotalEfficiencyBox: React.FC<{ 
    weight: number,
    staffCount: number,
    normalCount: number,
    otCount: number,
    normalHours: number,
    otHours: number,
    otBreakdown?: OtBreakdownItem[]
}> = ({ weight, staffCount, normalCount, otCount, normalHours, otHours, otBreakdown = [] }) => {
  const weightInTons = weight / 1000;
  const totalManHours = normalHours + otHours;
  
  // Rate: Tons per Man-Hour (average)
  const tonsPerManHour = totalManHours > 0 ? weightInTons / totalManHours : 0;
  
  // Calculate Output Contribution in Tons
  const normalOutput = totalManHours > 0 ? (normalHours / totalManHours) * weightInTons : 0;
  const activeOtBreakdown = otBreakdown.filter(item => item.count > 0);

  // Productivity: Total Weight / Total Headcount
  const totalEff = staffCount > 0 ? weightInTons / staffCount : 0;

  return (
    <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 shadow-sm flex flex-col justify-between relative overflow-hidden h-full">
      <div className="flex items-center gap-3 mb-4 z-10">
        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 shadow-sm text-emerald-600 dark:text-emerald-400">
            <TrendingUp size={20} strokeWidth={2.5} />
        </div>
        <div>
            <h4 className="text-xl font-black uppercase tracking-wide text-emerald-800 dark:text-emerald-200">ประสิทธิภาพรวม</h4>
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase">
              <Users size={12} /> <span>พนักงานรวม {staffCount} คน</span>
            </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 z-10 mb-4">
        {/* Hours Breakdown Box */}
        <div className="bg-white/40 dark:bg-slate-800/40 p-3.5 rounded-xl border border-white/50 dark:border-slate-700/50">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-base font-bold text-slate-700 dark:text-slate-200">
                    <Clock size={18} />
                    <span>ชั่วโมงรวม</span>
                </div>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400">{totalManHours.toLocaleString()} ชม.</span>
            </div>
            
            {/* Divider */}
            <div className="h-px bg-slate-200 dark:bg-slate-700/50 mb-3"></div>

            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 pl-1">
                        <span>• ปกติ (8h) <span className="text-slate-400 dark:text-slate-500 font-normal ml-1">พนักงาน {normalCount} คน</span></span>
                    </div>
                    <span className="text-sm font-bold text-slate-600 dark:text-slate-300 shrink-0">{normalOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</span>
                </div>
                
                {activeOtBreakdown.map(item => {
                    const tierHours = item.count * item.hours;
                    const tierOutput = totalManHours > 0 ? (tierHours / totalManHours) * weightInTons : 0;
                    const colors = OT_TIER_COLORS[item.hours] || OT_TIER_COLORS[3];
                    return (
                        <div key={item.hours} className="flex items-center justify-between">
                            <div className={`flex items-center gap-2 text-sm font-medium pl-1 ${colors.label}`}>
                                <span>• OT ({item.hours}h) <span className={`font-normal ml-1 ${colors.sub}`}>พนักงาน {item.count} คน</span></span>
                            </div>
                            <span className={`text-sm font-bold shrink-0 ${colors.value}`}>{tierOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน</span>
                        </div>
                    );
                })}
            </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 z-10">
         <div className="bg-white/60 dark:bg-slate-800/60 p-3 rounded-xl border border-white/50 dark:border-slate-700/50 shadow-sm flex flex-col justify-center">
             <div className="flex items-center gap-1.5 text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">
                <Activity size={16} /> Rate (จริง)
             </div>
             <div className="text-3xl font-black leading-none mb-1 text-emerald-600 dark:text-emerald-400">
                {tonsPerManHour.toFixed(2)}
             </div>
             <div className="text-xs font-medium text-slate-400">ตัน/ชม.</div>
         </div>
         
         <div className="bg-white/60 dark:bg-slate-800/60 p-3 rounded-xl border border-white/50 dark:border-slate-700/50 shadow-sm flex flex-col justify-center text-right">
             <div className="flex items-center justify-end gap-1.5 text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">
                <Weight size={16} /> Productivity
             </div>
             <div className="text-3xl font-black leading-none mb-1 text-emerald-600 dark:text-emerald-400">
                {totalEff.toFixed(2)}
             </div>
             <div className="text-xs font-medium text-slate-400">ตัน/คน</div>
         </div>
      </div>
      
      <div className="absolute -right-6 -bottom-6 opacity-5 pointer-events-none">
          <TrendingUp size={120} className="text-emerald-500" />
      </div>
    </div>
  );
};

// Machine Comparison Chart Component
interface MachineChartItem {
  machine: string;
  pending: number;
  picked: number;
  dispatched: number;
  pendingWeight: number;
  totalWeight: number;
  weightPercent: number;
}

interface MachineComparisonCardProps {
  id: string;
  titlePrefix: string;
  data: MachineChartItem[];
  chartView: 'compare' | 'grid' | 'pending' | 'picked' | 'dispatched' | 'weightPercent';
  setChartView: (view: 'compare' | 'grid' | 'pending' | 'picked' | 'dispatched' | 'weightPercent') => void;
  isDarkMode: boolean;
  onOpenWithdrawalModal: () => void;
}

const MachineComparisonCard: React.FC<MachineComparisonCardProps> = ({
  id,
  titlePrefix,
  data,
  chartView,
  setChartView,
  isDarkMode,
  onOpenWithdrawalModal
}) => {
  const getCardTitle = () => {
    switch (chartView) {
      case 'compare': return `เปรียบเทียบรายเครื่องจักร ${titlePrefix}`;
      case 'grid': return `แยก 4 กราฟรายเครื่องจักร ${titlePrefix}`;
      case 'picked': return `ยอดเบิกรายเครื่องจักร ${titlePrefix}`;
      case 'dispatched': return `ยอดจ่ายรายเครื่องจักร ${titlePrefix}`;
      case 'pending': return `งานค้างรายเครื่องจักร ${titlePrefix}`;
      case 'weightPercent':
      default:
        return `เปอร์เซ็นต์น้ำหนักค้างจ่าย ${titlePrefix}`;
    }
  };

  const getCardIcon = () => {
    switch (chartView) {
      case 'compare': return <BarChart3 size={24} />;
      case 'grid': return <LayoutDashboard size={24} />;
      case 'picked': return <ListChecks size={24} />;
      case 'dispatched': return <Truck size={24} />;
      case 'pending': return <Factory size={24} />;
      case 'weightPercent':
      default:
        return <Percent size={24} />;
    }
  };

  return (
    <div id={id} className="w-full xl:col-span-1">
      <Card
        headerVertical={true}
        title={getCardTitle()}
        icon={getCardIcon()}
        extra={
          <>
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-inner flex-wrap gap-1">
              <button 
                onClick={() => setChartView('grid')} 
                className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase transition-all duration-300 ${chartView === 'grid' ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
              >
                แยก 4 กราฟ
              </button>
              <button 
                onClick={() => setChartView('compare')} 
                className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase transition-all duration-300 ${chartView === 'compare' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
              >
                เปรียบเทียบข้างกัน
              </button>
              <button 
                onClick={() => setChartView('weightPercent')} 
                className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase transition-all duration-300 ${chartView === 'weightPercent' ? 'bg-white dark:bg-slate-700 text-rose-500 dark:text-rose-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
              >
                น้ำหนักค้าง (%)
              </button>
              <button 
                onClick={() => setChartView('picked')} 
                className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase transition-all duration-300 ${chartView === 'picked' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
              >
                ยอดเบิก
              </button>
              <button 
                onClick={() => setChartView('dispatched')} 
                className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase transition-all duration-300 ${chartView === 'dispatched' ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
              >
                ยอดจ่าย
              </button>
              <button 
                onClick={() => setChartView('pending')} 
                className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase transition-all duration-300 ${chartView === 'pending' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
              >
                งานค้าง
              </button>
            </div>
            <button 
              onClick={onOpenWithdrawalModal} 
              className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-xl transition-all border border-indigo-100 dark:border-indigo-800 text-sm font-black uppercase tracking-wide active:scale-95 ml-1 sm:ml-2"
            >
              <ListChecks size={18} /> <span className="hidden lg:inline">สรุปรวม</span>
            </button>
          </>
        }
      >
        {/* VIEW 1: Grouped Bar Chart (เปรียบเทียบข้างกัน 4 แท่งในแต่ละเครื่องจักร) */}
        {chartView === 'compare' && (
          <div className="h-full w-full mt-4 min-h-[440px] flex-grow">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 15, right: 15, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="6 6" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                <XAxis 
                  dataKey="machine" 
                  interval={0} 
                  angle={-45} 
                  textAnchor="end" 
                  height={45} 
                  axisLine={false} 
                  tickLine={false} 
                  fontSize={11} 
                  fontWeight="700" 
                  tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} 
                  dy={4} 
                  dx={-2} 
                />
                <YAxis 
                  yAxisId="left" 
                  axisLine={false} 
                  tickLine={false} 
                  fontSize={11} 
                  fontWeight="bold" 
                  tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} 
                />
                <YAxis 
                  yAxisId="right" 
                  orientation="right" 
                  domain={[0, 100]} 
                  unit="%" 
                  axisLine={false} 
                  tickLine={false} 
                  fontSize={11} 
                  fontWeight="bold" 
                  tick={{ fill: '#f43f5e' }} 
                />
                <Tooltip 
                  cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 8 }} 
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: 'none', 
                    backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
                    color: isDarkMode ? '#f8fafc' : '#0f172a', 
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', 
                    padding: '12px', 
                    fontWeight: 'bold', 
                    fontSize: '13px' 
                  }}
                  formatter={(value: number, name: string, item: any) => {
                    if (name.includes('น้ำหนักค้าง')) {
                      const tons = (item.payload.pendingWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 });
                      return [`${tons} ตัน (${Number(value).toFixed(1)}%)`, 'น้ำหนักค้าง (%)'];
                    }
                    return [`${Number(value).toLocaleString()} แถบ`, name];
                  }}
                />
                <Legend 
                  iconType="circle" 
                  wrapperStyle={{ paddingTop: '15px', fontWeight: '800', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '0.05em' }} 
                />
                <Bar 
                  yAxisId="right" 
                  dataKey="weightPercent" 
                  name="น้ำหนักค้าง (%)" 
                  fill="url(#barGradientWeightPercentCompare)" 
                  radius={[4, 4, 0, 0]} 
                  maxBarSize={14}
                />
                <Bar 
                  yAxisId="left" 
                  dataKey="picked" 
                  name="ยอดเบิก (แถบ)" 
                  fill="url(#barGradientPickedCompare)" 
                  radius={[4, 4, 0, 0]} 
                  maxBarSize={14}
                />
                <Bar 
                  yAxisId="left" 
                  dataKey="dispatched" 
                  name="ยอดจ่าย (แถบ)" 
                  fill="url(#barGradientDispatchedCompare)" 
                  radius={[4, 4, 0, 0]} 
                  maxBarSize={14}
                />
                <Bar 
                  yAxisId="left" 
                  dataKey="pending" 
                  name="งานค้าง (แถบ)" 
                  fill="url(#barGradientPendingCompare)" 
                  radius={[4, 4, 0, 0]} 
                  maxBarSize={14}
                />
                <defs>
                  <linearGradient id="barGradientPendingCompare" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" /><stop offset="100%" stopColor="#818cf8" /></linearGradient>
                  <linearGradient id="barGradientPickedCompare" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" /><stop offset="100%" stopColor="#60a5fa" /></linearGradient>
                  <linearGradient id="barGradientDispatchedCompare" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#059669" /><stop offset="100%" stopColor="#34d399" /></linearGradient>
                  <linearGradient id="barGradientWeightPercentCompare" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f43f5e" /><stop offset="100%" stopColor="#fb7185" /></linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* VIEW 2: 2x2 Grid แยก 4 กราฟวางข้างกัน */}
        {chartView === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {/* กราฟ 1: น้ำหนักค้าง (%) */}
            <div className="bg-slate-50/60 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-center gap-2 mb-2">
                <span className="p-1.5 bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-lg"><Percent size={14} /></span>
                <span className="text-xs font-black text-slate-700 dark:text-slate-200">เปอร์เซ็นต์น้ำหนักค้างจ่าย (%)</span>
              </div>
              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 20, right: 5, left: -25, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                    <XAxis dataKey="machine" interval={0} angle={-45} textAnchor="end" height={38} axisLine={false} tickLine={false} fontSize={10} fontWeight="700" tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} dy={4} dx={-2} />
                    <YAxis axisLine={false} tickLine={false} fontSize={10} domain={[0, 100]} unit="%" tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} />
                    <Tooltip cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc' }} formatter={(val: number, name: string, item: any) => [`${(item.payload.pendingWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} ตัน (${Number(val).toFixed(1)}%)`, 'น้ำหนักค้าง']} />
                    <Bar dataKey="weightPercent" fill="#f43f5e" radius={[3, 3, 0, 0]} maxBarSize={22}>
                      <LabelList dataKey="weightPercent" position="top" content={(props: any) => {
                        const { x, y, width, value } = props;
                        if (!value || Number(value) === 0) return null;
                        return <text x={Number(x) + Number(width)/2} y={Number(y) - 5} fill="#f43f5e" textAnchor="middle" fontSize="9" fontWeight="bold">{`${Number(value).toFixed(0)}%`}</text>;
                      }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* กราฟ 2: ยอดเบิก */}
            <div className="bg-slate-50/60 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-center gap-2 mb-2">
                <span className="p-1.5 bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-lg"><ListChecks size={14} /></span>
                <span className="text-xs font-black text-slate-700 dark:text-slate-200">ยอดเบิกรายเครื่องจักร (แถบ)</span>
              </div>
              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 20, right: 5, left: -25, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                    <XAxis dataKey="machine" interval={0} angle={-45} textAnchor="end" height={38} axisLine={false} tickLine={false} fontSize={10} fontWeight="700" tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} dy={4} dx={-2} />
                    <YAxis axisLine={false} tickLine={false} fontSize={10} tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} />
                    <Tooltip cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc' }} formatter={(val: number) => [`${val.toLocaleString()} แถบ`, 'ยอดเบิก']} />
                    <Bar dataKey="picked" fill="#2563eb" radius={[3, 3, 0, 0]} maxBarSize={22}>
                      <LabelList dataKey="picked" position="top" formatter={(val: number) => val ? val.toLocaleString() : ''} style={{ fill: isDarkMode ? '#cbd5e1' : '#475569', fontSize: '9px', fontWeight: 800 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* กราฟ 3: ยอดจ่าย */}
            <div className="bg-slate-50/60 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-center gap-2 mb-2">
                <span className="p-1.5 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-lg"><Truck size={14} /></span>
                <span className="text-xs font-black text-slate-700 dark:text-slate-200">ยอดจ่ายรายเครื่องจักร (แถบ)</span>
              </div>
              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 20, right: 5, left: -25, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                    <XAxis dataKey="machine" interval={0} angle={-45} textAnchor="end" height={38} axisLine={false} tickLine={false} fontSize={10} fontWeight="700" tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} dy={4} dx={-2} />
                    <YAxis axisLine={false} tickLine={false} fontSize={10} tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} />
                    <Tooltip cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc' }} formatter={(val: number) => [`${val.toLocaleString()} แถบ`, 'ยอดจ่าย']} />
                    <Bar dataKey="dispatched" fill="#059669" radius={[3, 3, 0, 0]} maxBarSize={22}>
                      <LabelList dataKey="dispatched" position="top" formatter={(val: number) => val ? val.toLocaleString() : ''} style={{ fill: isDarkMode ? '#cbd5e1' : '#475569', fontSize: '9px', fontWeight: 800 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* กราฟ 4: งานค้าง */}
            <div className="bg-slate-50/60 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-center gap-2 mb-2">
                <span className="p-1.5 bg-indigo-100 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg"><Factory size={14} /></span>
                <span className="text-xs font-black text-slate-700 dark:text-slate-200">งานค้างรายเครื่องจักร (แถบ)</span>
              </div>
              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 20, right: 5, left: -25, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                    <XAxis dataKey="machine" interval={0} angle={-45} textAnchor="end" height={38} axisLine={false} tickLine={false} fontSize={10} fontWeight="700" tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} dy={4} dx={-2} />
                    <YAxis axisLine={false} tickLine={false} fontSize={10} tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} />
                    <Tooltip cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc' }} formatter={(val: number) => [`${val.toLocaleString()} แถบ`, 'งานค้าง']} />
                    <Bar dataKey="pending" fill="#6366f1" radius={[3, 3, 0, 0]} maxBarSize={22}>
                      <LabelList dataKey="pending" position="top" formatter={(val: number) => val ? val.toLocaleString() : ''} style={{ fill: isDarkMode ? '#cbd5e1' : '#475569', fontSize: '9px', fontWeight: 800 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: Single Metric View */}
        {chartView !== 'compare' && chartView !== 'grid' && (
          <div className="h-full w-full mt-4 min-h-[400px] flex-grow">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="6 6" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                <XAxis 
                  dataKey="machine" 
                  interval={0} 
                  angle={-45} 
                  textAnchor="end" 
                  height={45} 
                  axisLine={false} 
                  tickLine={false} 
                  fontSize={11} 
                  fontWeight="700" 
                  tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} 
                  dy={4} 
                  dx={-2} 
                />
                <YAxis axisLine={false} tickLine={false} fontSize={11} fontWeight="bold" tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} domain={chartView === 'weightPercent' ? [0, 100] : [0, 'auto']} />
                <Tooltip 
                  cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 8 }} 
                  contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', color: isDarkMode ? '#f8fafc' : '#0f172a', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px', fontWeight: 'bold', fontSize: '14px' }}
                  formatter={(value: number, name: string, item: any) => {
                    if (chartView === 'weightPercent') {
                      const tons = (item.payload.pendingWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 });
                      return [`${tons} ตัน (${value.toFixed(2)}%)`, 'น้ำหนักค้าง'];
                    }
                    const label = chartView === 'pending' ? 'งานค้าง (แถบ)' : chartView === 'picked' ? 'ยอดเบิก (แถบ)' : 'ยอดจ่าย (แถบ)';
                    return [value.toLocaleString(), label];
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontWeight: '800', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '0.1em' }} />
                <Bar 
                  dataKey={chartView === 'pending' ? 'pending' : chartView === 'picked' ? 'picked' : chartView === 'weightPercent' ? 'weightPercent' : 'dispatched'} 
                  name={chartView === 'pending' ? "งานค้าง (แถบ)" : chartView === 'picked' ? "ยอดเบิก (แถบ)" : chartView === 'weightPercent' ? "น้ำหนักค้าง (%)" : "ยอดจ่าย (แถบ)"} 
                  fill={chartView === 'pending' ? "url(#barGradientPendingSingle)" : chartView === 'picked' ? "url(#barGradientPickedSingle)" : chartView === 'weightPercent' ? "url(#barGradientWeightPercentSingle)" : "url(#barGradientDispatchedSingle)"} 
                  radius={[4, 4, 0, 0]} barSize={32}
                >
                   {chartView === 'weightPercent' ? (
                    <LabelList 
                      dataKey="weightPercent" 
                      position="top" 
                      content={(props: any) => {
                          const { x, y, width, value, index } = props;
                          const item = data[index];
                          const tons = item ? (item.pendingWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 }) : '0';
                          return (
                            <text 
                              x={Number(x) + Number(width) / 2} 
                              y={Number(y) - 20} 
                              fill={isDarkMode ? '#cbd5e1' : '#475569'} 
                              textAnchor="middle" 
                              fontSize="10" 
                              fontWeight="bold"
                            >
                              <tspan x={Number(x) + Number(width) / 2} dy="0">{`${tons}t`}</tspan>
                              <tspan x={Number(x) + Number(width) / 2} dy="1.2em">{`(${Number(value).toFixed(0)}%)`}</tspan>
                            </text>
                          );
                      }}
                    />
                  ) : (
                    <LabelList 
                      dataKey={chartView === 'pending' ? 'pending' : chartView === 'picked' ? 'picked' : 'dispatched'} 
                      position="top" 
                      formatter={(val: number) => val.toLocaleString()}
                      style={{ 
                        fill: isDarkMode ? '#cbd5e1' : '#475569', 
                        fontWeight: 800, 
                        fontSize: '11px' 
                      }}
                    />
                  )}
                </Bar>
                <defs>
                  <linearGradient id="barGradientPendingSingle" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#64748b" /><stop offset="100%" stopColor="#94a3b8" /></linearGradient>
                  <linearGradient id="barGradientPickedSingle" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" /><stop offset="100%" stopColor="#60a5fa" /></linearGradient>
                  <linearGradient id="barGradientDispatchedSingle" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#059669" /><stop offset="100%" stopColor="#34d399" /></linearGradient>
                  <linearGradient id="barGradientWeightPercentSingle" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f43f5e" /><stop offset="100%" stopColor="#fb7185" /></linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
};

export default function App() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('production');
  const [staffSubTab, setStaffSubTab] = useState<'sunday' | 'regular' | 'all'>('sunday');
  const [chartView, setChartView] = useState<'compare' | 'grid' | 'pending' | 'picked' | 'dispatched' | 'weightPercent'>('grid');
  const [isCapturing, setIsCapturing] = useState(false);

  // Verify in-memory Bearer session with backend and expire cleanly when shift token ends
  useEffect(() => {
    if (!authSession) return;
    let cancelled = false;
    const token = authSession.token;

    const verifySession = async () => {
      try {
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok && !cancelled) {
          setAuthSession(null);
        }
      } catch {
        // Keep current view on transient network hiccup; next verification or logout will handle it
      }
    };

    verifySession();
    const remainingMs = Math.max(0, authSession.expiresAt - Date.now());
    const expiryTimer = window.setTimeout(() => {
      if (!cancelled) {
        setAuthSession(null);
      }
    }, Math.min(remainingMs, 2147483647));

    return () => {
      cancelled = true;
      window.clearTimeout(expiryTimer);
    };
  }, [authSession]);

  const handleLogout = async () => {
    const token = authSession?.token;
    setAuthSession(null);
    setIsMobileOpen(false);
    setIsModalOpen(false);
    setIsWithdrawalModalOpen(false);
    setShowClearConfirm(false);
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Session cleared from memory regardless of network error
      }
    }
  };
  
  // Data State - Separate for Dashboard and Sunday OT
  const [dashboardData, setDashboardData] = useState<ProductionData[]>(mockProductionData);
  const [sundayData, setSundayData] = useState<ProductionData[]>(mockSundayProductionData);

  // Alias data to dashboardData for the main Dashboard
  const data = dashboardData;
  const setData = setDashboardData;

  const [staffData, setStaffData] = useState<StaffData[]>(mockStaffData);

  // Filters
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedMachine, setSelectedMachine] = useState<string>('all');
  const [selectedShift, setSelectedShift] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('pendingQty');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  
  // UI State
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isWithdrawalModalOpen, setIsWithdrawalModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [importTarget, setImportTarget] = useState<'dashboard' | 'sunday'>('dashboard');
  const [clearTarget, setClearTarget] = useState<'dashboard' | 'sunday'>('dashboard');

  // Staff Management State
  const [newStaffNormalHeadcount, setNewStaffNormalHeadcount] = useState<number>(0);
  const [newStaffOtHeadcount, setNewStaffOtHeadcount] = useState<number>(0);
  const [newStaffShift, setNewStaffShift] = useState<'เช้า' | 'ดึก'>('เช้า');

  const statsRef = useRef<HTMLDivElement>(null);
  const dashboardRef = useRef<HTMLDivElement>(null);
  const chartsRef = useRef<HTMLDivElement>(null);
  


  const today = useMemo(() => {
    return new Date().toLocaleDateString('th-TH', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, []);

  const parseThaiDateAndShift = (rawStr: string) => {
    const months: Record<string, string> = {
      'ม.ค.': '01', 'ก.พ.': '02', 'มี.ค.': '03', 'เม.ย.': '04', 'พ.ค.': '05', 'มิ.ย.': '06',
      'ก.ค.': '07', 'ส.ค.': '08', 'ก.ย.': '09', 'ต.ค.': '10', 'พ.ย.': '11', 'ธ.ค.': '12'
    };
    
    // Try Thai Format first: 28 ม.ค. 69
    const regex = /(\d+)\s+([ก-ฮ.]+)\s+(\d+)/;
    const match = rawStr.match(regex);
    const shiftRegex = /กะ\s*(\d+)/;
    const shiftMatch = rawStr.match(shiftRegex);
    const shiftNum = shiftMatch ? shiftMatch[1] : '1';

    if (match) {
      const day = match[1].padStart(2, '0');
      const monthStr = match[2];
      const year = match[3];
      const month = months[monthStr] || '01';
      let fullYear = year;
      if (year.length === 2) {
        const yNum = parseInt(year);
        fullYear = yNum > 60 ? `25${year}` : `20${year}`;
      }
      return {
        date: `${fullYear}-${month}-${day}`,
        shift: (shiftNum === '2' ? 'ดึก' : 'เช้า') as 'เช้า' | 'ดึก'
      };
    }

    // Try Slash Format: 28/01/2026
    const slashMatch = rawStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (slashMatch) {
       const day = slashMatch[1].padStart(2, '0');
       const month = slashMatch[2].padStart(2, '0');
       const year = slashMatch[3].length === 2 ? `20${slashMatch[3]}` : slashMatch[3];
       return { date: `${year}-${month}-${day}`, shift: (shiftNum === '2' ? 'ดึก' : 'เช้า') as 'เช้า' | 'ดึก' };
    }

    // Try ISO Format or fallback
    if (rawStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return { date: rawStr, shift: (shiftNum === '2' ? 'ดึก' : 'เช้า') as 'เช้า' | 'ดึก' };
    }

    return { date: rawStr, shift: 'เช้า' as 'เช้า' | 'ดึก' };
  };

  const formatDisplayDate = (isoDate: string) => {
    if (!isoDate || !isoDate.includes('-')) return isoDate;
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    const [year, month, day] = parts;
    const shortYear = year.length === 4 ? year.substring(2) : year;
    return `${day}-${month}-${shortYear}`;
  };

  const cleanNum = (val: string) => {
    if (!val || val.trim() === '-' || val.trim() === '') return 0;
    return parseFloat(val.replace(/,/g, '')) || 0;
  };

  const handleImportData = () => {
    try {
      const rows = pasteText.split('\n');
      const newData: ProductionData[] = [];
      
      // Determine if text comes from the 16-column format (Sunday OT with only morning shift)
      let is16ColHeader = false;
      for (const r of rows) {
        if (r.includes('จำนวนจ่าย/แถบ กะเช้า') && (r.includes('น้ำหนักจ่าย/KG กะเช้า') || r.includes('จ่ายแล้วยกมา'))) {
          if (!r.includes('กะดึก') && !r.includes('จำนวนจ่าย/แถบ กะดึก')) {
            is16ColHeader = true;
            break;
          }
        }
      }

      rows.forEach((row, index) => {
        const cols = row.split('\t').map(c => c.trim());
        // Simple validation: must have enough columns and not be header
        if (cols.length < 5 || cols[0] === 'เครื่องจักร' || cols[1] === 'วันที่ผลิต') return;
        
        const dateInfo = parseThaiDateAndShift(cols[1]);
        const pickedQty = cleanNum(cols[6]);
        const pickedWeight = cleanNum(cols[7]);

        let dispatchedQty = 0;
        let dispatchedWeight = 0;
        let morningQty = 0;
        let nightQty = 0;
        let morningWeight = 0;
        let nightWeight = 0;
        let pendingQty = 0;
        let pendingWeight = 0;
        let alreadyDispatchedQty = 0;
        let calculatedAlreadyDispatchedWeight = 0;
        let status = '-';

        // 16-column format detection (Sunday OT sheet without night columns)
        // Col 8: ยอดจ่ายรวม แถบ, Col 9: ยอดจ่ายรวม KG, Col 10: จ่ายเช้า แถบ, Col 11: จ่ายเช้า KG
        // Col 12: ค้างจ่าย แถบ, Col 13: ค้างจ่าย KG, Col 14: จ่ายแล้วยกมา แถบ, Col 15: หมายเหตุ
        const is16ColRow = is16ColHeader || importTarget === 'sunday' || cols.length <= 16 || (cleanNum(cols[11]) > 500 && cleanNum(cols[10]) <= 100);

        if (is16ColRow) {
          const totalDispQty = cleanNum(cols[8]);
          const totalDispWeight = cleanNum(cols[9]);
          morningQty = cleanNum(cols[10]);
          morningWeight = cleanNum(cols[11]);
          nightQty = 0;
          nightWeight = 0;
          pendingQty = cleanNum(cols[12]);
          pendingWeight = cleanNum(cols[13]);
          alreadyDispatchedQty = cleanNum(cols[14]);

          if (totalDispWeight > 0) {
            calculatedAlreadyDispatchedWeight = Math.max(0, totalDispWeight - morningWeight);
            dispatchedWeight = totalDispWeight;
          } else {
            const avgW = pickedQty > 0 ? pickedWeight / pickedQty : (pendingQty > 0 ? pendingWeight / pendingQty : 0);
            calculatedAlreadyDispatchedWeight = alreadyDispatchedQty * avgW;
            dispatchedWeight = morningWeight + calculatedAlreadyDispatchedWeight;
          }

          if (totalDispQty > 0) {
            dispatchedQty = totalDispQty;
          } else {
            dispatchedQty = morningQty + alreadyDispatchedQty;
          }

          status = cols[15] || cols[cols.length - 1] || '-';
        } else {
          // Standard 18-column format (Dashboard full shift layout)
          const totalWeight = cleanNum(cols[9]);
          morningQty = cleanNum(cols[10]);
          nightQty = cleanNum(cols[11]);
          dispatchedQty = morningQty + nightQty;
          morningWeight = cleanNum(cols[12]);
          nightWeight = cleanNum(cols[13]);
          dispatchedWeight = morningWeight + nightWeight;
          pendingQty = cleanNum(cols[14]);
          pendingWeight = cleanNum(cols[15]);
          alreadyDispatchedQty = cleanNum(cols[16]);
          
          if (totalWeight > 0) {
            calculatedAlreadyDispatchedWeight = Math.max(0, totalWeight - dispatchedWeight);
          } else {
            let avgWeight = 0;
            if (pickedQty > 0 && pickedWeight > 0) {
              avgWeight = pickedWeight / pickedQty;
            } else if (pendingQty > 0 && pendingWeight > 0) {
              avgWeight = pendingWeight / pendingQty;
            } else if (dispatchedQty > 0 && dispatchedWeight > 0) {
              avgWeight = dispatchedWeight / dispatchedQty;
            }
            calculatedAlreadyDispatchedWeight = alreadyDispatchedQty * avgWeight;
          }

          status = cols[17] || cols[cols.length - 1] || '-';
        }

        newData.push({
          id: `imported-${importTarget}-${index}-${Date.now()}`,
          machine: cols[0],
          date: dateInfo.date,
          shift: importTarget === 'sunday' ? 'เช้า' : dateInfo.shift,
          orderNo: cols[2],
          manufacturer: cols[3],
          thickness: cleanNum(cols[4]),
          width: cleanNum(cols[5]),
          pickedQty: pickedQty,
          pickedWeight: pickedWeight,
          dispatchedQty: dispatchedQty,
          dispatchedWeight: dispatchedWeight,
          morningQty: morningQty,
          nightQty: nightQty,
          morningWeight: morningWeight,
          nightWeight: nightWeight,
          alreadyDispatchedQty: alreadyDispatchedQty,
          alreadyDispatchedWeight: calculatedAlreadyDispatchedWeight,
          pendingQty: pendingQty,
          pendingWeight: pendingWeight,
          status: status,
          isComplete: pendingQty === 0
        });
      });
      
      if (newData.length > 0) {
        if (importTarget === 'sunday') {
          setSundayData(newData);
        } else {
          setDashboardData(newData);
          setExpandedRows(new Set());
          setChartView('grid');
        }
        setIsModalOpen(false);
        setPasteText('');
      } else {
        alert('ไม่พบข้อมูลที่ตรงกับรูปแบบ กรุณาลองคัดลอกข้อมูลจาก Excel แล้ววางใหม่อีกครั้ง');
      }
    } catch (e) {
      console.error(e);
      alert('เกิดข้อผิดพลาดในการประมวลผลข้อมูล');
    }
  };

  const handleClearData = () => {
    if (clearTarget === 'sunday') {
      setSundayData([]);
    } else {
      setDashboardData([]);
      setExpandedRows(new Set());
      setChartView('grid');
    }
    setShowClearConfirm(false);
  };

  const handleDeleteRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setData(prev => prev.filter(item => item.id !== id));
  };

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCapture = async (ref: React.RefObject<HTMLDivElement | null>, fileName: string) => { 
    if (ref.current && !isCapturing) {
      try {
        setIsCapturing(true);
        const tableSection = document.getElementById('table-section');
        
        // Save original table display
        const origTableDisplay = tableSection ? tableSection.style.display : '';

        // Hide table section below charts so the capture covers from "สรุปงานย้ายฟิล์ม" to the CF & TM machine charts
        if (tableSection) tableSection.style.display = 'none';

        // Wait a tick for styles to apply
        await new Promise(resolve => setTimeout(resolve, 120));

        const bgColor = isDarkMode ? '#020617' : '#f8fafc';
        const canvas = await html2canvas(ref.current, {
          backgroundColor: bgColor,
          scale: 2,
          useCORS: true,
          logging: false
        });

        // Restore original table display
        if (tableSection) tableSection.style.display = origTableDisplay;

        const link = document.createElement('a');
        link.download = `${fileName}-${new Date().toISOString().split('T')[0]}.png`;
        link.href = canvas.toDataURL();
        link.click();
      } catch (error) {
        console.error("Screenshot failed", error);
        alert("เกิดข้อผิดพลาดในการบันทึกภาพ");
      } finally {
        const tableSection = document.getElementById('table-section');
        if (tableSection && tableSection.style.display === 'none') {
          tableSection.style.display = '';
        }
        setIsCapturing(false);
      }
    }
  };

  // Staff Management Functions
  const handleAddStaff = (
    shiftOrObj?: 'เช้า' | 'ดึก' | { shift: 'เช้า' | 'ดึก'; normalHeadcount: number; otHeadcount: number; ot1Headcount?: number; ot2Headcount?: number; ot3Headcount?: number; ot4Headcount?: number; ot5Headcount?: number; ot6Headcount?: number; date: string },
    normalCount?: number,
    otCount?: number,
    customDate?: string,
    ot3Count?: number,
    ot4Count?: number
  ) => {
    let sShift: 'เช้า' | 'ดึก' = newStaffShift;
    let sNormal = newStaffNormalHeadcount;
    let sOt = newStaffOtHeadcount;
    let sOt1: number | undefined = undefined;
    let sOt2: number | undefined = undefined;
    let sOt3: number | undefined = undefined;
    let sOt4: number | undefined = undefined;
    let sOt5: number | undefined = undefined;
    let sOt6: number | undefined = undefined;
    let sDate = selectedDate || new Date().toISOString().split('T')[0];

    if (typeof shiftOrObj === 'object' && shiftOrObj !== null) {
      sShift = shiftOrObj.shift;
      sNormal = shiftOrObj.normalHeadcount;
      sOt = shiftOrObj.otHeadcount;
      sOt1 = shiftOrObj.ot1Headcount;
      sOt2 = shiftOrObj.ot2Headcount;
      sOt3 = shiftOrObj.ot3Headcount;
      sOt4 = shiftOrObj.ot4Headcount;
      sOt5 = shiftOrObj.ot5Headcount;
      sOt6 = shiftOrObj.ot6Headcount;
      sDate = shiftOrObj.date;
    } else if (typeof shiftOrObj === 'string') {
      sShift = shiftOrObj;
      if (normalCount !== undefined) sNormal = normalCount;
      if (otCount !== undefined) sOt = otCount;
      if (customDate) sDate = customDate;
      if (ot3Count !== undefined) sOt3 = ot3Count;
      if (ot4Count !== undefined) sOt4 = ot4Count;
    }

    if (
      sNormal <= 0 &&
      sOt <= 0 &&
      (sOt1 === undefined || sOt1 <= 0) &&
      (sOt2 === undefined || sOt2 <= 0) &&
      (sOt3 === undefined || sOt3 <= 0) &&
      (sOt4 === undefined || sOt4 <= 0) &&
      (sOt5 === undefined || sOt5 <= 0) &&
      (sOt6 === undefined || sOt6 <= 0)
    ) return;

    const sunday = isSunday(sDate);
    const newStaff: StaffData = {
      id: `staff-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      normalHeadcount: sNormal,
      otHeadcount: sunday ? (sOt4 !== undefined ? sOt4 : sOt) : (sOt3 !== undefined ? sOt3 : sOt),
      ot1Headcount: sOt1,
      ot2Headcount: sOt2,
      ot3Headcount: sOt3,
      ot4Headcount: sOt4 !== undefined ? sOt4 : (sunday ? sOt : 0),
      ot5Headcount: sOt5,
      ot6Headcount: sOt6,
      date: sDate,
      shift: sShift
    };

    setStaffData(prev => [...prev, newStaff]);
    setNewStaffNormalHeadcount(0);
    setNewStaffOtHeadcount(0);
  };

  const handleDeleteStaff = (id: string) => {
      setStaffData(prev => prev.filter(s => s.id !== id));
  };

  const handleUpdateNormalHeadcount = (id: string, count: number) => {
      if (count < 0) return;
      setStaffData(prev => prev.map(s => s.id === id ? { ...s, normalHeadcount: count } : s));
  };

  const handleUpdateOtHeadcount = (id: string, count: number) => {
      if (count < 0) return;
      setStaffData(prev => prev.map(s => s.id === id ? { ...s, otHeadcount: count, ot4Headcount: count } : s));
  };

  const handleUpdateOt1Headcount = (id: string, count: number) => {
      if (count < 0) return;
      setStaffData(prev => prev.map(s => s.id === id ? { ...s, ot1Headcount: count } : s));
  };

  const handleUpdateOt2Headcount = (id: string, count: number) => {
      if (count < 0) return;
      setStaffData(prev => prev.map(s => s.id === id ? { ...s, ot2Headcount: count } : s));
  };

  const handleUpdateOt3Headcount = (id: string, count: number) => {
      if (count < 0) return;
      setStaffData(prev => prev.map(s => s.id === id ? { ...s, ot3Headcount: count } : s));
  };

  const handleUpdateOt4Headcount = (id: string, count: number) => {
      if (count < 0) return;
      setStaffData(prev => prev.map(s => {
          if (s.id !== id) return s;
          return isSunday(s.date)
              ? { ...s, otHeadcount: count, ot4Headcount: count }
              : { ...s, ot4Headcount: count };
      }));
  };

  const handleUpdateOt5Headcount = (id: string, count: number) => {
      if (count < 0) return;
      setStaffData(prev => prev.map(s => s.id === id ? { ...s, ot5Headcount: count } : s));
  };

  const handleUpdateOt6Headcount = (id: string, count: number) => {
      if (count < 0) return;
      setStaffData(prev => prev.map(s => s.id === id ? { ...s, ot6Headcount: count } : s));
  };

  const handleSwapShift = (id: string) => {
      setStaffData(prev => prev.map(s => {
          if (s.id === id) {
              return { ...s, shift: s.shift === 'เช้า' ? 'ดึก' : 'เช้า' };
          }
          return s;
      }));
  };

  const handleUpdateRegularShiftHeadcount = (
    shift: 'เช้า' | 'ดึก',
    normal: number,
    ot1: number,
    ot2: number,
    ot3: number,
    ot4: number,
    ot5: number,
    ot6: number
  ) => {
    setStaffData(prev => {
      const sundayStaff = prev.filter(s => isSunday(s.date));
      const otherRegular = prev.filter(s => !isSunday(s.date) && s.shift !== shift);
      const existingShift = prev.find(s => !isSunday(s.date) && s.shift === shift);

      const updatedItem: StaffData = {
        id: existingShift?.id || (shift === 'เช้า' ? 'reg-morning' : 'reg-night'),
        date: existingShift?.date || '2026-01-26',
        shift: shift,
        normalHeadcount: Math.max(0, normal),
        otHeadcount: Math.max(0, ot3),
        ot1Headcount: Math.max(0, ot1),
        ot2Headcount: Math.max(0, ot2),
        ot3Headcount: Math.max(0, ot3),
        ot4Headcount: Math.max(0, ot4),
        ot5Headcount: Math.max(0, ot5),
        ot6Headcount: Math.max(0, ot6)
      };

      return [...sundayStaff, ...otherRegular, updatedItem];
    });
  };


  // Calculation for Efficiency based on Real Staff Data (ยึดจากวันทำงานปกติ จ.-ส. โดยไม่นำ OT วันอาทิตย์มารวม)
  const getStaffStats = (shift: 'เช้า' | 'ดึก' | 'total') => {
      const filteredStaff = staffData.filter(s => {
          const matchDate = selectedDate !== '' ? s.date === selectedDate : !isSunday(s.date);
          const matchShift = shift === 'total' || s.shift === shift;
          return matchDate && matchShift;
      });

      const normalCount = filteredStaff.reduce((sum, s) => sum + s.normalHeadcount, 0);
      const ot1Count = filteredStaff.reduce((sum, s) => sum + (s.ot1Headcount ?? 0), 0);
      const ot2Count = filteredStaff.reduce((sum, s) => sum + (s.ot2Headcount ?? 0), 0);
      const ot3Count = filteredStaff.reduce((sum, s) => sum + (s.ot3Headcount ?? (isSunday(s.date) ? 0 : (s.otHeadcount ?? 0))), 0);
      const ot4Count = filteredStaff.reduce((sum, s) => sum + (s.ot4Headcount ?? (isSunday(s.date) ? (s.otHeadcount ?? 0) : 0)), 0);
      const ot5Count = filteredStaff.reduce((sum, s) => sum + (s.ot5Headcount ?? 0), 0);
      const ot6Count = filteredStaff.reduce((sum, s) => sum + (s.ot6Headcount ?? 0), 0);
      const otCount = ot1Count + ot2Count + ot3Count + ot4Count + ot5Count + ot6Count;
      const otBreakdown: OtBreakdownItem[] = [
          { hours: 1, count: ot1Count },
          { hours: 2, count: ot2Count },
          { hours: 3, count: ot3Count },
          { hours: 4, count: ot4Count },
          { hours: 5, count: ot5Count },
          { hours: 6, count: ot6Count },
      ];
      const count = filteredStaff.reduce((sum, s) => {
        const sOt3 = s.ot3Headcount ?? (isSunday(s.date) ? 0 : (s.otHeadcount ?? 0));
        const sOt4 = s.ot4Headcount ?? (isSunday(s.date) ? (s.otHeadcount ?? 0) : 0);
        const maxOtTier = Math.max(s.ot1Headcount ?? 0, s.ot2Headcount ?? 0, sOt3, sOt4, s.ot5Headcount ?? 0, s.ot6Headcount ?? 0);
        return sum + (s.normalHeadcount > 0 ? s.normalHeadcount : maxOtTier);
      }, 0);
      const totalNormal = normalCount * 8;
      const totalOt = (ot1Count * 1) + (ot2Count * 2) + (ot3Count * 3) + (ot4Count * 4) + (ot5Count * 5) + (ot6Count * 6);
      const totalManHours = totalNormal + totalOt;

      return { count, normalCount, otCount, ot1Count, ot2Count, ot3Count, ot4Count, ot5Count, ot6Count, otBreakdown, totalNormal, totalOt, totalManHours };
  };

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const matchDate = selectedDate === '' || item.date === selectedDate;
      const matchMachine = selectedMachine === 'all' || item.machine === selectedMachine;
      const matchShift = selectedShift === 'all' || item.shift === selectedShift;
      const matchStatus = selectedStatus === 'all' || item.status === selectedStatus;
      return matchDate && matchMachine && matchShift && matchStatus;
    });
  }, [data, selectedDate, selectedMachine, selectedShift, selectedStatus]);

  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      if (a.machine !== b.machine) {
        return a.machine.localeCompare(b.machine);
      }
      const valA = a[sortField];
      const valB = b[sortField];
      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortDirection === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
    });
  }, [filteredData, sortField, sortDirection]);

  // Grouping and Totals
  const groupedData = useMemo(() => {
    const groups: Record<string, ProductionData[]> = {};
    sortedData.forEach(item => {
      if (!groups[item.machine]) groups[item.machine] = [];
      groups[item.machine].push(item);
    });
    return groups;
  }, [sortedData]);

  const totals = useMemo(() => {
    return filteredData.reduce(
      (acc, curr) => {
        acc.pending += curr.pendingQty;
        acc.weight += curr.pendingWeight;
        acc.dispatched += curr.dispatchedQty;
        acc.dispatchedWeight += curr.dispatchedWeight;
        acc.picked += curr.pickedQty;
        acc.pickedWeight += curr.pickedWeight;
        acc.alreadyDispatched += curr.alreadyDispatchedQty;
        acc.alreadyDispatchedWeight += curr.alreadyDispatchedWeight;
        
        acc.morningDispQty += curr.morningQty;
        acc.morningDispWeight += curr.morningWeight;
        acc.nightDispQty += curr.nightQty;
        acc.nightDispWeight += curr.nightWeight;

        if (curr.shift === 'เช้า') {
            acc.morningPendingQty += curr.pendingQty;
        } else {
            acc.nightPendingQty += curr.pendingQty;
        }

        if (curr.isComplete) {
            acc.completedOrders += 1;
            if (curr.shift === 'เช้า') acc.morningCompleted += 1;
            else acc.nightCompleted += 1;
        } else {
            acc.pendingOrders += 1;
            if (curr.shift === 'เช้า') {
                acc.morningPending += 1;
            } else {
                acc.nightPending += 1;
            }
        }

        return acc;
      },
      { 
          pending: 0, weight: 0, dispatched: 0, dispatchedWeight: 0, 
          picked: 0, pickedWeight: 0, alreadyDispatched: 0, alreadyDispatchedWeight: 0,
          morningDispQty: 0, morningDispWeight: 0, nightDispQty: 0, nightDispWeight: 0,
          completedOrders: 0, pendingOrders: 0,
          morningCompleted: 0, nightCompleted: 0,
          morningPending: 0, nightPending: 0,
          morningPendingQty: 0, nightPendingQty: 0
      }
    );
  }, [filteredData]);

  // Chart Data preparation ...
  const completionChartData = useMemo(() => {
    const totalWeight = totals.weight + totals.dispatchedWeight + totals.alreadyDispatchedWeight;
    const totalQty = totals.pending + totals.dispatched + totals.alreadyDispatched;
    const totalOrders = totals.pendingOrders + totals.completedOrders;

    const weightDone = totals.dispatchedWeight + totals.alreadyDispatchedWeight;
    const weightPending = totals.weight;
    
    const qtyDone = totals.dispatched + totals.alreadyDispatched;
    const qtyPending = totals.pending;

    const orderDone = totals.completedOrders;
    const orderPending = totals.pendingOrders;

    return [
      { 
        name: 'น้ำหนัก', 
        donePct: totalWeight > 0 ? (weightDone / totalWeight) * 100 : 0, 
        pendingPct: totalWeight > 0 ? (weightPending / totalWeight) * 100 : 0,
        doneVal: weightDone / 1000,
        pendingVal: weightPending / 1000,
        unit: 'ตัน'
      },
      { 
        name: 'จำนวน', 
        donePct: totalQty > 0 ? (qtyDone / totalQty) * 100 : 0, 
        pendingPct: totalQty > 0 ? (qtyPending / totalQty) * 100 : 0,
        doneVal: qtyDone,
        pendingVal: qtyPending,
        unit: 'แถบ'
      },
      { 
        name: 'ใบสั่ง', 
        donePct: totalOrders > 0 ? (orderDone / totalOrders) * 100 : 0, 
        pendingPct: totalOrders > 0 ? (orderPending / totalOrders) * 100 : 0,
        doneVal: orderDone,
        pendingVal: orderPending,
        unit: 'ใบ'
      }
    ];
  }, [totals]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const machines = useMemo(() => Array.from(new Set(data.map(d => d.machine))).sort(), [data]);
  const statuses = useMemo(() => Array.from(new Set(data.map(d => d.status))).sort(), [data]);
  const dates = useMemo(() => Array.from(new Set(data.map(d => d.date))).sort(), [data]);

  const machineChartData = useMemo(() => {
      // ... (existing chart data logic)
      const map = new Map();
      filteredData.forEach(item => {
        const current = map.get(item.machine) || { 
            machine: item.machine, 
            pending: 0, picked: 0, dispatched: 0,
            pendingWeight: 0, totalWeight: 0
        };
        current.pending += item.pendingQty;
        current.picked += item.pickedQty;
        current.dispatched += (item.dispatchedQty + item.alreadyDispatchedQty); 
        current.pendingWeight += item.pendingWeight;
        current.totalWeight += (item.pendingWeight + item.pickedWeight + item.dispatchedWeight + item.alreadyDispatchedWeight);
        map.set(item.machine, current);
      });
      
      return Array.from(map.values()).map(item => ({
          ...item,
          weightPercent: item.totalWeight > 0 ? (item.pendingWeight / item.totalWeight) * 100 : 0
      })).sort((a, b) => a.machine.localeCompare(b.machine));
  }, [filteredData]);

  const isCfOrTm1To4 = (machineName: string) => {
    const name = (machineName || '').toUpperCase().trim();
    if (name.startsWith('CF')) return true;
    if (/^TM0?[1-4]$/i.test(name)) return true;
    return false;
  };

  const machineChartDataCF = useMemo(() => {
    return machineChartData.filter(item => isCfOrTm1To4(item.machine));
  }, [machineChartData]);

  const machineChartDataTM = useMemo(() => {
    return machineChartData.filter(item => !isCfOrTm1To4(item.machine) && item.machine.toUpperCase().startsWith('TM'));
  }, [machineChartData]);

  const withdrawalSummaryData = useMemo(() => {
    const map = new Map();
    filteredData.forEach(item => {
      const current = map.get(item.machine) || { machine: item.machine, picked: 0, weight: 0 };
      current.picked += item.pickedQty;
      current.weight += item.pickedWeight;
      map.set(item.machine, current);
    });
    return Array.from(map.values()).sort((a, b) => a.machine.localeCompare(b.machine));
  }, [filteredData]);

  const shiftChartData = useMemo(() => {
    const morningCount = filteredData.filter(d => d.morningQty > 0 || d.shift === 'เช้า').length;
    const nightCount = filteredData.filter(d => d.nightQty > 0 || d.shift === 'ดึก').length;
    const total = (morningCount || 0) + (nightCount || 0);
    
    return [
      { name: 'กะเช้า', value: morningCount || 0, color: '#3b82f6', percentage: total > 0 ? ((morningCount / total) * 100).toFixed(1) : '0' },
      { name: 'กะดึก', value: nightCount || 0, color: '#475569', percentage: total > 0 ? ((nightCount / total) * 100).toFixed(1) : '0' }
    ];
  }, [filteredData]);

  // Real-time Staff Stats Calculation
  const morningStats = getStaffStats('เช้า');
  const nightStats = getStaffStats('ดึก');
  const totalStats = getStaffStats('total');

  if (!authSession) {
    return (
      <LoginView
        onLoginSuccess={(session) => {
          setAuthSession(session);
          setActiveTab('production');
        }}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
      />
    );
  }

  return (
    <div className={`${isDarkMode ? 'dark' : ''} min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors duration-500`}>
      {/* App Sidebar with all menus */}
      <Sidebar 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        staffSubTab={staffSubTab}
        setStaffSubTab={setStaffSubTab}
        staffData={staffData}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        today={today}
        dashboardCount={dashboardData.length}
        sundayCount={sundayData.length}
        staffCount={totalStats.count}
        onOpenImportModal={(target) => {
          setImportTarget(target);
          setIsModalOpen(true);
        }}
        onClearData={(target) => {
          setClearTarget(target);
          setShowClearConfirm(true);
        }}
        onOpenWithdrawalModal={() => setIsWithdrawalModalOpen(true)}
        onCaptureDashboard={() => handleCapture(dashboardRef, 'production-dashboard')}
        currentUser={authSession.user.username}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
        isCollapsed ? 'lg:pl-20' : 'lg:pl-72'
      }`}>
        {/* Top Navbar */}
        <header className="bg-slate-900 dark:bg-slate-950 text-white shadow-md sticky top-0 z-30 border-b border-slate-800">
          <div className="max-w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                id="sidebar-open-mobile-btn"
                onClick={() => setIsMobileOpen(true)}
                className="p-2 -ml-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 lg:hidden cursor-pointer"
                title="เปิดเมนูแถบข้าง"
              >
                <Menu size={22} />
              </button>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-black tracking-tight text-white uppercase">
                    {activeTab === 'production' && 'วันทำงานปกติ (จ.-ส.) - ภาพรวมงานผลิต'}
                    {activeTab === 'sunday_ot' && 'OT วันอาทิตย์ (Sunday OT)'}
                    {activeTab === 'staff' && (
                      staffSubTab === 'sunday' 
                        ? 'ระบบจัดการพนักงาน OT วันอาทิตย์' 
                        : staffSubTab === 'regular'
                        ? 'ระบบจัดการพนักงาน วันทำงานปกติ (จ.-ส.)'
                        : 'จัดการพนักงาน (OT) & กำลังพล'
                    )}
                  </h1>
                  {activeTab === 'production' && (
                    <span className="hidden sm:inline-flex text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {filteredData.length} รายการ
                    </span>
                  )}
                  {activeTab === 'sunday_ot' && (
                    <span className="hidden sm:inline-flex text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {sundayData.length} รายการ
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 font-medium hidden md:block">
                  {activeTab === 'production' && 'ติดตามยอดเบิก จ่าย งานค้าง และประสิทธิภาพแรงงาน'}
                  {activeTab === 'sunday_ot' && 'รายงานการย้ายฟิล์มเฉพาะกะเช้าวันอาทิตย์'}
                  {activeTab === 'staff' && 'บันทึกจำนวนคนและชั่วโมง OT เพื่อคำนวณ Man-Hours'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden xl:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700/60 text-xs font-bold text-slate-300">
                <Calendar size={14} className="text-indigo-400" />
                <span>{today}</span>
              </div>

              {activeTab === 'production' && (
                <button 
                  onClick={() => handleCapture(dashboardRef, 'production-dashboard')} 
                  disabled={isCapturing}
                  className={`hidden sm:flex items-center gap-1.5 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all cursor-pointer text-xs font-bold ${isCapturing ? 'opacity-50 cursor-wait' : ''}`} 
                  title="บันทึกภาพหน้าจอ (สรุปงานย้ายฟิล์ม ถึง กราฟรายเครื่องจักร)"
                >
                  <Camera size={16} className={isCapturing ? 'animate-spin' : ''} />
                  <span className="hidden md:inline">{isCapturing ? 'กำลังบันทึก...' : 'ถ่ายภาพ'}</span>
                </button>
              )}

              <button 
                onClick={() => setIsDarkMode(!isDarkMode)} 
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all flex items-center gap-2 cursor-pointer"
                title={isDarkMode ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
              >
                {isDarkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
              </button>

              <button 
                onClick={() => {
                  setImportTarget(activeTab === 'sunday_ot' ? 'sunday' : 'dashboard');
                  setIsModalOpen(true);
                }} 
                className={`${
                  activeTab === 'sunday_ot'
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/25'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-emerald-500/20'
                } px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shadow-md cursor-pointer`}
              >
                <ClipboardPaste size={16} /> 
                <span className="hidden xs:inline">
                  {activeTab === 'sunday_ot' ? 'วางข้อมูล OT อาทิตย์' : 'วางข้อมูล Dashboard'}
                </span>
                <span className="xs:hidden">วาง Excel</span>
              </button>

              <button
                id="header-logout-btn"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-600/90 text-slate-300 hover:text-white border border-slate-700 hover:border-rose-500 transition-all text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                title={`ออกจากระบบ (${authSession.user.username})`}
              >
                <LogOut size={16} />
                <span className="hidden md:inline">ออกจากระบบ</span>
              </button>
            </div>
          </div>
        </header>

      <main className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-8 pb-16 transition-all duration-300 w-full">
        {/* Filters Section (Global for Production and Staff tabs) */}
        {activeTab !== 'sunday_ot' && (
        <section className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 transition-all duration-300">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4 w-full lg:w-auto">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl shadow-sm shrink-0">
                <Filter size={24} strokeWidth={2} />
              </div>
              <div className="flex flex-col">
                <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 tracking-tight">ตัวกรองข้อมูล</h3>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                   {activeTab === 'production' ? `แสดง ${filteredData.length} รายการผลิต` : `จัดการข้อมูลพนักงาน วันที่: ${selectedDate ? formatDisplayDate(selectedDate) : 'ทั้งหมด'}`}
                </span>
              </div>
            </div>

            <div className="w-full lg:flex-1 grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="relative group">
                    <div className="absolute top-2 left-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pointer-events-none">
                        วันที่
                    </div>
                    <select 
                        value={selectedDate} 
                        onChange={(e) => setSelectedDate(e.target.value)} 
                        className="w-full appearance-none bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-xl pl-3 pr-8 pt-6 pb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm font-bold transition-all cursor-pointer"
                    >
                        <option value="">ทั้งหมด</option>
                        {dates.map(d => <option key={d} value={d}>{formatDisplayDate(d)}{isSunday(d) ? ' (วันอาทิตย์)' : ''}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 bottom-3 text-slate-400 pointer-events-none group-hover:text-indigo-500 transition-colors" size={14} />
                </div>
                {/* Other filters only relevant for production tab, but date is global */}
                {activeTab === 'production' && (
                  <>
                    <div className="relative group">
                        <div className="absolute top-2 left-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pointer-events-none">
                            เครื่องจักร
                        </div>
                        <select 
                            value={selectedMachine} 
                            onChange={(e) => setSelectedMachine(e.target.value)} 
                            className="w-full appearance-none bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-xl pl-3 pr-8 pt-6 pb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm font-bold transition-all cursor-pointer"
                        >
                            <option value="all">ทั้งหมด</option>
                            {machines.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        <ChevronDown className="absolute right-3 bottom-3 text-slate-400 pointer-events-none group-hover:text-indigo-500 transition-colors" size={14} />
                    </div>

                    <div className="relative group">
                        <div className="absolute top-2 left-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pointer-events-none">
                            กะการทำงาน
                        </div>
                        <select 
                            value={selectedShift} 
                            onChange={(e) => setSelectedShift(e.target.value)} 
                            className="w-full appearance-none bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-xl pl-3 pr-8 pt-6 pb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm font-bold transition-all cursor-pointer"
                        >
                            <option value="all">ทั้งหมด</option>
                            <option value="เช้า">กะเช้า</option>
                            <option value="ดึก">กะดึก</option>
                        </select>
                        <ChevronDown className="absolute right-3 bottom-3 text-slate-400 pointer-events-none group-hover:text-indigo-500 transition-colors" size={14} />
                    </div>

                    <div className="relative group">
                        <div className="absolute top-2 left-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pointer-events-none">
                            สถานะ
                        </div>
                        <select 
                            value={selectedStatus} 
                            onChange={(e) => setSelectedStatus(e.target.value)} 
                            className="w-full appearance-none bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-xl pl-3 pr-8 pt-6 pb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm font-bold transition-all cursor-pointer"
                        >
                            <option value="all">ทั้งหมด</option>
                            {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <ChevronDown className="absolute right-3 bottom-3 text-slate-400 pointer-events-none group-hover:text-indigo-500 transition-colors" size={14} />
                    </div>
                  </>
                )}
                {activeTab === 'staff' && (
                     <div className="col-span-2 md:col-span-3 flex items-center px-4 text-sm text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                         <Info size={16} className="mr-2" />
                         จัดการรายชื่อพนักงานและชั่วโมง OT เพื่อการคำนวณประสิทธิภาพที่แม่นยำ
                     </div>
                )}
            </div>
          </div>
        </section>
        )}

        {/* Quick notice when selectedDate is Sunday */}
        {activeTab === 'production' && selectedDate && isSunday(selectedDate) && (
          <div className="bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent border border-amber-500/30 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200 font-bold text-sm">
              <div className="p-1.5 bg-amber-500 text-slate-950 rounded-lg shadow-sm">
                <CalendarDays size={18} />
              </div>
              <div>
                <span>วันที่เลือก ({formatDisplayDate(selectedDate)}) เป็นวันอาทิตย์ (Sunday OT)</span>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  มีข้อมูลการคำนวณชั่วโมงแรงงานล่วงเวลาพิเศษและประสิทธิภาพแบบเฉพาะวันหยุด
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('sunday_ot')}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-all flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
            >
              <span>เปิดแท็บ OT วันอาทิตย์</span>
              &rarr;
            </button>
          </div>
        )}

        {activeTab === 'production' && (
        <div ref={dashboardRef} className="space-y-8">
          <section>
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 transition-all duration-300">
              <div className="flex items-center justify-between mb-8 border-b border-slate-50 dark:border-slate-800 pb-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-2xl shadow-inner">
                    <TrendingUp size={32} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-slate-800 dark:text-slate-100 uppercase tracking-tighter">สรุปงานย้ายฟิล์ม</h2>
                  </div>
                </div>
                <button 
                  onClick={() => handleCapture(dashboardRef, 'production-dashboard')} 
                  disabled={isCapturing}
                  className={`p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-800 rounded-xl transition-all border border-indigo-100 dark:border-indigo-800 shadow-sm group ${isCapturing ? 'opacity-50 cursor-wait' : ''}`} 
                  title="บันทึกภาพหน้าจอ (ตั้งแต่สรุปงานย้ายฟิล์ม ถึง กราฟรายเครื่องจักร)"
                >
                   <Camera size={24} strokeWidth={2.5} className={isCapturing ? 'animate-spin' : 'group-active:scale-90 transition-transform'} />
                </button>
              </div>

              <div ref={statsRef} id="stats-section" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                {/* Row 1 */}
                <div className="bg-blue-50 dark:bg-slate-900/50 p-6 rounded-2xl shadow-sm border border-blue-100 dark:border-blue-900 relative overflow-hidden h-full flex flex-col justify-between hover:shadow-md transition-all group">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-blue-400"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center gap-3 mb-6 mt-2">
                      <div className="p-2.5 bg-white dark:bg-slate-800 rounded-full text-blue-600 dark:text-blue-400 shadow-sm"><ListChecks size={24} /></div>
                      <p className="text-xl font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide leading-none">ยอดเบิกปัจจุบัน</p>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="text-center border-r border-blue-200 dark:border-slate-800">
                        <p className="text-3xl font-black text-blue-700 dark:text-blue-400 tabular-nums tracking-tight mb-3">{totals.picked.toLocaleString()}</p>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
                      </div>
                      <div className="text-center">
                        <p className="text-3xl font-black text-blue-700 dark:text-blue-400 tabular-nums tracking-tight mb-3">{(totals.pickedWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50 dark:bg-slate-900/50 p-6 rounded-2xl shadow-sm border border-emerald-100 dark:border-emerald-900 relative overflow-hidden h-full flex flex-col justify-between hover:shadow-md transition-all group">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-400"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center gap-3 mb-6 mt-2">
                      <div className="p-2.5 bg-white dark:bg-slate-800 rounded-full text-emerald-600 dark:text-emerald-400 shadow-sm"><Truck size={24} /></div>
                      <p className="text-xl font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide leading-none">ยอดจ่ายปัจจุบัน</p>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="text-center border-r border-emerald-200 dark:border-slate-800">
                        <p className="text-3xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums tracking-tight mb-3">{(totals.dispatched + totals.alreadyDispatched).toLocaleString()}</p>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
                      </div>
                      <div className="text-center">
                        <p className="text-3xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums tracking-tight mb-3">{((totals.dispatchedWeight + totals.alreadyDispatchedWeight) / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-orange-50 dark:bg-slate-900/50 p-6 rounded-2xl shadow-sm border border-orange-100 dark:border-orange-900 relative overflow-hidden h-full flex flex-col justify-between hover:shadow-md transition-all group">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-orange-400"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center gap-3 mb-6 mt-2">
                      <div className="p-2.5 bg-white dark:bg-slate-800 rounded-full text-orange-600 dark:text-orange-400 shadow-sm"><Factory size={24} /></div>
                      <p className="text-xl font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide leading-none">งานค้างปัจจุบัน</p>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="text-center border-r border-orange-200 dark:border-slate-800">
                        <p className="text-3xl font-black text-orange-700 dark:text-orange-400 tabular-nums tracking-tight mb-3">{totals.pending.toLocaleString()}</p>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
                      </div>
                      <div className="text-center">
                        <p className="text-3xl font-black text-orange-700 dark:text-orange-400 tabular-nums tracking-tight mb-3">{(totals.weight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 2 */}
                <div className="h-full">
                  <ShiftStatBox 
                    shift="เช้า" 
                    qty={totals.morningDispQty} 
                    weight={totals.morningDispWeight} 
                  />
                </div>
                <div className="h-full">
                  <ShiftStatBox 
                    shift="ดึก" 
                    qty={totals.nightDispQty} 
                    weight={totals.nightDispWeight} 
                  />
                </div>

                <div className="bg-cyan-50 dark:bg-slate-900/50 p-6 rounded-2xl shadow-sm border border-cyan-100 dark:border-cyan-900 relative overflow-hidden h-full flex flex-col justify-between hover:shadow-md transition-all group">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-cyan-400"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center gap-3 mb-6 mt-2">
                      <div className="p-2.5 bg-white dark:bg-slate-800 rounded-full text-cyan-600 dark:text-cyan-400 shadow-sm"><CheckCircle size={24} /></div>
                      <p className="text-xl font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide leading-none">จ่ายแล้วยกมา</p>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="text-center border-r border-cyan-200 dark:border-slate-800">
                        <p className="text-3xl font-black text-cyan-700 dark:text-cyan-400 tabular-nums tracking-tight mb-3">{totals.alreadyDispatched.toLocaleString()}</p>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
                      </div>
                      <div className="text-center">
                        <p className="text-3xl font-black text-cyan-700 dark:text-cyan-400 tabular-nums tracking-tight mb-3">{(totals.alreadyDispatchedWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 3 - Efficiency Boxes using Staff Data (Separated Normal/OT) */}
                <div id="efficiency-section" className="col-span-1 md:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
                    <ShiftEfficiencyBox 
                        shift="เช้า" 
                        weight={totals.morningDispWeight} 
                        staffCount={morningStats.count}
                        normalCount={morningStats.normalCount}
                        otCount={morningStats.otCount}
                        normalHours={morningStats.totalNormal}
                        otHours={morningStats.totalOt}
                        otBreakdown={morningStats.otBreakdown}
                        onNavigateToStaff={() => setActiveTab('staff')}
                    />
                    <ShiftEfficiencyBox 
                        shift="ดึก" 
                        weight={totals.nightDispWeight} 
                        staffCount={nightStats.count}
                        normalCount={nightStats.normalCount}
                        otCount={nightStats.otCount}
                        normalHours={nightStats.totalNormal}
                        otHours={nightStats.totalOt}
                        otBreakdown={nightStats.otBreakdown}
                        onNavigateToStaff={() => setActiveTab('staff')}
                    />
                    <TotalEfficiencyBox 
                        weight={totals.morningDispWeight + totals.nightDispWeight} 
                        staffCount={totalStats.count}
                        normalCount={totalStats.normalCount}
                        otCount={totalStats.otCount}
                        normalHours={totalStats.totalNormal}
                        otHours={totalStats.totalOt}
                        otBreakdown={totalStats.otBreakdown}
                    />
                </div>

                {/* Progress Chart */}
                <div className="col-span-1 md:col-span-2 lg:col-span-3 bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-10 relative overflow-hidden">
                   {/* ... chart content ... */}
                    <div className="flex-1 z-10 w-full">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                          <div className="flex items-center gap-4">
                              <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-2xl">
                                  <BarChart3 size={28} strokeWidth={2.5} />
                              </div>
                              <div>
                                  <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 uppercase tracking-tight">ความคืบหน้างานผลิต</h3>
                                  <p className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">ภาพรวมความสำเร็จ (รวมยอดสะสม)</p>
                              </div>
                          </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div className="bg-orange-50 dark:bg-slate-800/50 p-6 rounded-2xl shadow-sm border border-orange-100 dark:border-orange-900/50 flex flex-col justify-between h-full hover:shadow-md transition-all">
                              <div className="flex items-center justify-center gap-3 mb-6">
                                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-full text-orange-600 dark:text-orange-400 shadow-sm">
                                      <Factory size={24} strokeWidth={2.5} />
                                  </div>
                                  <h4 className="text-xl font-black uppercase tracking-wide text-slate-700 dark:text-slate-200 drop-shadow-sm">งานค้างปัจจุบัน</h4>
                              </div>
                              <div className="grid grid-cols-2 gap-6">
                                  <div className="text-center border-r border-orange-200 dark:border-slate-700">
                                      <p className="text-3xl font-black tracking-tight tabular-nums text-orange-700 dark:text-orange-300 drop-shadow-sm mb-3">{totals.pending.toLocaleString()}</p>
                                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
                                  </div>
                                  <div className="text-center">
                                      <p className="text-3xl font-black tracking-tight tabular-nums text-orange-700 dark:text-orange-300 drop-shadow-sm mb-3">{(totals.weight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
                                  </div>
                              </div>
                              <div className="mt-4 pt-3 border-t border-orange-200 dark:border-slate-700 space-y-2">
                                   <div className="flex justify-between items-center">
                                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1"><FileText size={12}/> ใบสั่งค้าง</span>
                                      <span className="text-base font-black text-orange-700 dark:text-orange-300">{totals.pendingOrders} ใบ</span>
                                   </div>
                                   <div className="flex justify-between items-center">
                                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">สัดส่วนงานค้าง (น้ำหนัก)</span>
                                      <span className="text-base font-black text-orange-700 dark:text-orange-300">{completionChartData.find(d => d.name === 'น้ำหนัก')?.pendingPct.toFixed(0) || 0}%</span>
                                   </div>
                              </div>
                          </div>

                          <div className="bg-emerald-50 dark:bg-slate-800/50 p-6 rounded-2xl shadow-sm border border-emerald-100 dark:border-emerald-900/50 flex flex-col justify-between h-full hover:shadow-md transition-all">
                              <div className="flex items-center justify-center gap-3 mb-6">
                                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-full text-emerald-600 dark:text-emerald-400 shadow-sm">
                                      <CheckCircle size={24} strokeWidth={2.5} />
                                  </div>
                                  <h4 className="text-xl font-black uppercase tracking-wide text-slate-700 dark:text-slate-200 drop-shadow-sm">ยอดจ่ายรวม</h4>
                              </div>
                              <div className="grid grid-cols-2 gap-6">
                                  <div className="text-center border-r border-emerald-200 dark:border-slate-700">
                                      <p className="text-3xl font-black tracking-tight tabular-nums text-emerald-700 dark:text-emerald-300 drop-shadow-sm mb-3">{(totals.dispatched + totals.alreadyDispatched).toLocaleString()}</p>
                                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
                                  </div>
                                  <div className="text-center">
                                      <p className="text-3xl font-black tracking-tight tabular-nums text-emerald-700 dark:text-emerald-300 drop-shadow-sm mb-3">{((totals.dispatchedWeight + totals.alreadyDispatchedWeight) / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
                                  </div>
                              </div>
                              <div className="mt-4 pt-3 border-t border-emerald-200 dark:border-slate-700 space-y-2">
                                   <div className="flex justify-between items-center">
                                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1"><FileText size={12}/> จบงานแล้ว</span>
                                      <span className="text-base font-black text-emerald-700 dark:text-emerald-300">{totals.completedOrders} ใบ</span>
                                   </div>
                                   <div className="flex justify-between items-center">
                                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">สัดส่วนงานจบ (น้ำหนัก)</span>
                                      <span className="text-base font-black text-emerald-700 dark:text-emerald-300">{completionChartData.find(d => d.name === 'น้ำหนัก')?.donePct.toFixed(0) || 0}%</span>
                                   </div>
                              </div>
                          </div>
                      </div>
                  </div>

                  <div className="w-full md:w-[320px] h-[260px] z-10 bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 flex items-center justify-center relative border border-slate-100 dark:border-slate-700 min-h-[260px]">
                      <ResponsiveContainer width="100%" height="100%">
                          <BarChart 
                              layout="vertical"
                              data={completionChartData} 
                              margin={{ top: 20, right: 45, left: 10, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? "#334155" : "#e2e8f0"} />
                            <XAxis type="number" domain={[0, 100]} hide />
                            <YAxis 
                                dataKey="name" 
                                type="category"
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12, fontWeight: 'bold' }} 
                                width={50}
                            />
                            <Tooltip 
                              cursor={{ fill: isDarkMode ? '#1e293b' : '#f1f5f9', opacity: 0.5 }}
                              contentStyle={{ 
                                  borderRadius: '12px', 
                                  border: 'none', 
                                  backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
                                  color: isDarkMode ? '#f8fafc' : '#0f172a',
                                  boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', 
                                  padding: '12px', 
                                  fontWeight: 'bold', 
                                  fontSize: '14px'
                              }} 
                              formatter={(value: number, name: string, item: any) => {
                                 const payload = item.payload;
                                 if (name === 'donePct') {
                                    return [`${payload.doneVal.toLocaleString(undefined, {maximumFractionDigits: 1})} ${payload.unit} (${value.toFixed(1)}%)`, 'เสร็จสิ้น'];
                                 } else {
                                    return [`${payload.pendingVal.toLocaleString(undefined, {maximumFractionDigits: 1})} ${payload.unit} (${value.toFixed(1)}%)`, 'คงเหลือ'];
                                 }
                              }}
                            />
                            <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px', fontWeight: '800', fontSize: '11px' }} formatter={(value) => value === 'donePct' ? 'เสร็จสิ้น' : 'คงเหลือ'} />
                            <Bar dataKey="donePct" fill="#10b981" radius={[0, 4, 4, 0]} barSize={20}>
                                <LabelList 
                                    dataKey="donePct" 
                                    position="right" 
                                    content={(props: any) => {
                                        const { x, y, width, height, value, index } = props;
                                        const item = completionChartData[index];
                                        const isOrder = item.name === 'ใบสั่ง';
                                        const text = isOrder 
                                        ? `${item.doneVal.toLocaleString()} ${item.unit}` 
                                        : `${Number(value).toFixed(0)}%`;
                                        
                                        return (
                                        <text x={x + width + 5} y={y + height / 2 + 4} fill={isDarkMode ? '#e2e8f0' : '#475569'} fontSize="11" fontWeight="bold">
                                            {text}
                                        </text>
                                        );
                                    }}
                                />
                            </Bar>
                            <Bar dataKey="pendingPct" fill="#f59e0b" radius={[0, 4, 4, 0]} barSize={20}>
                                <LabelList 
                                    dataKey="pendingPct" 
                                    position="right" 
                                    content={(props: any) => {
                                        const { x, y, width, height, value, index } = props;
                                        const item = completionChartData[index];
                                        const isOrder = item.name === 'ใบสั่ง';
                                        const text = isOrder 
                                        ? `${item.pendingVal.toLocaleString()} ${item.unit}` 
                                        : `${Number(value).toFixed(0)}%`;
                                        
                                        return (
                                        <text x={x + width + 5} y={y + height / 2 + 4} fill={isDarkMode ? '#e2e8f0' : '#475569'} fontSize="11" fontWeight="bold">
                                            {text}
                                        </text>
                                        );
                                    }}
                                />
                            </Bar>
                          </BarChart>
                      </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Charts Section and Tables... */}
          {/* Include other existing production sections here */}
          <section id="charts-container" ref={chartsRef} className="w-full grid grid-cols-1 xl:grid-cols-2 gap-6">
            <MachineComparisonCard
              id="cf-chart-section"
              titlePrefix="CF / TM01-TM04"
              data={machineChartDataCF}
              chartView={chartView}
              setChartView={setChartView}
              isDarkMode={isDarkMode}
              onOpenWithdrawalModal={() => setIsWithdrawalModalOpen(true)}
            />
            
            <MachineComparisonCard
              id="tm-chart-section"
              titlePrefix="TM (TM05-TM13)"
              data={machineChartDataTM}
              chartView={chartView}
              setChartView={setChartView}
              isDarkMode={isDarkMode}
              onOpenWithdrawalModal={() => setIsWithdrawalModalOpen(true)}
            />
          </section>

          {/* Table Section */}
          <div id="table-section" className="space-y-8">
            {sortedData.length === 0 ? (
                 <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-12 text-center">
                      <div className="flex flex-col items-center gap-3 text-slate-400">
                        <Package size={48} strokeWidth={1.5} className="opacity-50" />
                        <p>ไม่พบข้อมูลที่ตรงกับเงื่อนไข</p>
                      </div>
                 </section>
            ) : (
                Object.keys(groupedData).sort().map((machine) => (
                    <section key={machine} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden transition-all duration-300">
                         {/* Machine Table Header */}
                         <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                             <div className="flex items-center gap-3">
                                 <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg">
                                     <Factory size={20} />
                                 </div>
                                 <h3 className="text-lg font-black text-slate-800 dark:text-slate-100">เครื่องจักร: {machine}</h3>
                                 <span className="px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold">
                                     {groupedData[machine].length} รายการ
                                 </span>
                             </div>
                         </div>
                         
                         <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="text-xs uppercase bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-black tracking-wider border-b border-slate-100 dark:border-slate-800">
                                    <tr>
                                        <th className="px-6 py-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors" onClick={() => handleSort('date')}>
                                            <div className="flex items-center gap-2">วันที่ <ArrowUpDown size={14} /></div>
                                        </th>
                                        <th className="px-6 py-4">กะ</th>
                                        <th className="px-6 py-4">Order No.</th>
                                        <th className="px-6 py-4">รายละเอียดสินค้า</th>
                                        <th className="px-6 py-4 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors" onClick={() => handleSort('pickedQty')}>
                                            <div className="flex items-center justify-center gap-2">เบิก <ArrowUpDown size={14} /></div>
                                        </th>
                                        <th className="px-6 py-4 text-center">จ่าย</th>
                                        <th className="px-6 py-4 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors" onClick={() => handleSort('pendingQty')}>
                                            <div className="flex items-center justify-center gap-2">ค้าง <ArrowUpDown size={14} /></div>
                                        </th>
                                        <th className="px-6 py-4">สถานะ</th>
                                        <th className="px-6 py-4 text-right">จัดการ</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {groupedData[machine].map((item) => (
                                        <React.Fragment key={item.id}>
                                            <tr onClick={() => toggleRow(item.id)} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group">
                                                <td className="px-6 py-4 font-medium text-slate-600 dark:text-slate-300">{formatDisplayDate(item.date)}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${item.shift === 'เช้า' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800' : 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800'}`}>
                                                    {item.shift === 'เช้า' ? <Sun size={12} /> : <Moon size={12} />}
                                                    {item.shift}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 font-mono font-medium text-slate-600 dark:text-slate-400">{item.orderNo}</td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                    <span className="font-bold text-slate-700 dark:text-slate-200">{item.manufacturer}</span>
                                                    <span className="text-xs text-slate-500 dark:text-slate-400">{item.thickness.toFixed(2)} x {item.width.toFixed(1)}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className="flex flex-col items-center">
                                                    <span className="font-bold text-slate-700 dark:text-slate-200">{item.pickedQty}</span>
                                                    <span className="text-xs text-slate-400">{(item.pickedWeight / 1000).toFixed(3)}t</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className="flex flex-col items-center">
                                                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{item.dispatchedQty}</span>
                                                    <span className="text-xs text-emerald-500/70">{(item.dispatchedWeight / 1000).toFixed(3)}t</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className="flex flex-col items-center">
                                                    <span className={`font-black ${item.pendingQty > 0 ? 'text-rose-500 dark:text-rose-400' : 'text-slate-300 dark:text-slate-600'}`}>{item.pendingQty}</span>
                                                    <span className={`text-xs ${item.pendingQty > 0 ? 'text-rose-400' : 'text-slate-300 dark:text-slate-600'}`}>{(item.pendingWeight / 1000).toFixed(3)}t</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                                                    item.isComplete 
                                                        ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' 
                                                        : item.pendingQty > 0 
                                                        ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800' 
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                                                    }`}>
                                                    {item.isComplete ? <CheckCircle size={12} /> : item.pendingQty > 0 ? <AlertCircle size={12} /> : <CheckCircle size={12} />}
                                                    {item.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <button onClick={(e) => handleDeleteRow(item.id, e)} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                                                    <Trash2 size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                            {/* Expanded row logic remains same */}
                                            {expandedRows.has(item.id) && (
                                            <tr className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                                                <td colSpan={9} className="px-6 py-4">
                                                    {/* Expanded details (same as before) */}
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                                        {/* ... (keeping existing expansion details) */}
                                                         <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-xl border border-amber-100 dark:border-amber-800/50 relative overflow-hidden group">
                                                          <div className="absolute top-0 right-0 p-3 opacity-10">
                                                            <Sun size={64} className="text-amber-500" />
                                                          </div>
                                                          <div className="relative z-10">
                                                            <div className="flex items-center gap-2 mb-3">
                                                              <div className="p-1.5 bg-amber-100 dark:bg-amber-800/40 rounded-lg text-amber-600 dark:text-amber-400">
                                                                <Sun size={16} strokeWidth={2.5} />
                                                              </div>
                                                              <h4 className="font-black text-amber-700 dark:text-amber-400 text-xs uppercase tracking-wider">รายละเอียดกะเช้า</h4>
                                                            </div>
                                                            <div className="flex justify-between items-end">
                                                                <div>
                                                                  <p className="text-[10px] font-bold text-amber-400 dark:text-amber-500/70 uppercase tracking-widest mb-1">จำนวน (แถบ)</p>
                                                                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100 tabular-nums leading-none">{item.morningQty}</p>
                                                                </div>
                                                                <div className="text-right">
                                                                  <p className="text-[10px] font-bold text-amber-400 dark:text-amber-500/70 uppercase tracking-widest mb-1">น้ำหนัก (ตัน)</p>
                                                                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100 tabular-nums leading-none">{(item.morningWeight / 1000).toFixed(3)}</p>
                                                                </div>
                                                            </div>
                                                          </div>
                                                        </div>

                                                        <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-xl border border-indigo-100 dark:border-indigo-800/50 relative overflow-hidden group">
                                                          <div className="absolute top-0 right-0 p-3 opacity-10">
                                                            <Moon size={64} className="text-indigo-500" />
                                                          </div>
                                                          <div className="relative z-10">
                                                            <div className="flex items-center gap-2 mb-3">
                                                              <div className="p-1.5 bg-indigo-100 dark:bg-indigo-800/40 rounded-lg text-indigo-600 dark:text-indigo-400">
                                                                <Moon size={16} strokeWidth={2.5} />
                                                              </div>
                                                              <h4 className="font-black text-indigo-700 dark:text-indigo-400 text-xs uppercase tracking-wider">รายละเอียดกะดึก</h4>
                                                            </div>
                                                            <div className="flex justify-between items-end">
                                                                <div>
                                                                  <p className="text-[10px] font-bold text-indigo-400 dark:text-indigo-500/70 uppercase tracking-widest mb-1">จำนวน (แถบ)</p>
                                                                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100 tabular-nums leading-none">{item.nightQty}</p>
                                                                </div>
                                                                <div className="text-right">
                                                                  <p className="text-[10px] font-bold text-indigo-400 dark:text-indigo-500/70 uppercase tracking-widest mb-1">น้ำหนัก (ตัน)</p>
                                                                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100 tabular-nums leading-none">{(item.nightWeight / 1000).toFixed(3)}</p>
                                                                </div>
                                                            </div>
                                                          </div>
                                                        </div>

                                                        <div className="bg-cyan-50 dark:bg-cyan-900/20 p-4 rounded-xl border border-cyan-100 dark:border-cyan-800/50 relative overflow-hidden group">
                                                          <div className="absolute top-0 right-0 p-3 opacity-10">
                                                            <CheckCircle size={64} className="text-cyan-500" />
                                                          </div>
                                                          <div className="relative z-10">
                                                            <div className="flex items-center gap-2 mb-3">
                                                              <div className="p-1.5 bg-cyan-100 dark:bg-cyan-800/40 rounded-lg text-cyan-600 dark:text-cyan-400">
                                                                <CheckCircle size={16} strokeWidth={2.5} />
                                                              </div>
                                                              <h4 className="font-black text-cyan-700 dark:text-cyan-400 text-xs uppercase tracking-wider">จ่ายแล้วยกมา (ก่อนหน้า)</h4>
                                                            </div>
                                                            <div className="flex justify-between items-end">
                                                                <div>
                                                                  <p className="text-[10px] font-bold text-cyan-400 dark:text-cyan-500/70 uppercase tracking-widest mb-1">จำนวน (แถบ)</p>
                                                                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100 tabular-nums leading-none">{item.alreadyDispatchedQty}</p>
                                                                </div>
                                                                <div className="text-right">
                                                                  <p className="text-[10px] font-bold text-cyan-400 dark:text-cyan-500/70 uppercase tracking-widest mb-1">น้ำหนัก (ตัน)</p>
                                                                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100 tabular-nums leading-none">{(item.alreadyDispatchedWeight / 1000).toFixed(3)}</p>
                                                                </div>
                                                            </div>
                                                          </div>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                         </div>
                    </section>
                ))
            )}
          </div>
        </div>
        )}

        {/* Sunday OT Tab Content */}
        {activeTab === 'sunday_ot' && (
          <SundayOTView 
            data={sundayData}
            staffData={staffData}
            formatDisplayDate={formatDisplayDate}
            isDarkMode={isDarkMode}
            onOpenImportModal={() => {
              setImportTarget('sunday');
              setIsModalOpen(true);
            }}
            onClearSundayData={() => {
              setClearTarget('sunday');
              setShowClearConfirm(true);
            }}
            onAddStaff={(shift, normalCount, otCount, date, ot3Count, ot4Count) => {
              const newStaff: StaffData = {
                id: `staff-${Date.now()}`,
                normalHeadcount: normalCount,
                otHeadcount: ot4Count !== undefined ? ot4Count : otCount,
                ot3Headcount: ot3Count,
                ot4Headcount: ot4Count !== undefined ? ot4Count : otCount,
                date: date,
                shift: shift
              };
              setStaffData(prev => [...prev, newStaff]);
            }}
            onUpdateNormalHeadcount={handleUpdateNormalHeadcount}
            onUpdateOtHeadcount={handleUpdateOtHeadcount}
            onUpdateOt3Headcount={handleUpdateOt3Headcount}
            onUpdateOt4Headcount={handleUpdateOt4Headcount}
            onSwapShift={handleSwapShift}
            onDeleteStaff={handleDeleteStaff}
            onNavigateToDashboard={() => setActiveTab('production')}
            onNavigateToStaff={() => setActiveTab('staff')}
          />
        )}

        {/* Staff Management Tab Content */}
        {activeTab === 'staff' && (
          <StaffManagementView
            staffData={staffData}
            onAddStaff={handleAddStaff}
            onUpdateNormalHeadcount={handleUpdateNormalHeadcount}
            onUpdateOtHeadcount={handleUpdateOtHeadcount}
            onUpdateOt1Headcount={handleUpdateOt1Headcount}
            onUpdateOt2Headcount={handleUpdateOt2Headcount}
            onUpdateOt3Headcount={handleUpdateOt3Headcount}
            onUpdateOt4Headcount={handleUpdateOt4Headcount}
            onUpdateOt5Headcount={handleUpdateOt5Headcount}
            onUpdateOt6Headcount={handleUpdateOt6Headcount}
            onSwapShift={handleSwapShift}
            onDeleteStaff={handleDeleteStaff}
            onUpdateRegularShiftHeadcount={handleUpdateRegularShiftHeadcount}
            onNavigateToSundayOT={() => setActiveTab('sunday_ot')}
            selectedDate={selectedDate}
            availableDates={dates}
            activeSubTab={staffSubTab}
            onSubTabChange={setStaffSubTab}
          />
        )}

      </main>
      </div>

      {/* Import Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full p-6 border border-slate-200 dark:border-slate-800 animate-fadeIn">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <ClipboardPaste className={importTarget === 'sunday' ? "text-amber-500" : "text-emerald-500"} /> 
                <span>วางข้อมูล Excel</span>
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer">
                <X size={20} className="text-slate-500" />
              </button>
            </div>

            {/* Target Selector Tabs: Dashboard vs Sunday OT */}
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                เลือกปลายทางข้อมูลที่ต้องการวาง:
              </label>
              <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl gap-1.5 border border-slate-200 dark:border-slate-700/60">
                <button
                  type="button"
                  id="select-import-target-dashboard"
                  onClick={() => setImportTarget('dashboard')}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    importTarget === 'dashboard'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-slate-700'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <LayoutDashboard size={16} />
                  <span>Dashboard (งานผลิต)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold">
                    {dashboardData.length} แถว
                  </span>
                </button>
                <button
                  type="button"
                  id="select-import-target-sunday"
                  onClick={() => setImportTarget('sunday')}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    importTarget === 'sunday'
                      ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm border border-slate-200 dark:border-slate-700'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Calendar size={16} />
                  <span>OT วันอาทิตย์</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 font-bold">
                    {sundayData.length} แถว
                  </span>
                </button>
              </div>
            </div>

            {/* Explanatory Target Alert */}
            {importTarget === 'sunday' ? (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-3.5 mb-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex gap-3 items-start">
                <AlertCircle size={20} className="shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div>
                  <p className="font-bold">วางข้อมูลสำหรับ: OT วันอาทิตย์ (Sunday Overtime)</p>
                  <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                    ระบบจะบันทึกแยกไว้เฉพาะแท็บ OT วันอาทิตย์ โดยไม่กระทบข้อมูลของหน้า Dashboard และไม่นำกะดึกมาแสดง
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl p-3.5 mb-4 text-xs sm:text-sm text-indigo-800 dark:text-indigo-200 flex gap-3 items-start">
                <AlertCircle size={20} className="shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
                <div>
                  <p className="font-bold">วางข้อมูลสำหรับ: Dashboard (งานผลิตทั่วไป)</p>
                  <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-0.5">
                    ระบบจะบันทึกแยกไว้เฉพาะหน้าหลัก Dashboard คำนวณสรุปยอดเบิก-จ่าย รวมทุกกะและเครื่องจักร
                  </p>
                </div>
              </div>
            )}

            <textarea
              className="w-full h-64 p-4 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-mono text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none mb-4"
              placeholder={`คัดลอกข้อมูลจาก Excel (รวม Header) แล้ววางที่นี่ เพื่อนำเข้าข้อมูล ${importTarget === 'sunday' ? 'OT วันอาทิตย์' : 'Dashboard'}...`}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
            />
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-400 self-start sm:self-center">
                ปลายทาง: <strong className={importTarget === 'sunday' ? 'text-amber-500 font-bold' : 'text-indigo-500 font-bold'}>{importTarget === 'sunday' ? 'OT วันอาทิตย์' : 'Dashboard'}</strong>
              </span>
              <div className="flex gap-3 w-full sm:w-auto justify-end">
                <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer">
                  ยกเลิก
                </button>
                <button 
                  onClick={handleImportData} 
                  disabled={!pasteText.trim()} 
                  className={`px-6 py-2 ${
                    importTarget === 'sunday'
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/30'
                      : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/30'
                  } disabled:opacity-50 disabled:cursor-not-allowed font-bold rounded-xl shadow-lg transition-all cursor-pointer`}
                >
                  ประมวลผลข้อมูล ({importTarget === 'sunday' ? 'OT วันอาทิตย์' : 'Dashboard'})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Withdrawal Summary Modal */}
      {isWithdrawalModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <ListChecks className="text-indigo-500" /> สรุปยอดเบิกแยกเครื่อง
              </h3>
              <button onClick={() => setIsWithdrawalModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                <X size={20} className="text-slate-500" />
              </button>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3">เครื่องจักร</th>
                    <th className="px-4 py-3 text-right">จำนวน (แถบ)</th>
                    <th className="px-4 py-3 text-right">น้ำหนัก (ตัน)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {withdrawalSummaryData.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-bold text-indigo-600 dark:text-indigo-400">{item.machine}</td>
                      <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-300">{item.picked.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-300">{(item.weight / 1000).toLocaleString(undefined, { minimumFractionDigits: 3 })}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 dark:bg-slate-800 font-black text-slate-800 dark:text-slate-200">
                    <td className="px-4 py-3 text-right">รวมทั้งสิ้น</td>
                    <td className="px-4 py-3 text-right">{totals.picked.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{(totals.pickedWeight / 1000).toLocaleString(undefined, { minimumFractionDigits: 3 })}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="mt-6 flex justify-end">
              <button onClick={() => setIsWithdrawalModalOpen(false)} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 transition-all">
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-slate-200 dark:border-slate-800 text-center animate-fadeIn">
            <div className="w-16 h-16 bg-rose-100 dark:bg-rose-900/30 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={32} />
            </div>
            <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">
              ยืนยันการล้างข้อมูล {clearTarget === 'sunday' ? 'OT วันอาทิตย์' : 'Dashboard'}?
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              ข้อมูลเฉพาะของ{clearTarget === 'sunday' ? ' OT วันอาทิตย์' : ' Dashboard'} จะถูกลบทั้งหมด โดยไม่กระทบข้อมูลอีกฝั่งหนึ่ง คุณแน่ใจหรือไม่?
            </p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setShowClearConfirm(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer">
                ยกเลิก
              </button>
              <button onClick={handleClearData} className="px-6 py-2 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl shadow-lg shadow-rose-500/30 transition-all cursor-pointer">
                ยืนยันลบข้อมูล
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
