import React, { useState, useMemo, useRef } from 'react';
import { 
  Sun, Users, Clock, Activity, Weight, 
  Calendar, Camera, UserPlus, Save,
  Trash2, AlertCircle, CheckCircle, ChevronRight,
  TrendingUp, Layers, ListChecks, Truck, Factory, Percent,
  FileText, Download, Eye, X, Check, ClipboardPaste, Warehouse
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, LabelList, PieChart, Pie, Cell 
} from 'recharts';
import { ProductionData, StaffData, isSunday } from './types';

interface SundayOTViewProps {
  data: ProductionData[];
  staffData: StaffData[];
  formatDisplayDate: (isoDate: string) => string;
  isDarkMode: boolean;
  onOpenImportModal?: () => void;
  onClearSundayData?: () => void;
  onAddStaff: (shift: 'เช้า' | 'ดึก', normalCount: number, otCount: number, date: string, ot3Count?: number, ot4Count?: number) => void;
  onUpdateNormalHeadcount: (id: string, count: number) => void;
  onUpdateOtHeadcount: (id: string, count: number) => void;
  onUpdateOt3Headcount?: (id: string, count: number) => void;
  onUpdateOt4Headcount?: (id: string, count: number) => void;
  onSwapShift?: (id: string) => void;
  onDeleteStaff: (id: string) => void;
  onNavigateToDashboard: () => void;
  onNavigateToStaff: () => void;
}

export const SundayOTView: React.FC<SundayOTViewProps> = ({
  data,
  staffData,
  formatDisplayDate,
  isDarkMode,
  onOpenImportModal,
  onClearSundayData,
  onAddStaff,
  onUpdateNormalHeadcount,
  onUpdateOtHeadcount,
  onUpdateOt3Headcount,
  onUpdateOt4Headcount,
  onDeleteStaff,
  onNavigateToDashboard,
  onNavigateToStaff
}) => {
  // Identify all Sundays in data and staffData
  const sundayDates = useMemo(() => {
    const set = new Set<string>();
    data.forEach(item => {
      if (item.date && isSunday(item.date)) {
        set.add(item.date);
      }
    });
    staffData.forEach(item => {
      if (item.date && isSunday(item.date)) {
        set.add(item.date);
      }
    });
    // Fallback default Sunday
    if (set.size === 0) {
      set.add('2026-02-01');
    }
    return Array.from(set).sort();
  }, [data, staffData]);

  // Machine filter for the Sunday production table
  const [machineFilter, setMachineFilter] = useState<string>('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Sunday Staff Input Form (Morning only - NO night shift)
  const [sundayStaffNormalCount, setSundayStaffNormalCount] = useState<number>(0);
  const [sundayStaffOt3Count, setSundayStaffOt3Count] = useState<number>(0);
  const [sundayStaffOt4Count, setSundayStaffOt4Count] = useState<number>(0);

  // Storage Factory F (จ่ายจัดเก็บโรง F) Keyable Weight & Quantity State
  const [storageFWeight, setStorageFWeight] = useState<number>(() => {
    const saved = localStorage.getItem('sunday_ot_storage_f_weight');
    return saved ? Number(saved) : 0;
  });
  const [storageFQty, setStorageFQty] = useState<number>(() => {
    const saved = localStorage.getItem('sunday_ot_storage_f_qty');
    return saved ? Number(saved) : 0;
  });

  const handleUpdateStorageFWeight = (weight: number) => {
    const val = isNaN(weight) ? 0 : Math.max(0, weight);
    setStorageFWeight(val);
    localStorage.setItem('sunday_ot_storage_f_weight', val.toString());
  };

  const handleUpdateStorageFQty = (qty: number) => {
    const val = isNaN(qty) ? 0 : Math.max(0, qty);
    setStorageFQty(val);
    localStorage.setItem('sunday_ot_storage_f_qty', val.toString());
  };

  // Image Generation States
  const reportRef = useRef<HTMLDivElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);

  // Toggle order details in table
  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Filtered Production Data for Sunday - EXCLUDE NIGHT SHIFT (ไม่ต้องเอากะดึกมาโชว์)
  // When dedicated Sunday data is provided, all items are Sunday OT data; ensure night shift is excluded
  const sundayProduction = useMemo(() => {
    return data.filter(item => {
      const matchMachine = machineFilter === 'all' || item.machine === machineFilter;
      // Strictly exclude night shift as requested by user
      const isDayShift = item.shift !== 'ดึก';
      return matchMachine && isDayShift;
    });
  }, [data, machineFilter]);

  // Sunday Production Totals (Morning & Already Dispatched only - NO NIGHT SHIFT)
  const sundayTotals = useMemo(() => {
    let picked = 0;
    let pickedWeight = 0;
    let dispatched = 0;
    let dispatchedWeight = 0;
    let morningDispQty = 0;
    let morningDispWeight = 0;
    let alreadyDispatched = 0;
    let alreadyDispatchedWeight = 0;
    let pending = 0;
    let pendingWeight = 0;
    let completedOrders = 0;
    let pendingOrders = 0;

    sundayProduction.forEach(item => {
      picked += item.pickedQty;
      pickedWeight += item.pickedWeight;
      
      const totalDisp = item.dispatchedQty;
      dispatched += totalDisp;
      dispatchedWeight += item.dispatchedWeight;

      morningDispQty += (item.morningQty ?? 0);
      morningDispWeight += (item.morningWeight ?? 0);

      alreadyDispatched += (item.alreadyDispatchedQty ?? 0);
      alreadyDispatchedWeight += (item.alreadyDispatchedWeight ?? 0);

      pending += item.pendingQty;
      pendingWeight += item.pendingWeight;

      if (item.isComplete || item.pendingQty === 0) {
        completedOrders++;
      } else {
        pendingOrders++;
      }
    });

    return {
      picked,
      pickedWeight,
      dispatched,
      dispatchedWeight,
      morningDispQty,
      morningDispWeight,
      alreadyDispatched,
      alreadyDispatchedWeight,
      pending,
      pendingWeight,
      totalOrders: sundayProduction.length,
      completedOrders,
      pendingOrders
    };
  }, [sundayProduction]);

  // Staff Stats for Sunday (Morning only - NO night shift)
  const morningStaff = useMemo(() => {
    const filtered = staffData.filter(s => isSunday(s.date) && s.shift === 'เช้า');

    const normalCount = filtered.reduce((sum, s) => sum + s.normalHeadcount, 0);
    const ot3Count = filtered.reduce((sum, s) => sum + (s.ot3Headcount ?? 0), 0);
    const ot4Count = filtered.reduce((sum, s) => sum + (s.ot4Headcount ?? s.otHeadcount ?? 0), 0);
    const headcount = filtered.reduce((sum, s) => sum + Math.max(s.normalHeadcount, (s.ot3Headcount ?? 0) + (s.ot4Headcount ?? s.otHeadcount ?? 0)), 0);
    const holidayNormalHours = filtered.reduce((sum, s) => sum + (s.normalHeadcount * 8), 0);
    const ot3Hours = filtered.reduce((sum, s) => sum + ((s.ot3Headcount ?? 0) * 3), 0);
    const ot4Hours = filtered.reduce((sum, s) => sum + ((s.ot4Headcount ?? s.otHeadcount ?? 0) * 4), 0);
    const continuousOtHours = ot3Hours + ot4Hours;
    const totalManHours = holidayNormalHours + continuousOtHours;

    const defaultNormal = 40;
    const defaultOt3 = 0;
    const defaultOt4 = 27;

    return {
      headcount: headcount || (filtered.length > 0 ? (headcount || defaultNormal) : defaultNormal),
      normalCount: normalCount || (filtered.length > 0 ? normalCount : defaultNormal),
      ot3Count: ot3Count || (filtered.length > 0 ? ot3Count : defaultOt3),
      ot4Count: ot4Count || (filtered.length > 0 ? ot4Count : defaultOt4),
      otCount: (ot3Count + ot4Count) || (filtered.length > 0 ? (ot3Count + ot4Count) : (defaultOt3 + defaultOt4)),
      holidayNormalHours: holidayNormalHours || (filtered.length > 0 ? holidayNormalHours : defaultNormal * 8),
      ot3Hours: ot3Hours || (filtered.length > 0 ? ot3Hours : defaultOt3 * 3),
      ot4Hours: ot4Hours || (filtered.length > 0 ? ot4Hours : defaultOt4 * 4),
      continuousOtHours: continuousOtHours || (filtered.length > 0 ? continuousOtHours : (defaultOt3 * 3 + defaultOt4 * 4)),
      totalManHours: totalManHours || (filtered.length > 0 ? totalManHours : (defaultNormal * 8 + defaultOt3 * 3 + defaultOt4 * 4))
    };
  }, [staffData]);

  // Efficiency Calculations for Sunday (Morning Only - NO night shift)
  const morningWeightTons = sundayTotals.morningDispWeight / 1000;
  const morningRate = morningStaff.totalManHours > 0 ? morningWeightTons / morningStaff.totalManHours : 0;
  const morningProductivity = morningStaff.headcount > 0 ? morningWeightTons / morningStaff.headcount : 0;
  const morningHolidayOutput = morningStaff.totalManHours > 0 
    ? (morningStaff.holidayNormalHours / morningStaff.totalManHours) * morningWeightTons 
    : 0;
  const morningOt3Output = morningStaff.totalManHours > 0 
    ? (morningStaff.ot3Hours / morningStaff.totalManHours) * morningWeightTons 
    : 0;
  const morningOt4Output = morningStaff.totalManHours > 0 
    ? (morningStaff.ot4Hours / morningStaff.totalManHours) * morningWeightTons 
    : 0;
  const morningContinuousOutput = morningOt3Output + morningOt4Output;

  // Completion Progress Data for Horizontal Chart (Row 4)
  const completionChartData = useMemo(() => {
    const totalWeight = sundayTotals.pickedWeight;
    const weightDone = sundayTotals.dispatchedWeight;
    const weightPending = sundayTotals.pendingWeight;

    const totalQty = sundayTotals.picked;
    const qtyDone = sundayTotals.dispatched;
    const qtyPending = sundayTotals.pending;

    const totalOrders = sundayTotals.totalOrders;
    const orderDone = sundayTotals.completedOrders;
    const orderPending = sundayTotals.pendingOrders;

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
  }, [sundayTotals]);

  // Machine breakdown for Bar Chart (Row 5 - Left)
  const machineChartData = useMemo(() => {
    const map = new Map<string, { 
      machine: string; 
      pending: number; 
      picked: number; 
      dispatched: number; 
      pendingWeight: number; 
      totalWeight: number 
    }>();

    sundayProduction.forEach(item => {
      const current = map.get(item.machine) || { 
        machine: item.machine, 
        pending: 0, 
        picked: 0, 
        dispatched: 0,
        pendingWeight: 0, 
        totalWeight: 0
      };
      current.pending += item.pendingQty;
      current.picked += item.pickedQty;
      current.dispatched += item.dispatchedQty; 
      current.pendingWeight += item.pendingWeight;
      current.totalWeight += item.pickedWeight;
      map.set(item.machine, current);
    });

    return Array.from(map.values()).map(item => ({
      ...item,
      weightPercent: item.totalWeight > 0 ? (item.pendingWeight / item.totalWeight) * 100 : 0
    })).sort((a, b) => a.machine.localeCompare(b.machine));
  }, [sundayProduction]);

  // Order Donut Chart Data (Row 5 - Right - Completed vs Pending OT Orders - NO NIGHT SHIFT)
  const orderProportionData = useMemo(() => {
    return [
      { name: 'จบงานแล้ว', value: sundayTotals.completedOrders, color: '#10b981' },
      { name: 'ค้างจ่าย', value: sundayTotals.pendingOrders, color: '#f59e0b' }
    ];
  }, [sundayTotals]);

  // Available unique machines
  const sundayMachines = useMemo(() => {
    return Array.from(new Set(sundayProduction.map(p => p.machine))).sort();
  }, [sundayProduction]);

  // Handle Add Morning Staff for Sunday
  const handleSundayAddStaff = () => {
    if (sundayStaffNormalCount <= 0 && sundayStaffOt3Count <= 0 && sundayStaffOt4Count <= 0) return;
    const targetDate = sundayDates[0] || '2026-02-01';
    // Strictly morning shift for Sunday OT
    onAddStaff('เช้า', sundayStaffNormalCount, sundayStaffOt4Count, targetDate, sundayStaffOt3Count, sundayStaffOt4Count);
    setSundayStaffNormalCount(0);
    setSundayStaffOt3Count(0);
    setSundayStaffOt4Count(0);
  };

  // High-Resolution Image Capture (สร้างรูปรายงาน OT วันอาทิตย์ - ไม่รวมกะดึก)
  const handleCaptureSundayReport = async () => {
    if (!reportRef.current) return;
    try {
      setIsCapturing(true);
      // Brief delay to ensure styles and SVG charts are fully settled
      await new Promise(resolve => setTimeout(resolve, 150));

      const canvas = await html2canvas(reportRef.current, {
        backgroundColor: isDarkMode ? '#0b132b' : '#f8fafc',
        scale: 2,
        useCORS: true,
        logging: false
      });

      const imageUrl = canvas.toDataURL('image/png');
      setGeneratedImageUrl(imageUrl);
      setShowImagePreview(true);

      // Auto trigger download
      const link = document.createElement('a');
      link.download = 'sunday-ot-dashboard.png';
      link.href = imageUrl;
      link.click();
    } catch (err) {
      console.error('Screenshot failed', err);
      alert('เกิดข้อผิดพลาดในการสร้างรูปภาพรายงาน OT วันอาทิตย์');
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12" id="sunday-ot-view-root">
      {/* Top Banner */}
      <section className="bg-gradient-to-r from-amber-500/10 via-emerald-500/5 to-transparent border border-amber-500/30 dark:border-amber-500/20 p-5 rounded-3xl backdrop-blur-sm shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-amber-500 text-slate-950 font-black rounded-2xl shadow-lg shadow-amber-500/25">
            <Calendar size={28} strokeWidth={2.5} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-slate-50">
                OT วันอาทิตย์ (Sunday Overtime Hub)
              </h2>
              <span className="bg-amber-500 text-slate-950 text-xs font-black uppercase px-2.5 py-0.5 rounded-full shadow-sm">
                กะเช้า OT วันหยุด
              </span>
              <span className="bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-slate-300 dark:border-slate-700">
                ไม่รวมกะดึก
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
              สรุปยอดผลิตกะเช้า OT วันอาทิตย์ พร้อมระบบสรุปงานแยกตามเครื่องจักรและประสิทธิภาพแรงงาน
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* CAPTURABLE DASHBOARD REPORT CARD (โครงสร้างและดีไซน์ตรงตามรูปภาพเป๊ะ ไม่โชว์กะดึก) */}
      {/* ========================================================================= */}
      <div 
        ref={reportRef} 
        id="sunday-ot-capturable-dashboard" 
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 transition-all"
      >
        {/* Card Header (Icon, Title, Camera button) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-2xl shadow-sm border border-emerald-100 dark:border-emerald-900/50">
              <TrendingUp size={28} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2.5">
                สรุปงานย้ายฟิล์ม OT วันอาทิตย์
                <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                  กะเช้า OT วันหยุด
                </span>
              </h3>
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 mt-0.5">
                รายงานผลผลิตกะเช้า OT วันหยุด • คำสั่งผลิต {sundayTotals.totalOrders} ใบ • ไม่แสดงกะดึก
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCaptureSundayReport}
              disabled={isCapturing}
              className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/40 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-xl transition-all shadow-sm border border-slate-200 dark:border-slate-700 cursor-pointer"
              title="สร้างรูปภาพหน้านี้"
            >
              <Camera size={20} />
            </button>
          </div>
        </div>

        {/* ------------------------------------------------------------------------- */}
        {/* ROW 1: ยอดเบิกปัจจุบัน | ยอดจ่ายปัจจุบัน | งานค้างปัจจุบัน */}
        {/* ------------------------------------------------------------------------- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* 1. ยอดเบิกปัจจุบัน (สีน้ำเงิน) */}
          <div className="bg-blue-50 dark:bg-slate-900/70 p-6 rounded-2xl shadow-sm border border-blue-100 dark:border-blue-900/40 relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-all">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-blue-500"></div>
            <div className="flex items-center justify-center gap-2.5 mb-5 mt-1">
              <div className="p-2 bg-white dark:bg-slate-800 rounded-full text-blue-600 dark:text-blue-400 shadow-sm">
                <ListChecks size={22} strokeWidth={2.5} />
              </div>
              <p className="text-lg font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide">
                ยอดเบิกปัจจุบัน
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center border-r border-blue-200 dark:border-slate-800">
                <p className="text-3xl sm:text-4xl font-black text-blue-700 dark:text-blue-400 tabular-nums tracking-tight mb-2">
                  {sundayTotals.picked.toLocaleString()}
                </p>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
              </div>
              <div className="text-center">
                <p className="text-3xl sm:text-4xl font-black text-blue-700 dark:text-blue-400 tabular-nums tracking-tight mb-2">
                  {(sundayTotals.pickedWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
              </div>
            </div>
          </div>

          {/* 2. ยอดจ่ายปัจจุบัน (สีเขียว - รวมจ่ายจัดเก็บโรง F) */}
          <div className="bg-emerald-50 dark:bg-slate-900/70 p-6 rounded-2xl shadow-sm border border-emerald-100 dark:border-emerald-900/40 relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-all">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500"></div>
            <div className="flex items-center justify-center gap-2.5 mb-5 mt-1">
              <div className="p-2 bg-white dark:bg-slate-800 rounded-full text-emerald-600 dark:text-emerald-400 shadow-sm">
                <Truck size={22} strokeWidth={2.5} />
              </div>
              <p className="text-lg font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide">
                ยอดจ่ายปัจจุบัน
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center border-r border-emerald-200 dark:border-slate-800">
                <p className="text-3xl sm:text-4xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums tracking-tight mb-2">
                  {(sundayTotals.dispatched + storageFQty).toLocaleString()}
                </p>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
              </div>
              <div className="text-center">
                <p className="text-3xl sm:text-4xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums tracking-tight mb-2">
                  {((sundayTotals.dispatchedWeight / 1000) + storageFWeight).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
              </div>
            </div>
            {(storageFWeight > 0 || storageFQty > 0) && (
              <div className="mt-3 pt-2 border-t border-emerald-200/60 dark:border-slate-800 text-[11px] text-center text-emerald-700 dark:text-emerald-300 font-semibold">
                (รวมจ่ายจัดเก็บโรง F: {storageFQty > 0 ? `${storageFQty.toLocaleString()} แถบ ` : ''}{storageFWeight > 0 ? `${storageFWeight} ตัน` : ''})
              </div>
            )}
          </div>

          {/* 3. งานค้างปัจจุบัน (สีส้ม) */}
          <div className="bg-orange-50 dark:bg-slate-900/70 p-6 rounded-2xl shadow-sm border border-orange-100 dark:border-orange-900/40 relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-all">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-orange-500"></div>
            <div className="flex items-center justify-center gap-2.5 mb-5 mt-1">
              <div className="p-2 bg-white dark:bg-slate-800 rounded-full text-orange-600 dark:text-orange-400 shadow-sm">
                <Factory size={22} strokeWidth={2.5} />
              </div>
              <p className="text-lg font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide">
                งานค้างปัจจุบัน
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center border-r border-orange-200 dark:border-slate-800">
                <p className="text-3xl sm:text-4xl font-black text-orange-700 dark:text-orange-400 tabular-nums tracking-tight mb-2">
                  {sundayTotals.pending.toLocaleString()}
                </p>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
              </div>
              <div className="text-center">
                <p className="text-3xl sm:text-4xl font-black text-orange-700 dark:text-orange-400 tabular-nums tracking-tight mb-2">
                  {(sundayTotals.pendingWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------------- */}
        {/* ROW 2: จ่ายกะเช้า OT | จ่ายจัดเก็บโรง F | จ่ายแล้วยกมา */}
        {/* ------------------------------------------------------------------------- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 1. จ่ายกะเช้า OT */}
          <div className="p-6 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-slate-900 shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-all">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-400"></div>
            <div className="flex items-center justify-center gap-2.5 mb-5 mt-1">
              <div className="p-2 rounded-full bg-amber-50 dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-sm">
                <Sun size={24} strokeWidth={2.5} />
              </div>
              <span className="text-xl font-black uppercase tracking-wide text-amber-700 dark:text-amber-300">
                จ่ายกะเช้า (OT วันอาทิตย์)
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 text-center border-r border-slate-100 dark:border-slate-800">
                <p className="text-3xl sm:text-4xl font-black tabular-nums tracking-tight text-slate-800 dark:text-slate-100">
                  {sundayTotals.morningDispQty.toLocaleString()}
                </p>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">จำนวน (แถบ)</p>
              </div>
              <div className="space-y-2 text-center">
                <p className="text-3xl sm:text-4xl font-black tabular-nums tracking-tight text-slate-800 dark:text-slate-100">
                  {(sundayTotals.morningDispWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">น้ำหนัก (ตัน)</p>
              </div>
            </div>
          </div>

          {/* 2. จ่ายจัดเก็บโรง F (อยู่ระหว่าง จ่ายกะเช้า (OT วันอาทิตย์) และ จ่ายแล้วยกมา และสามารถคีย์น้ำหนักได้) */}
          <div className="p-6 rounded-2xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/30 dark:bg-slate-900 shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-all group">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-purple-500"></div>
            <div className="flex items-center justify-center gap-2.5 mb-4 mt-1">
              <div className="p-2 rounded-full bg-purple-100/70 dark:bg-slate-800 text-purple-600 dark:text-purple-400 shadow-sm">
                <Warehouse size={24} strokeWidth={2.5} />
              </div>
              <span className="text-xl font-black uppercase tracking-wide text-purple-700 dark:text-purple-300">
                จ่ายจัดเก็บโรง F
              </span>
            </div>

            {/* Inputs & Display Grid for Quantity and Weight */}
            <div className="grid grid-cols-2 gap-4">
              {/* จำนวน (แถบ) */}
              <div className="text-center border-r border-purple-200/80 dark:border-slate-800 flex flex-col justify-between">
                <div className="mb-2">
                  <div className="flex items-center justify-center">
                    <input
                      type="number"
                      min="0"
                      value={storageFQty === 0 ? '' : storageFQty}
                      placeholder="0"
                      onChange={(e) => handleUpdateStorageFQty(Number(e.target.value))}
                      className="w-full text-center text-3xl sm:text-4xl font-black tabular-nums tracking-tight text-purple-800 dark:text-purple-300 bg-white/60 dark:bg-slate-800/60 border border-purple-200 dark:border-purple-800/80 rounded-xl focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20 focus:outline-none px-2 py-1 transition-all"
                      title="ระบุจำนวน (แถบ)"
                    />
                  </div>
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  จำนวน (แถบ)
                </p>
              </div>

              {/* น้ำหนัก (ตัน) - คีย์น้ำหนักได้ */}
              <div className="text-center flex flex-col justify-between">
                <div className="mb-2">
                  <div className="flex items-center justify-center">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={storageFWeight === 0 ? '' : storageFWeight}
                      placeholder="0.00"
                      onChange={(e) => handleUpdateStorageFWeight(Number(e.target.value))}
                      className="w-full text-center text-3xl sm:text-4xl font-black tabular-nums tracking-tight text-purple-800 dark:text-purple-300 bg-white/60 dark:bg-slate-800/60 border border-purple-200 dark:border-purple-800/80 rounded-xl focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20 focus:outline-none px-2 py-1 transition-all"
                      title="คีย์น้ำหนัก (ตัน)"
                    />
                  </div>
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center justify-center gap-1">
                  <span>น้ำหนัก (ตัน)</span>
                  <span className="text-[10px] bg-purple-200/80 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 px-1.5 py-0.2 rounded font-bold">คีย์ได้</span>
                </p>
              </div>
            </div>
          </div>

          {/* 3. จ่ายแล้วยกมา */}
          <div className="p-6 rounded-2xl border border-cyan-200 dark:border-cyan-900/60 bg-cyan-50/40 dark:bg-slate-900 shadow-sm relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-all">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-cyan-400"></div>
            <div className="flex items-center justify-center gap-2.5 mb-5 mt-1">
              <div className="p-2.5 bg-white dark:bg-slate-800 rounded-full text-cyan-600 dark:text-cyan-400 shadow-sm">
                <CheckCircle size={24} strokeWidth={2.5} />
              </div>
              <p className="text-xl font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide">
                จ่ายแล้วยกมา
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center border-r border-cyan-200 dark:border-slate-800">
                <p className="text-3xl sm:text-4xl font-black text-cyan-700 dark:text-cyan-400 tabular-nums tracking-tight mb-2">
                  {sundayTotals.alreadyDispatched.toLocaleString()}
                </p>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">จำนวน (แถบ)</p>
              </div>
              <div className="text-center">
                <p className="text-3xl sm:text-4xl font-black text-cyan-700 dark:text-cyan-400 tabular-nums tracking-tight mb-2">
                  {(sundayTotals.alreadyDispatchedWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------------- */}
        {/* ROW 3: ประสิทธิภาพกะเช้า OT | ประสิทธิภาพรวม OT วันอาทิตย์ (ไม่ต้องเอากะดึกมาโชว์!) */}
        {/* ------------------------------------------------------------------------- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* ประสิทธิภาพกะเช้า OT */}
          <div className="p-5 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between mb-4 z-10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 shadow-sm text-amber-600 dark:text-amber-400">
                  <Sun size={22} strokeWidth={2.5} />
                </div>
                <div>
                  <h4 className="text-lg font-black uppercase tracking-wide text-amber-800 dark:text-amber-200">
                    ประสิทธิภาพกะเช้า OT
                  </h4>
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase">
                    <Users size={12} /> <span>พนักงาน {morningStaff.headcount} คน</span>
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-200/70 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                กะเช้า
              </span>
            </div>

            <div className="flex flex-col gap-3 z-10 mb-4">
              <div className="bg-white/60 dark:bg-slate-800/60 p-3.5 rounded-xl border border-white/60 dark:border-slate-700/50 shadow-xs">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                    <Clock size={16} className="text-amber-600" />
                    <span>ชั่วโมงรวม OT</span>
                  </div>
                  <span className="text-sm font-black text-amber-700 dark:text-amber-300">
                    {morningStaff.totalManHours.toLocaleString()} ชม.
                  </span>
                </div>
                <div className="h-px bg-slate-200/80 dark:bg-slate-700/50 mb-2.5"></div>
                <div className="flex items-center justify-between mb-1.5 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    • OT วันหยุดปกติ (8h) <span className="font-semibold text-slate-700 dark:text-slate-300">({morningStaff.normalCount} คน)</span>
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {morningHolidayOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน
                  </span>
                </div>
                {morningStaff.ot3Count > 0 && (
                  <div className="flex items-center justify-between text-xs text-amber-600 dark:text-amber-400 mb-1.5">
                    <span>
                      • OT ต่อเนื่อง (3h) <span className="font-semibold">({morningStaff.ot3Count} คน)</span>
                    </span>
                    <span className="font-bold">
                      {morningOt3Output.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-xs text-rose-500">
                  <span>
                    • OT ต่อเนื่อง (4h) <span className="font-semibold">({morningStaff.ot4Count} คน)</span>
                  </span>
                  <span className="font-bold">
                    {morningOt4Output.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 z-10">
              <div className="bg-white/80 dark:bg-slate-800/80 p-3.5 rounded-xl border border-white/70 dark:border-slate-700/60 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                  <Activity size={14} className="text-amber-600" /> Rate จริง
                </div>
                <div className="text-2xl font-black text-amber-700 dark:text-amber-300 leading-none mb-1">
                  {morningRate.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-400">ตัน/ชม. OT</div>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 p-3.5 rounded-xl border border-white/70 dark:border-slate-700/60 shadow-sm text-right">
                <div className="flex items-center justify-end gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                  <Weight size={14} className="text-amber-600" /> Productivity
                </div>
                <div className="text-2xl font-black text-amber-700 dark:text-amber-300 leading-none mb-1">
                  {morningProductivity.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-400">ตัน/คน</div>
              </div>
            </div>
          </div>

          {/* ประสิทธิภาพรวม OT วันอาทิตย์ */}
          <div className="p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between mb-4 z-10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 shadow-sm text-emerald-600 dark:text-emerald-400">
                  <TrendingUp size={22} strokeWidth={2.5} />
                </div>
                <div>
                  <h4 className="text-lg font-black uppercase tracking-wide text-emerald-800 dark:text-emerald-200">
                    ประสิทธิภาพรวม OT วันอาทิตย์
                  </h4>
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase">
                    <Users size={12} /> <span>พนักงานรวม {morningStaff.headcount} คน</span>
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-200/70 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200">
                ภาพรวม
              </span>
            </div>

            <div className="flex flex-col gap-3 z-10 mb-4">
              <div className="bg-white/60 dark:bg-slate-800/60 p-3.5 rounded-xl border border-white/60 dark:border-slate-700/50 shadow-xs">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                    <Clock size={16} className="text-emerald-600" />
                    <span>ชั่วโมง OT ทั้งหมด</span>
                  </div>
                  <span className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                    {morningStaff.totalManHours.toLocaleString()} ชม.
                  </span>
                </div>
                <div className="h-px bg-slate-200/80 dark:bg-slate-700/50 mb-2.5"></div>
                <div className="flex items-center justify-between mb-1.5 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    • OT วันหยุดปกติ (8h) <span className="font-semibold text-slate-700 dark:text-slate-300">({morningStaff.normalCount} คน)</span>
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {morningHolidayOutput.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน
                  </span>
                </div>
                {morningStaff.ot3Count > 0 && (
                  <div className="flex items-center justify-between text-xs text-amber-600 dark:text-amber-400 mb-1.5">
                    <span>
                      • OT ต่อเนื่อง (3h) <span className="font-semibold">({morningStaff.ot3Count} คน)</span>
                    </span>
                    <span className="font-bold">
                      {morningOt3Output.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-xs text-rose-500">
                  <span>
                    • OT ต่อเนื่อง (4h) <span className="font-semibold">({morningStaff.ot4Count} คน)</span>
                  </span>
                  <span className="font-bold">
                    {morningOt4Output.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ตัน
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 z-10">
              <div className="bg-white/80 dark:bg-slate-800/80 p-3.5 rounded-xl border border-white/70 dark:border-slate-700/60 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                  <Activity size={14} className="text-emerald-600" /> Rate เฉลี่ย
                </div>
                <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 leading-none mb-1">
                  {morningRate.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-400">ตัน/ชม. OT</div>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 p-3.5 rounded-xl border border-white/70 dark:border-slate-700/60 shadow-sm text-right">
                <div className="flex items-center justify-end gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                  <Weight size={14} className="text-emerald-600" /> Productivity รวม
                </div>
                <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 leading-none mb-1">
                  {morningProductivity.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-400">ตัน/คน</div>
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------------- */}
        {/* ROW 4: ความคืบหน้างานผลิต ภาพรวมความสำเร็จ และ สัดส่วนสถานะคำสั่งผลิต */}
        {/* ------------------------------------------------------------------------- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ความคืบหน้างานผลิต ภาพรวมความสำเร็จ (2 Cols) */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            <div>
              <div className="mb-4">
                <h4 className="text-lg font-black uppercase tracking-wide text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Activity size={20} className="text-indigo-600" />
                  ความคืบหน้างานผลิต ภาพรวมความสำเร็จ (รวมยอดสะสม)
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  สรุปผลงานผลิตเสร็จสิ้นเทียบกับงานค้างส่งมอบในกะวันอาทิตย์
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                {/* งานค้างปัจจุบัน */}
                <div className="bg-orange-50/70 dark:bg-slate-800/60 p-4 rounded-2xl border border-orange-100 dark:border-orange-900/40 flex flex-col justify-between">
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <div className="p-1.5 bg-white dark:bg-slate-800 rounded-full text-orange-600 dark:text-orange-400 shadow-sm">
                      <Factory size={18} strokeWidth={2.5} />
                    </div>
                    <h5 className="text-sm font-black uppercase text-slate-700 dark:text-slate-200">
                      งานค้างปัจจุบัน
                    </h5>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="border-r border-orange-200 dark:border-slate-700">
                      <p className="text-2xl font-black text-orange-700 dark:text-orange-300 tabular-nums">
                        {sundayTotals.pending.toLocaleString()}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">จำนวน (แถบ)</p>
                    </div>
                    <div>
                      <p className="text-2xl font-black text-orange-700 dark:text-orange-300 tabular-nums">
                        {(sundayTotals.pendingWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
                    </div>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-orange-200 dark:border-slate-700 space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-500 flex items-center gap-1">
                        <FileText size={11} /> ใบสั่งค้าง
                      </span>
                      <span className="font-black text-orange-700 dark:text-orange-300">
                        {sundayTotals.pendingOrders} ใบ
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">สัดส่วนงานค้าง (น้ำหนัก)</span>
                      <span className="font-black text-orange-700 dark:text-orange-300">
                        {completionChartData.find(d => d.name === 'น้ำหนัก')?.pendingPct.toFixed(0) || 0}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* ยอดจ่ายรวม */}
                <div className="bg-emerald-50/70 dark:bg-slate-800/60 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 flex flex-col justify-between">
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <div className="p-1.5 bg-white dark:bg-slate-800 rounded-full text-emerald-600 dark:text-emerald-400 shadow-sm">
                      <CheckCircle size={18} strokeWidth={2.5} />
                    </div>
                    <h5 className="text-sm font-black uppercase text-slate-700 dark:text-slate-200">
                      ยอดจ่ายรวม
                    </h5>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="border-r border-emerald-200 dark:border-slate-700">
                      <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {sundayTotals.dispatched.toLocaleString()}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">จำนวน (แถบ)</p>
                    </div>
                    <div>
                      <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {(sundayTotals.dispatchedWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">น้ำหนัก (ตัน)</p>
                    </div>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-emerald-200 dark:border-slate-700 space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-500 flex items-center gap-1">
                        <FileText size={11} /> จบงานแล้ว
                      </span>
                      <span className="font-black text-emerald-700 dark:text-emerald-300">
                        {sundayTotals.completedOrders} ใบ
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">สัดส่วนงานจบ (น้ำหนัก)</span>
                      <span className="font-black text-emerald-700 dark:text-emerald-300">
                        {completionChartData.find(d => d.name === 'น้ำหนัก')?.donePct.toFixed(0) || 0}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Horizontal Bar Chart */}
            <div className="w-full h-[160px] bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-2.5 flex items-center justify-center border border-slate-100 dark:border-slate-700/60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  layout="vertical"
                  data={completionChartData} 
                  margin={{ top: 10, right: 35, left: 5, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? "#334155" : "#e2e8f0"} />
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis 
                    dataKey="name" 
                    type="category"
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 11, fontWeight: 'bold' }} 
                    width={45}
                  />
                  <Tooltip 
                    cursor={{ fill: isDarkMode ? '#1e293b' : '#f1f5f9', opacity: 0.5 }}
                    contentStyle={{ 
                      borderRadius: '12px', 
                      border: 'none', 
                      backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
                      color: isDarkMode ? '#f8fafc' : '#0f172a',
                      boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', 
                      padding: '8px 12px', 
                      fontWeight: 'bold', 
                      fontSize: '11px'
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
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '4px', fontWeight: '800', fontSize: '11px' }} formatter={(value) => value === 'donePct' ? 'เสร็จสิ้น' : 'คงเหลือ'} />
                  <Bar dataKey="donePct" fill="#10b981" radius={[0, 4, 4, 0]} barSize={16}>
                    <LabelList 
                      dataKey="donePct" 
                      position="right" 
                      content={(props: any) => {
                        const { x, y, width, height, value, index } = props;
                        const item = completionChartData[index];
                        if (!item) return null;
                        const text = item.name === 'ใบสั่ง' 
                          ? `${item.doneVal.toLocaleString()} ${item.unit}` 
                          : `${Number(value).toFixed(0)}%`;
                        return (
                          <text x={x + width + 4} y={y + height / 2 + 4} fill={isDarkMode ? '#e2e8f0' : '#475569'} fontSize="10" fontWeight="bold">
                            {text}
                          </text>
                        );
                      }}
                    />
                  </Bar>
                  <Bar dataKey="pendingPct" fill="#f59e0b" radius={[0, 4, 4, 0]} barSize={16}>
                    <LabelList 
                      dataKey="pendingPct" 
                      position="right" 
                      content={(props: any) => {
                        const { x, y, width, height, value, index } = props;
                        const item = completionChartData[index];
                        if (!item) return null;
                        const text = item.name === 'ใบสั่ง' 
                          ? `${item.pendingVal.toLocaleString()} ${item.unit}` 
                          : `${Number(value).toFixed(0)}%`;
                        return (
                          <text x={x + width + 4} y={y + height / 2 + 4} fill={isDarkMode ? '#e2e8f0' : '#475569'} fontSize="10" fontWeight="bold">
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

          {/* สัดส่วนใบสั่งผลิต OT วันอาทิตย์ (Donut Chart - เสร็จสิ้น vs ค้างจ่าย) */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <PieChart size={20} />
              </div>
              <div>
                <h4 className="text-base font-black text-slate-800 dark:text-slate-100">
                  สัดส่วนสถานะคำสั่งผลิต OT
                </h4>
                <p className="text-xs text-slate-400">
                  วันอาทิตย์ (กะเช้า OT 100%)
                </p>
              </div>
            </div>

            <div className="relative h-[230px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={orderProportionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {orderProportionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '12px', 
                      border: 'none', 
                      backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
                      color: isDarkMode ? '#f8fafc' : '#0f172a',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                    }}
                    formatter={(val: number) => [`${val} ใบ`, 'จำนวน']}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Donut Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  TOTAL ORDERS
                </span>
                <span className="text-2xl font-black text-slate-800 dark:text-slate-100">
                  {sundayTotals.totalOrders}
                </span>
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  กะเช้า OT
                </span>
              </div>
            </div>

            {/* Donut Legend */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                <span className="text-slate-600 dark:text-slate-400 font-medium">จบงานแล้ว:</span>
                <span className="font-bold text-emerald-600 ml-auto">{sundayTotals.completedOrders}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                <span className="text-slate-600 dark:text-slate-400 font-medium">ค้างจ่าย:</span>
                <span className="font-bold text-amber-600 ml-auto">{sundayTotals.pendingOrders}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------------- */}
        {/* ROW 5: กราฟแยกรายเครื่องจักร OT วันอาทิตย์ (4 กราฟแยกออกจากกัน) */}
        {/* 1. เปอร์เซ็นต์น้ำหนักค้างจ่ายรายเครื่องจักร OT วันอาทิตย์ */}
        {/* 2. ยอดเบิกรายเครื่องจักร OT */}
        {/* 3. ยอดจ่ายรายเครื่องจักร OT */}
        {/* 4. งานค้างรายเครื่องจักร OT */}
        {/* ------------------------------------------------------------------------- */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-black uppercase tracking-wide text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Factory size={20} className="text-indigo-600" />
              รายงานกราฟรายเครื่องจักร OT วันอาทิตย์
            </h4>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
              {machineChartData.length} เครื่องจักร
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* กราฟ 1: เปอร์เซ็นต์น้ำหนักค้างจ่ายรายเครื่องจักร OT วันอาทิตย์ */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-2 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl">
                  <Percent size={20} />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-800 dark:text-slate-100">
                    เปอร์เซ็นต์น้ำหนักค้างจ่ายรายเครื่องจักร OT วันอาทิตย์
                  </h4>
                  <p className="text-xs text-slate-400">
                    สัดส่วนน้ำหนักค้างเทียบงานผลิตรายเครื่อง (% และ ตัน)
                  </p>
                </div>
              </div>

              <div className="w-full h-[290px] min-h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={machineChartData} margin={{ top: 25, right: 10, left: -20, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="6 6" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                    <XAxis 
                      dataKey="machine" 
                      interval={0}
                      angle={-45}
                      textAnchor="end"
                      height={45}
                      axisLine={false} 
                      tickLine={false} 
                      fontSize={10} 
                      fontWeight="700" 
                      tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} 
                      dy={4}
                      dx={-2}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      fontSize={10} 
                      fontWeight="bold" 
                      tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} 
                      domain={[0, 100]} 
                    />
                    <Tooltip 
                      cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 8 }} 
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none', 
                        backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
                        color: isDarkMode ? '#f8fafc' : '#0f172a', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', 
                        padding: '10px', 
                        fontWeight: 'bold', 
                        fontSize: '12px' 
                      }}
                      formatter={(value: number, _name: string, item: any) => {
                        const tons = (item.payload.pendingWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 });
                        return [`${tons} ตัน (${value.toFixed(1)}%)`, 'น้ำหนักค้าง'];
                      }}
                    />
                    <Bar 
                      dataKey="weightPercent" 
                      name="น้ำหนักค้าง (%)" 
                      fill="#f43f5e" 
                      radius={[6, 6, 0, 0]} 
                      barSize={22}
                    >
                      <LabelList 
                        dataKey="weightPercent" 
                        position="top" 
                        content={(props: any) => {
                          const { x, y, width, value, index } = props;
                          const item = machineChartData[index];
                          if (!item) return null;
                          const tons = (item.pendingWeight / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 });
                          return (
                            <text 
                              x={Number(x) + Number(width) / 2} 
                              y={Number(y) - 15} 
                              fill={isDarkMode ? '#cbd5e1' : '#475569'} 
                              textAnchor="middle" 
                              fontSize="10" 
                              fontWeight="bold"
                            >
                              <tspan x={Number(x) + Number(width) / 2} dy="0">{`${tons}t`}</tspan>
                              <tspan x={Number(x) + Number(width) / 2} dy="1.1em">{`(${Number(value).toFixed(0)}%)`}</tspan>
                            </text>
                          );
                        }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* กราฟ 2: ยอดเบิกรายเครื่องจักร OT */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
                  <Layers size={20} />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-800 dark:text-slate-100">
                    ยอดเบิกรายเครื่องจักร OT
                  </h4>
                  <p className="text-xs text-slate-400">
                    จำนวนแถบที่เบิกดำเนินการผลิตในกะ OT (แถบ)
                  </p>
                </div>
              </div>

              <div className="w-full h-[290px] min-h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={machineChartData} margin={{ top: 25, right: 10, left: -20, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="6 6" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                    <XAxis 
                      dataKey="machine" 
                      interval={0}
                      angle={-45}
                      textAnchor="end"
                      height={45}
                      axisLine={false} 
                      tickLine={false} 
                      fontSize={10} 
                      fontWeight="700" 
                      tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} 
                      dy={4}
                      dx={-2}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      fontSize={10} 
                      fontWeight="bold" 
                      tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} 
                    />
                    <Tooltip 
                      cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 8 }} 
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none', 
                        backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
                        color: isDarkMode ? '#f8fafc' : '#0f172a', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', 
                        padding: '10px', 
                        fontWeight: 'bold', 
                        fontSize: '12px' 
                      }}
                      formatter={(value: number) => [`${value.toLocaleString()} แถบ`, 'ยอดเบิก']}
                    />
                    <Bar 
                      dataKey="picked" 
                      name="ยอดเบิก (แถบ)" 
                      fill="#3b82f6" 
                      radius={[6, 6, 0, 0]} 
                      barSize={22}
                    >
                      <LabelList 
                        dataKey="picked" 
                        position="top" 
                        fill={isDarkMode ? '#cbd5e1' : '#475569'} 
                        fontSize={10} 
                        fontWeight="bold" 
                        formatter={(val: number) => val > 0 ? val.toLocaleString() : ''}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* กราฟ 3: ยอดจ่ายรายเครื่องจักร OT */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
                  <CheckCircle size={20} />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-800 dark:text-slate-100">
                    ยอดจ่ายรายเครื่องจักร OT
                  </h4>
                  <p className="text-xs text-slate-400">
                    จำนวนแถบที่จ่ายสินค้าสำเร็จในกะ OT (แถบ)
                  </p>
                </div>
              </div>

              <div className="w-full h-[290px] min-h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={machineChartData} margin={{ top: 25, right: 10, left: -20, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="6 6" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                    <XAxis 
                      dataKey="machine" 
                      interval={0}
                      angle={-45}
                      textAnchor="end"
                      height={45}
                      axisLine={false} 
                      tickLine={false} 
                      fontSize={10} 
                      fontWeight="700" 
                      tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} 
                      dy={4}
                      dx={-2}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      fontSize={10} 
                      fontWeight="bold" 
                      tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} 
                    />
                    <Tooltip 
                      cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 8 }} 
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none', 
                        backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
                        color: isDarkMode ? '#f8fafc' : '#0f172a', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', 
                        padding: '10px', 
                        fontWeight: 'bold', 
                        fontSize: '12px' 
                      }}
                      formatter={(value: number) => [`${value.toLocaleString()} แถบ`, 'ยอดจ่าย']}
                    />
                    <Bar 
                      dataKey="dispatched" 
                      name="ยอดจ่าย (แถบ)" 
                      fill="#10b981" 
                      radius={[6, 6, 0, 0]} 
                      barSize={22}
                    >
                      <LabelList 
                        dataKey="dispatched" 
                        position="top" 
                        fill={isDarkMode ? '#cbd5e1' : '#475569'} 
                        fontSize={10} 
                        fontWeight="bold" 
                        formatter={(val: number) => val > 0 ? val.toLocaleString() : ''}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* กราฟ 4: งานค้างรายเครื่องจักร OT */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-2 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
                  <Factory size={20} />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-800 dark:text-slate-100">
                    งานค้างรายเครื่องจักร OT
                  </h4>
                  <p className="text-xs text-slate-400">
                    จำนวนแถบคงค้างในกระบวนการผลิต (แถบ)
                  </p>
                </div>
              </div>

              <div className="w-full h-[290px] min-h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={machineChartData} margin={{ top: 25, right: 10, left: -20, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="6 6" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                    <XAxis 
                      dataKey="machine" 
                      interval={0}
                      angle={-45}
                      textAnchor="end"
                      height={45}
                      axisLine={false} 
                      tickLine={false} 
                      fontSize={10} 
                      fontWeight="700" 
                      tick={{ fill: isDarkMode ? '#94a3b8' : '#64748b' }} 
                      dy={4}
                      dx={-2}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      fontSize={10} 
                      fontWeight="bold" 
                      tick={{ fill: isDarkMode ? '#475569' : '#94a3b8' }} 
                    />
                    <Tooltip 
                      cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 8 }} 
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none', 
                        backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
                        color: isDarkMode ? '#f8fafc' : '#0f172a', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', 
                        padding: '10px', 
                        fontWeight: 'bold', 
                        fontSize: '12px' 
                      }}
                      formatter={(value: number) => [`${value.toLocaleString()} แถบ`, 'งานค้าง']}
                    />
                    <Bar 
                      dataKey="pending" 
                      name="งานค้าง (แถบ)" 
                      fill="#f59e0b" 
                      radius={[6, 6, 0, 0]} 
                      barSize={22}
                    >
                      <LabelList 
                        dataKey="pending" 
                        position="top" 
                        fill={isDarkMode ? '#cbd5e1' : '#475569'} 
                        fontSize={10} 
                        fontWeight="bold" 
                        formatter={(val: number) => val > 0 ? val.toLocaleString() : ''}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION: จัดการพนักงาน OT วันอาทิตย์ (เฉพาะกะเช้า - ไม่แสดงกะดึก) */}
      {/* ========================================================================= */}
      <section className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 flex items-center gap-2.5">
              <UserPlus size={22} className="text-amber-500" />
              จัดการพนักงาน OT วันอาทิตย์ (กะเช้าเท่านั้น)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              บันทึกและปรับปรุงจำนวนแรงงาน OT วันหยุด สำหรับคำนวณประสิทธิภาพ (Rate / Productivity)
            </p>
          </div>
          <button
            onClick={onNavigateToStaff}
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            ไปหน้าจัดการพนักงานหลัก &rarr;
          </button>
        </div>

        {/* Quick Add Staff for Sunday (Morning only) */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end bg-amber-50/40 dark:bg-slate-950/50 p-4 rounded-2xl border border-amber-200/60 dark:border-slate-800">
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              OT วันหยุดปกติ (8 ชม.)
            </label>
            <input
              type="number"
              min="0"
              value={sundayStaffNormalCount}
              onChange={(e) => setSundayStaffNormalCount(Number(e.target.value))}
              placeholder="เช่น 40"
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-base font-black text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              OT ต่อเนื่อง (3 ชม.)
            </label>
            <input
              type="number"
              min="0"
              value={sundayStaffOt3Count}
              onChange={(e) => setSundayStaffOt3Count(Number(e.target.value))}
              placeholder="เช่น 0"
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-base font-black text-amber-600 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              OT ต่อเนื่อง (4 ชม.)
            </label>
            <input
              type="number"
              min="0"
              value={sundayStaffOt4Count}
              onChange={(e) => setSundayStaffOt4Count(Number(e.target.value))}
              placeholder="เช่น 27"
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-base font-black text-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <button
              onClick={handleSundayAddStaff}
              disabled={sundayStaffNormalCount <= 0 && sundayStaffOt3Count <= 0 && sundayStaffOt4Count <= 0}
              className="w-full bg-amber-500 hover:bg-amber-400 active:scale-98 disabled:opacity-50 text-slate-950 font-black py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer text-sm"
            >
              <Save size={18} /> บันทึกพนักงานกะเช้า OT
            </button>
          </div>
        </div>

        {/* Morning Shift Staff Table */}
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/50 overflow-hidden">
          <div className="px-5 py-3 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/50 flex justify-between items-center">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-black text-sm">
              <Sun size={18} />
              <span>พนักงานกะเช้า OT: {morningStaff.headcount} คน</span>
            </div>
            <div className="text-xs font-bold text-amber-700 dark:text-amber-400">
              รวมชั่วโมง OT: {morningStaff.totalManHours} ชม.
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-5 py-3">กะการทำงาน</th>
                  <th className="px-5 py-3 text-center">OT วันหยุดปกติ (8 ชม.)</th>
                  <th className="px-5 py-3 text-center">OT ต่อเนื่อง (3 ชม.)</th>
                  <th className="px-5 py-3 text-center">OT ต่อเนื่อง (4 ชม.)</th>
                  <th className="px-5 py-3 text-center">Man-Hours รวม</th>
                  <th className="px-5 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {staffData
                  .filter(s => isSunday(s.date) && s.shift === 'เช้า')
                  .map(staff => {
                    const ot3 = staff.ot3Headcount ?? 0;
                    const ot4 = staff.ot4Headcount ?? staff.otHeadcount ?? 0;
                    const rowManHours = (staff.normalHeadcount * 8) + (ot3 * 3) + (ot4 * 4);
                    return (
                      <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">
                            <Sun size={14} /> กะเช้า OT วันหยุด
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="number"
                              min="0"
                              value={staff.normalHeadcount}
                              onChange={(e) => onUpdateNormalHeadcount(staff.id, Number(e.target.value))}
                              className="w-20 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-black text-slate-800 dark:text-slate-100 text-base focus:ring-2 focus:ring-amber-500 outline-none text-center"
                            />
                            <span className="text-xs text-slate-400 font-bold">คน</span>
                            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                              ({staff.normalHeadcount * 8}h)
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="number"
                              min="0"
                              value={ot3}
                              onChange={(e) => onUpdateOt3Headcount ? onUpdateOt3Headcount(staff.id, Number(e.target.value)) : null}
                              className="w-20 text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-black text-amber-600 dark:text-amber-400 text-base focus:ring-2 focus:ring-amber-500 outline-none"
                            />
                            <span className="text-xs text-slate-400 font-bold">คน</span>
                            <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                              ({ot3 * 3}h)
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="number"
                              min="0"
                              value={ot4}
                              onChange={(e) => onUpdateOt4Headcount ? onUpdateOt4Headcount(staff.id, Number(e.target.value)) : onUpdateOtHeadcount(staff.id, Number(e.target.value))}
                              className="w-20 text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-black text-rose-500 text-base focus:ring-2 focus:ring-rose-500 outline-none"
                            />
                            <span className="text-xs text-slate-400 font-bold">คน</span>
                            <span className="text-xs text-rose-500 font-bold">
                              ({ot4 * 4}h)
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span className="px-3 py-1 rounded-xl text-xs font-black bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">
                            {rowManHours.toLocaleString()} ชม.
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => onDeleteStaff(staff.id)}
                            className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-xl transition-all cursor-pointer"
                            title="ลบรายการ"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                {staffData.filter(s => isSunday(s.date) && s.shift === 'เช้า').length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-6 text-center text-slate-400 text-xs">
                      ยังไม่มีรายการพนักงานสำหรับวันอาทิตย์นี้ สามารถเพิ่มได้ผ่านแบบฟอร์มด้านบน
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION: ตารางคำสั่งผลิตในกะ OT วันอาทิตย์ (เฉพาะกะเช้า - ไม่แสดงกะดึก) */}
      {/* ========================================================================= */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Layers size={20} className="text-indigo-500" /> 
              รายการคำสั่งผลิต OT วันอาทิตย์ ({sundayProduction.length} รายการ)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              เฉพาะกะเช้า OT ไม่รวมกะดึก
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative">
              <select
                value={machineFilter}
                onChange={(e) => setMachineFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none"
              >
                <option value="all">เครื่องจักรทั้งหมด</option>
                {sundayMachines.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <button
              onClick={onNavigateToDashboard}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
            >
              ดูภาพรวมกระดานหลัก &rarr;
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-black tracking-wider border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">เครื่องจักร</th>
                <th className="px-4 py-3">กะ</th>
                <th className="px-4 py-3">เลขที่สั่งผลิต</th>
                <th className="px-4 py-3">สเปค (หนา x กว้าง)</th>
                <th className="px-4 py-3 text-right">ยอดเบิก</th>
                <th className="px-4 py-3 text-right bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300">จ่ายกะเช้า OT</th>
                <th className="px-4 py-3 text-right">จ่ายแล้วยกมา</th>
                <th className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">ยอดจ่ายรวม</th>
                <th className="px-4 py-3 text-right text-rose-600 dark:text-rose-400">งานค้าง</th>
                <th className="px-4 py-3 text-center">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sundayProduction.map((item) => (
                <React.Fragment key={item.id}>
                  <tr 
                    onClick={() => toggleRow(item.id)}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <ChevronRight 
                        size={14} 
                        className={`text-slate-400 transition-transform ${expandedRows.has(item.id) ? 'rotate-90 text-indigo-500' : ''}`} 
                      />
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 text-xs font-black">
                        {item.machine}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                        กะเช้า OT
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300 text-xs font-mono">
                      {item.orderNo}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {item.thickness} × {item.width} มม.
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-700 dark:text-slate-200">
                      {item.pickedQty.toLocaleString()} <span className="text-xs text-slate-400 font-normal">({(item.pickedWeight / 1000).toFixed(2)}t)</span>
                    </td>
                    <td className="px-4 py-3 text-right font-black bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300">
                      {(item.morningQty ?? 0) > 0 ? (
                        <>
                          {(item.morningQty ?? 0).toLocaleString()} <span className="text-xs font-normal">({((item.morningWeight ?? 0) / 1000).toFixed(2)}t)</span>
                        </>
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600 font-normal">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-cyan-600 dark:text-cyan-400">
                      {(item.alreadyDispatchedQty ?? 0) > 0 ? `${item.alreadyDispatchedQty} (${((item.alreadyDispatchedWeight ?? 0) / 1000).toFixed(2)}t)` : '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      {item.dispatchedQty > 0 ? `${item.dispatchedQty} (${(item.dispatchedWeight / 1000).toFixed(2)}t)` : '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-black text-rose-600 dark:text-rose-400">
                      {item.pendingQty > 0 ? `${item.pendingQty} (${(item.pendingWeight / 1000).toFixed(2)}t)` : '0'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        item.isComplete
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                      }`}>
                        {item.status || (item.isComplete ? 'จบงาน' : 'กำลังผลิต')}
                      </span>
                    </td>
                  </tr>

                  {/* Expandable row */}
                  {expandedRows.has(item.id) && (
                    <tr className="bg-slate-50/50 dark:bg-slate-800/20">
                      <td colSpan={10} className="px-6 py-4 border-y border-slate-100 dark:border-slate-800">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                          <div>
                            <span className="text-slate-400 font-medium">ผู้ผลิตวัสดุ:</span>
                            <p className="font-bold text-slate-800 dark:text-slate-200">{item.manufacturer || '-'}</p>
                          </div>
                          <div>
                            <span className="text-slate-400 font-medium">วันที่ผลิต:</span>
                            <p className="font-bold text-slate-800 dark:text-slate-200">{formatDisplayDate(item.date)}</p>
                          </div>
                          <div>
                            <span className="text-slate-400 font-medium">รายละเอียดการจ่าย:</span>
                            <p className="font-bold text-slate-800 dark:text-slate-200">
                              จ่ายเช้า: {item.morningQty ?? 0} | จ่ายยกมา: {item.alreadyDispatchedQty ?? 0} | รวมจ่าย: {item.dispatchedQty} แถบ
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-400 font-medium">สถานะการส่งมอบ:</span>
                            <p className={`font-bold ${item.isComplete ? 'text-emerald-500' : 'text-amber-500'}`}>
                              {item.isComplete ? 'ส่งมอบครบถ้วน 100%' : `ค้างส่ง ${item.pendingQty} แถบ`}
                            </p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}

              {sundayProduction.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <AlertCircle size={32} className="text-slate-300 dark:text-slate-600" />
                      <p className="text-sm font-bold text-slate-500">
                        ไม่พบรายการผลิตสำหรับ OT วันอาทิตย์
                      </p>
                      <p className="text-xs text-slate-400">
                        ไม่มีข้อมูลคำสั่งผลิตกะเช้าในวันอาทิตย์
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
            {sundayProduction.length > 0 && (
              <tfoot className="bg-slate-100/90 dark:bg-slate-800/90 font-black border-t-2 border-slate-300 dark:border-slate-700 text-xs">
                <tr>
                  <td colSpan={4} className="px-4 py-3 text-slate-700 dark:text-slate-200">
                    ยอดรวมทั้งหมด ({sundayProduction.length} รายการ)
                  </td>
                  <td className="px-4 py-3 text-right text-blue-700 dark:text-blue-400">
                    {sundayTotals.picked.toLocaleString()} <span className="text-[11px] font-normal">({(sundayTotals.pickedWeight / 1000).toFixed(2)}t)</span>
                  </td>
                  <td className="px-4 py-3 text-right text-amber-700 dark:text-amber-300 bg-amber-100/60 dark:bg-amber-950/40">
                    {sundayTotals.morningDispQty.toLocaleString()} <span className="text-[11px] font-normal">({(sundayTotals.morningDispWeight / 1000).toFixed(2)}t)</span>
                  </td>
                  <td className="px-4 py-3 text-right text-cyan-600 dark:text-cyan-400">
                    {sundayTotals.alreadyDispatched.toLocaleString()} <span className="text-[11px] font-normal">({(sundayTotals.alreadyDispatchedWeight / 1000).toFixed(2)}t)</span>
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-700 dark:text-emerald-400">
                    {sundayTotals.dispatched.toLocaleString()} <span className="text-[11px] font-normal">({(sundayTotals.dispatchedWeight / 1000).toFixed(2)}t)</span>
                  </td>
                  <td className="px-4 py-3 text-right text-rose-700 dark:text-rose-400">
                    {sundayTotals.pending.toLocaleString()} <span className="text-[11px] font-normal">({(sundayTotals.pendingWeight / 1000).toFixed(2)}t)</span>
                  </td>
                  <td className="px-4 py-3 text-center text-slate-500">
                    -
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* MODAL: ดูตัวอย่างรูปภาพที่สร้าง (IMAGE PREVIEW MODAL) */}
      {/* ========================================================================= */}
      {showImagePreview && generatedImageUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
                  <Check size={20} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                    สร้างรูปรายงาน OT วันอาทิตย์สำเร็จ
                  </h3>
                  <p className="text-xs text-slate-400">
                    รูปภาพขนาด Hi-Res บันทึกเรียบร้อย และไม่มีข้อมูลกะดึก
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={generatedImageUrl}
                  download="sunday-ot-dashboard.png"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
                >
                  <Download size={15} /> ดาวน์โหลดซ้ำ
                </a>
                <button
                  onClick={() => setShowImagePreview(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Modal Image Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-100 dark:bg-slate-950/80 flex items-center justify-center">
              <img 
                src={generatedImageUrl} 
                alt="Sunday OT Dashboard Report" 
                className="max-w-full h-auto rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
