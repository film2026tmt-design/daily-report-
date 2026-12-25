import React, { useState, useMemo } from 'react';
import { 
  Users, UserPlus, Calendar, CalendarDays, Sun, Moon, 
  Clock, TrendingUp, Save, Trash2, ArrowRightLeft, 
  Sparkles, Info, ExternalLink, CheckCircle2, ChevronRight
} from 'lucide-react';
import { StaffData, isSunday } from './types';

interface StaffManagementViewProps {
  staffData: StaffData[];
  onAddStaff: (
    shiftOrObj?: 'เช้า' | 'ดึก' | { shift: 'เช้า' | 'ดึก'; normalHeadcount: number; otHeadcount: number; ot1Headcount?: number; ot2Headcount?: number; ot3Headcount?: number; ot4Headcount?: number; ot5Headcount?: number; ot6Headcount?: number; date: string },
    normalCount?: number,
    otCount?: number,
    customDate?: string,
    ot3Count?: number,
    ot4Count?: number
  ) => void;
  onUpdateNormalHeadcount: (id: string, count: number) => void;
  onUpdateOtHeadcount: (id: string, count: number) => void;
  onUpdateOt1Headcount?: (id: string, count: number) => void;
  onUpdateOt2Headcount?: (id: string, count: number) => void;
  onUpdateOt3Headcount?: (id: string, count: number) => void;
  onUpdateOt4Headcount?: (id: string, count: number) => void;
  onUpdateOt5Headcount?: (id: string, count: number) => void;
  onUpdateOt6Headcount?: (id: string, count: number) => void;
  onSwapShift: (id: string) => void;
  onDeleteStaff: (id: string) => void;
  onUpdateRegularShiftHeadcount?: (shift: 'เช้า' | 'ดึก', normal: number, ot1: number, ot2: number, ot3: number, ot4: number, ot5: number, ot6: number) => void;
  onNavigateToSundayOT?: () => void;
  selectedDate?: string;
  availableDates?: string[];
  activeSubTab?: 'sunday' | 'regular' | 'all';
  onSubTabChange?: (tab: 'sunday' | 'regular' | 'all') => void;
}

export const StaffManagementView: React.FC<StaffManagementViewProps> = ({
  staffData,
  onAddStaff,
  onUpdateNormalHeadcount,
  onUpdateOtHeadcount,
  onUpdateOt1Headcount,
  onUpdateOt2Headcount,
  onUpdateOt3Headcount,
  onUpdateOt4Headcount,
  onUpdateOt5Headcount,
  onUpdateOt6Headcount,
  onSwapShift,
  onDeleteStaff,
  onUpdateRegularShiftHeadcount,
  onNavigateToSundayOT,
  selectedDate = '',
  availableDates = [],
  activeSubTab,
  onSubTabChange
}) => {
  // Tab state: 'sunday' | 'regular' | 'all'
  const [internalSubTab, setInternalSubTab] = useState<'sunday' | 'regular' | 'all'>('sunday');
  const subTab = activeSubTab !== undefined ? activeSubTab : internalSubTab;
  const setSubTab = (t: 'sunday' | 'regular' | 'all') => {
    setInternalSubTab(t);
    onSubTabChange?.(t);
  };

  // Sunday Staff Form State
  const defaultSundayDate = useMemo(() => {
    // Look for available Sundays from props or staffData
    const knownSundays = [
      ...availableDates.filter(d => isSunday(d)),
      ...staffData.map(s => s.date).filter(d => isSunday(d))
    ];
    if (knownSundays.length > 0) return knownSundays[0];
    
    // Default to a nearby Sunday
    const now = new Date();
    const day = now.getDay();
    const diff = (7 - day) % 7;
    const nextSunday = new Date(now.getTime() + diff * 86400000);
    return nextSunday.toISOString().split('T')[0];
  }, [availableDates, staffData]);

  const [sundayDate, setSundayDate] = useState<string>(defaultSundayDate);

  // Format Thai Date string
  const formatThaiDate = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const d = new Date(year, month, day);
        return d.toLocaleDateString('th-TH', {
          weekday: 'long',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      }
      const d = new Date(dateStr);
      return d.toLocaleDateString('th-TH', {
        weekday: 'long',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  // Sunday staff list
  const sundayStaffList = useMemo(() => {
    return staffData.filter(s => isSunday(s.date));
  }, [staffData]);

  // Regular staff list
  const regularStaffList = useMemo(() => {
    return staffData.filter(s => !isSunday(s.date));
  }, [staffData]);

  // Sunday summary metrics
  const sundayMetrics = useMemo(() => {
    const list = sundayStaffList.filter(s => s.shift === 'เช้า');
    const first = list[0];
    const normalCount = list.reduce((sum, s) => sum + s.normalHeadcount, 0);
    const ot3Count = list.reduce((sum, s) => sum + (s.ot3Headcount ?? 0), 0);
    const ot4Count = list.reduce((sum, s) => sum + (s.ot4Headcount ?? s.otHeadcount ?? 0), 0);
    const totalHeadcount = list.reduce((sum, s) => sum + Math.max(s.normalHeadcount, (s.ot3Headcount ?? 0) + (s.ot4Headcount ?? s.otHeadcount ?? 0)), 0);
    const normalHours = normalCount * 8;
    const ot3Hours = ot3Count * 3;
    const ot4Hours = ot4Count * 4;
    const otHours = ot3Hours + ot4Hours;
    const totalManHours = normalHours + otHours;

    const defaultNormal = 40;
    const defaultOt3 = 0;
    const defaultOt4 = 27;

    return {
      id: first?.id,
      recordsCount: list.length,
      totalHeadcount: totalHeadcount || (list.length > 0 ? (totalHeadcount || defaultNormal) : defaultNormal),
      normalCount: normalCount || (list.length > 0 ? normalCount : defaultNormal),
      ot3Count: ot3Count || (list.length > 0 ? ot3Count : defaultOt3),
      ot4Count: ot4Count || (list.length > 0 ? ot4Count : defaultOt4),
      otCount: (ot3Count + ot4Count) || (list.length > 0 ? (ot3Count + ot4Count) : (defaultOt3 + defaultOt4)),
      normalHours: normalHours || (list.length > 0 ? normalHours : defaultNormal * 8),
      ot3Hours: ot3Hours || (list.length > 0 ? ot3Hours : defaultOt3 * 3),
      ot4Hours: ot4Hours || (list.length > 0 ? ot4Hours : defaultOt4 * 4),
      otHours: otHours || (list.length > 0 ? otHours : (defaultOt3 * 3 + defaultOt4 * 4)),
      totalManHours: totalManHours || (list.length > 0 ? totalManHours : (defaultNormal * 8 + defaultOt3 * 3 + defaultOt4 * 4))
    };
  }, [sundayStaffList]);

  const handleUpdateSundayShift = (normal: number, ot3: number, ot4: number) => {
    if (sundayMetrics.id) {
      onUpdateNormalHeadcount(sundayMetrics.id, normal);
      if (onUpdateOt3Headcount) {
        onUpdateOt3Headcount(sundayMetrics.id, ot3);
      }
      if (onUpdateOt4Headcount) {
        onUpdateOt4Headcount(sundayMetrics.id, ot4);
      } else {
        onUpdateOtHeadcount(sundayMetrics.id, ot4);
      }
    } else {
      onAddStaff({ 
        shift: 'เช้า', 
        normalHeadcount: normal, 
        otHeadcount: ot4, 
        ot3Headcount: ot3, 
        ot4Headcount: ot4, 
        date: sundayDate || '2026-02-01' 
      });
    }
  };

  // Regular morning & night shift metrics
  const computeRegularShiftMetrics = (shift: 'เช้า' | 'ดึก', defaultNormal: number, defaultOt3: number) => {
    const list = regularStaffList.filter(s => s.shift === shift);
    const first = list[0];
    const normal = list.reduce((sum, s) => sum + s.normalHeadcount, 0) || (list.length === 0 ? defaultNormal : 0);
    const ot1 = list.reduce((sum, s) => sum + (s.ot1Headcount ?? 0), 0);
    const ot2 = list.reduce((sum, s) => sum + (s.ot2Headcount ?? 0), 0);
    const ot3 = list.reduce((sum, s) => sum + (s.ot3Headcount ?? s.otHeadcount ?? 0), 0) || (list.length === 0 ? defaultOt3 : 0);
    const ot4 = list.reduce((sum, s) => sum + (s.ot4Headcount ?? 0), 0);
    const ot5 = list.reduce((sum, s) => sum + (s.ot5Headcount ?? 0), 0);
    const ot6 = list.reduce((sum, s) => sum + (s.ot6Headcount ?? 0), 0);
    const totalOtHeadcount = ot1 + ot2 + ot3 + ot4 + ot5 + ot6;
    const ot1Hours = ot1 * 1;
    const ot2Hours = ot2 * 2;
    const ot3Hours = ot3 * 3;
    const ot4Hours = ot4 * 4;
    const ot5Hours = ot5 * 5;
    const ot6Hours = ot6 * 6;
    const otHours = ot1Hours + ot2Hours + ot3Hours + ot4Hours + ot5Hours + ot6Hours;
    const normalHours = normal * 8;
    const manHours = normalHours + otHours;
    const totalCount = normal > 0 ? normal : Math.max(ot1, ot2, ot3, ot4, ot5, ot6);

    return {
      id: first?.id,
      normalHeadcount: normal,
      ot1Headcount: ot1,
      ot2Headcount: ot2,
      ot3Headcount: ot3,
      ot4Headcount: ot4,
      ot5Headcount: ot5,
      ot6Headcount: ot6,
      totalOtHeadcount,
      totalCount,
      ot1Hours,
      ot2Hours,
      ot3Hours,
      ot4Hours,
      ot5Hours,
      ot6Hours,
      otHours,
      normalHours,
      manHours
    };
  };

  const regularMorning = useMemo(() => computeRegularShiftMetrics('เช้า', 22, 22), [regularStaffList]);
  const regularNight = useMemo(() => computeRegularShiftMetrics('ดึก', 10, 10), [regularStaffList]);

  const formatActiveOtSummary = (m: typeof regularMorning) => {
    const parts: string[] = [];
    if (m.ot1Headcount > 0) parts.push(`1h: ${m.ot1Headcount} คน`);
    if (m.ot2Headcount > 0) parts.push(`2h: ${m.ot2Headcount} คน`);
    if (m.ot3Headcount > 0) parts.push(`3h: ${m.ot3Headcount} คน`);
    if (m.ot4Headcount > 0) parts.push(`4h: ${m.ot4Headcount} คน`);
    if (m.ot5Headcount > 0) parts.push(`5h: ${m.ot5Headcount} คน`);
    if (m.ot6Headcount > 0) parts.push(`6h: ${m.ot6Headcount} คน`);
    return parts.length > 0 ? `(${parts.join(', ')})` : '(ไม่มี OT)';
  };

  const regularTotal = useMemo(() => {
    return {
      morningCount: regularMorning.totalCount,
      nightCount: regularNight.totalCount,
      totalHeadcount: regularMorning.totalCount + regularNight.totalCount,
      totalOtHours: regularMorning.otHours + regularNight.otHours,
      totalManHours: regularMorning.manHours + regularNight.manHours
    };
  }, [regularMorning, regularNight]);

  const handleUpdateMorning = (normal: number, ot1: number, ot2: number, ot3: number, ot4: number, ot5: number, ot6: number) => {
    if (onUpdateRegularShiftHeadcount) {
      onUpdateRegularShiftHeadcount('เช้า', normal, ot1, ot2, ot3, ot4, ot5, ot6);
    } else if (regularMorning.id) {
      onUpdateNormalHeadcount(regularMorning.id, normal);
      onUpdateOt1Headcount?.(regularMorning.id, ot1);
      onUpdateOt2Headcount?.(regularMorning.id, ot2);
      onUpdateOt3Headcount?.(regularMorning.id, ot3);
      onUpdateOt4Headcount?.(regularMorning.id, ot4);
      onUpdateOt5Headcount?.(regularMorning.id, ot5);
      onUpdateOt6Headcount?.(regularMorning.id, ot6);
      onUpdateOtHeadcount(regularMorning.id, ot3);
    } else {
      onAddStaff({ shift: 'เช้า', normalHeadcount: normal, otHeadcount: ot3, ot1Headcount: ot1, ot2Headcount: ot2, ot3Headcount: ot3, ot4Headcount: ot4, ot5Headcount: ot5, ot6Headcount: ot6, date: '2026-01-26' });
    }
  };

  const handleUpdateNight = (normal: number, ot1: number, ot2: number, ot3: number, ot4: number, ot5: number, ot6: number) => {
    if (onUpdateRegularShiftHeadcount) {
      onUpdateRegularShiftHeadcount('ดึก', normal, ot1, ot2, ot3, ot4, ot5, ot6);
    } else if (regularNight.id) {
      onUpdateNormalHeadcount(regularNight.id, normal);
      onUpdateOt1Headcount?.(regularNight.id, ot1);
      onUpdateOt2Headcount?.(regularNight.id, ot2);
      onUpdateOt3Headcount?.(regularNight.id, ot3);
      onUpdateOt4Headcount?.(regularNight.id, ot4);
      onUpdateOt5Headcount?.(regularNight.id, ot5);
      onUpdateOt6Headcount?.(regularNight.id, ot6);
      onUpdateOtHeadcount(regularNight.id, ot3);
    } else {
      onAddStaff({ shift: 'ดึก', normalHeadcount: normal, otHeadcount: ot3, ot1Headcount: ot1, ot2Headcount: ot2, ot3Headcount: ot3, ot4Headcount: ot4, ot5Headcount: ot5, ot6Headcount: ot6, date: '2026-01-26' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Sub Navigation */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                Staff & Overtime Hub
              </span>
              <span className="text-xs text-slate-400">• อัปเดตข้อมูลกำลังพลเพื่อคำนวณ Rate และ Productivity</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
              <Users className="text-indigo-600 dark:text-indigo-400" size={26} />
              ระบบจัดการพนักงาน (OT)
            </h2>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl self-start md:self-auto gap-1 border border-slate-200 dark:border-slate-700">
            <button
              id="tab-staff-regular"
              onClick={() => setSubTab('regular')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                subTab === 'regular'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users size={15} />
              <span>วันทำงานปกติ (จ.-ส.)</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                subTab === 'regular' ? 'bg-indigo-700 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}>
                {regularTotal.totalHeadcount} คน
              </span>
            </button>

            <button
              id="tab-staff-sunday"
              onClick={() => setSubTab('sunday')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                subTab === 'sunday'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun size={15} />
              <span>พนักงาน OT วันอาทิตย์</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                subTab === 'sunday' ? 'bg-amber-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}>
                {sundayStaffList.length}
              </span>
            </button>

            <button
              id="tab-staff-all"
              onClick={() => setSubTab('all')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                subTab === 'all'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>ทั้งหมด</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                subTab === 'all' ? 'bg-slate-700 dark:bg-slate-300 text-white dark:text-slate-900' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}>
                {staffData.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. SUNDAY OVERTIME STAFF MANAGEMENT (แท็บจัดการพนักงาน OT วันอาทิตย์) */}
      {/* ========================================================================= */}
      {subTab === 'sunday' && (
        <div className="space-y-6">
          {/* Sunday OT KPI Banner Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-950/30 dark:to-slate-900 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  กำลังพลกะเช้า OT รวม
                </span>
                <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  <Sun size={16} />
                </div>
              </div>
              <p className="text-3xl font-black text-amber-900 dark:text-amber-200 tabular-nums">
                {sundayMetrics.totalHeadcount} <span className="text-sm font-bold text-amber-700 dark:text-amber-400">คน</span>
              </p>
              <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-1">
                เฉพาะกะเช้าวันหยุด (ไม่มีกะดึก)
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/30 dark:to-slate-900 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  OT วันหยุดปกติ (8 ชม.)
                </span>
                <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                  <Clock size={16} />
                </div>
              </div>
              <p className="text-3xl font-black text-emerald-900 dark:text-emerald-200 tabular-nums">
                {sundayMetrics.normalCount} <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">คน</span>
              </p>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-1">
                รวม {sundayMetrics.normalHours} Man-Hours
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-950/30 dark:to-slate-900 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  OT ต่อเนื่อง (3 ชม.)
                </span>
                <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  <Clock size={16} />
                </div>
              </div>
              <p className="text-3xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                {sundayMetrics.ot3Count} <span className="text-sm font-bold text-amber-700 dark:text-amber-400">คน</span>
              </p>
              <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-1">
                รวม {sundayMetrics.ot3Hours} Man-Hours
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-gradient-to-br from-rose-50 to-rose-100/50 dark:from-rose-950/30 dark:to-slate-900 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                  OT ต่อเนื่อง (4 ชม.)
                </span>
                <div className="p-1.5 rounded-lg bg-rose-500/20 text-rose-700 dark:text-rose-300">
                  <Sparkles size={16} />
                </div>
              </div>
              <p className="text-3xl font-black text-rose-900 dark:text-rose-200 tabular-nums">
                {sundayMetrics.ot4Count} <span className="text-sm font-bold text-rose-700 dark:text-rose-400">คน</span>
              </p>
              <p className="text-[11px] text-rose-700/80 dark:text-rose-400/80 mt-1">
                รวม {sundayMetrics.ot4Hours} Man-Hours
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50 to-indigo-100/50 dark:from-indigo-950/30 dark:to-slate-900 shadow-xs sm:col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
                  ชั่วโมงรวม OT (Man-Hours)
                </span>
                <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                  <TrendingUp size={16} />
                </div>
              </div>
              <p className="text-3xl font-black text-indigo-900 dark:text-indigo-200 tabular-nums">
                {sundayMetrics.totalManHours.toLocaleString()} <span className="text-sm font-bold text-indigo-700 dark:text-indigo-400">ชม.</span>
              </p>
              <p className="text-[11px] text-indigo-700/80 dark:text-indigo-400/80 mt-1">
                ใช้คำนวณ Rate และ Productivity
              </p>
            </div>
          </div>

          {/* Sunday Shift Card (เหมือนช่องกะเช้า/กะดึก ปรับให้เข้ากับกะเช้า OT วันอาทิตย์) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-amber-300 dark:border-amber-800/80 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-amber-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 flex items-center justify-center shadow-xs">
                    <Sun size={22} />
                  </div>
                  <div>
                    <h4 className="font-black text-lg text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      กะเช้า
                      <span className="text-xs font-normal text-slate-400">(08:00 - 20:00)</span>
                    </h4>
                    <p className="text-xs text-amber-700 dark:text-amber-400 font-bold">วันอาทิตย์ (OT วันหยุด)</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {onNavigateToSundayOT && (
                    <button
                      type="button"
                      onClick={onNavigateToSundayOT}
                      className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 hover:text-amber-800 hover:underline cursor-pointer"
                    >
                      <span>ดูหน้าจอ Sunday OT Hub</span>
                      <ExternalLink size={14} />
                    </button>
                  )}
                  <span className="px-3 py-1.5 rounded-full text-xs font-black bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
                    รวม {sundayMetrics.totalHeadcount} คน
                  </span>
                </div>
              </div>

              {/* Single line input for headcount with enlarged text size */}
              <div className="mt-5 p-5 rounded-2xl bg-amber-50/50 dark:bg-slate-800/40 border border-amber-200/80 dark:border-slate-700/60">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  {/* Normal Holiday Headcount */}
                  <div className="flex items-center gap-3">
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      จำนวนคน (8 ชม.):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        value={sundayMetrics.normalCount}
                        onChange={(e) => handleUpdateSundayShift(Number(e.target.value), sundayMetrics.ot3Count, sundayMetrics.ot4Count)}
                        className="w-24 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-center font-black text-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-xs"
                      />
                      <span className="text-sm text-slate-500 font-bold">คน</span>
                    </div>
                  </div>

                  {/* Continuous OT Headcount (3h) */}
                  <div className="flex items-center gap-3">
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      จำนวนคน OT ต่อเนื่อง (3 ชม.):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        value={sundayMetrics.ot3Count}
                        onChange={(e) => handleUpdateSundayShift(sundayMetrics.normalCount, Number(e.target.value), sundayMetrics.ot4Count)}
                        className="w-24 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-center font-black text-lg text-amber-600 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-xs"
                      />
                      <span className="text-sm text-slate-500 font-bold">คน</span>
                    </div>
                  </div>

                  {/* Continuous OT Headcount (4h) */}
                  <div className="flex items-center gap-3">
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      จำนวนคน OT ต่อเนื่อง (4 ชม.):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        value={sundayMetrics.ot4Count}
                        onChange={(e) => handleUpdateSundayShift(sundayMetrics.normalCount, sundayMetrics.ot3Count, Number(e.target.value))}
                        className="w-24 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-center font-black text-lg text-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500 shadow-xs"
                      />
                      <span className="text-sm text-slate-500 font-bold">คน</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Realtime Calculation Footer */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">ชั่วโมง OT รวม:</span>
                <span className="font-black text-rose-500">
                  {sundayMetrics.otHours} ชม.
                </span>
                <span className="text-slate-400 text-xs">({sundayMetrics.ot3Count} คน × 3 ชม. + {sundayMetrics.ot4Count} คน × 4 ชม.)</span>
              </div>
              <div className="flex items-center gap-2 font-black text-slate-700 dark:text-slate-200">
                <span className="text-slate-400 font-medium">Man-Hours รวม:</span>
                <span className="text-amber-700 dark:text-amber-400 text-base">{sundayMetrics.totalManHours.toLocaleString()} ชม.</span>
              </div>
            </div>
          </div>

          {/* Sunday Staff Table Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 bg-amber-50/60 dark:bg-amber-950/20 border-b border-amber-100 dark:border-amber-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sun size={18} className="text-amber-600" />
                <h4 className="font-black text-slate-800 dark:text-slate-100 text-sm">
                  รายการพนักงาน OT วันอาทิตย์
                </h4>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                สามารถแก้ไขจำนวนคนในช่องตัวเลขได้โดยตรง ระบบจะอัปเดตชั่วโมง OT อัตโนมัติ
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-black tracking-wider border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3">กะการทำงาน</th>
                    <th className="px-4 py-3 text-center">OT วันหยุดปกติ (8 ชม.)</th>
                    <th className="px-4 py-3 text-center">OT ต่อเนื่อง (3 ชม.)</th>
                    <th className="px-4 py-3 text-center">OT ต่อเนื่อง (4 ชม.)</th>
                    <th className="px-4 py-3 text-center">Man-Hours รวม</th>
                    <th className="px-4 py-3 text-center">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sundayStaffList.map(staff => {
                    const ot3 = staff.ot3Headcount ?? 0;
                    const ot4 = staff.ot4Headcount ?? staff.otHeadcount ?? 0;
                    const totalHours = (staff.normalHeadcount * 8) + (ot3 * 3) + (ot4 * 4);
                    return (
                      <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">
                            <Sun size={14} /> กะเช้า OT วันหยุด
                          </span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="number"
                              min="0"
                              value={staff.normalHeadcount}
                              onChange={(e) => onUpdateNormalHeadcount(staff.id, Number(e.target.value))}
                              className="w-20 text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 font-black text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-amber-500 outline-none text-base shadow-xs"
                            />
                            <span className="text-xs text-slate-500 font-bold">คน</span>
                            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                              ({staff.normalHeadcount * 8}h)
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="number"
                              min="0"
                              value={ot3}
                              onChange={(e) => onUpdateOt3Headcount ? onUpdateOt3Headcount(staff.id, Number(e.target.value)) : null}
                              className="w-20 text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 font-black text-amber-600 dark:text-amber-400 focus:ring-2 focus:ring-amber-500 outline-none text-base shadow-xs"
                            />
                            <span className="text-xs text-slate-500 font-bold">คน</span>
                            <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                              ({ot3 * 3}h)
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="number"
                              min="0"
                              value={ot4}
                              onChange={(e) => onUpdateOt4Headcount ? onUpdateOt4Headcount(staff.id, Number(e.target.value)) : onUpdateOtHeadcount(staff.id, Number(e.target.value))}
                              className="w-20 text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 font-black text-rose-500 focus:ring-2 focus:ring-rose-500 outline-none text-base shadow-xs"
                            />
                            <span className="text-xs text-slate-500 font-bold">คน</span>
                            <span className="text-xs text-rose-500 font-bold">
                              ({ot4 * 4}h)
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">
                            {totalHours.toLocaleString()} ชม.
                          </span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <button
                            onClick={() => onDeleteStaff(staff.id)}
                            className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-xl transition-all cursor-pointer"
                            title="ลบข้อมูลพนักงาน"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {sundayStaffList.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                        <Sun size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                        <p className="font-bold text-slate-600 dark:text-slate-300">ยังไม่มีข้อมูลพนักงาน OT วันอาทิตย์</p>
                        <p className="text-xs text-slate-400 mt-1">กรอกข้อมูลในแบบฟอร์มด้านบนเพื่อบันทึกพนักงานวันอาทิตย์</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. REGULAR STAFF MANAGEMENT (วันทำงานปกติ จันทร์ - เสาร์) */}
      {/* ========================================================================= */}
      {subTab === 'regular' && (
        <div className="space-y-6">
          {/* Summary KPI Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                <Users size={24} />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">กำลังคนรวมวันปกติ</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">
                    {regularTotal.totalHeadcount}
                  </span>
                  <span className="text-xs text-slate-500 font-bold">คน</span>
                </div>
                <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  เช้า {regularMorning.totalCount} คน • ดึก {regularNight.totalCount} คน
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Clock size={24} />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">ชั่วโมง OT รวม (1h–6h)</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                    {regularTotal.totalOtHours}
                  </span>
                  <span className="text-xs text-slate-500 font-bold">ชั่วโมง</span>
                </div>
                <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  เช้า {regularMorning.otHours} ชม. • ดึก {regularNight.otHours} ชม.
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <TrendingUp size={24} />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">รวม Man-Hours ทั้งสิ้น</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    {regularTotal.totalManHours}
                  </span>
                  <span className="text-xs text-slate-500 font-bold">Man-Hours</span>
                </div>
                <div className="text-[11px] font-semibold text-slate-500">
                  เช้า {regularMorning.manHours} ชม. • ดึก {regularNight.manHours} ชม.
                </div>
              </div>
            </div>
          </div>

          {/* Morning & Night Shift Boxes */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* ช่องกะเช้า */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                      <Sun size={20} />
                    </div>
                    <div>
                      <h4 className="font-black text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        กะเช้า
                        <span className="text-xs font-normal text-slate-400">(08:00 - 20:00)</span>
                      </h4>
                      <p className="text-xs text-slate-500">วันทำงานปกติ จันทร์ - เสาร์</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                      รวม {regularMorning.totalCount} คน
                    </span>
                  </div>
                </div>

                {/* Inputs Grid: Normal (8h), OT 1h - 6h */}
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* Normal 8h */}
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        ปกติ (8 ชม.)
                      </label>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        {regularMorning.normalHours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularMorning.normalHeadcount}
                        onChange={(e) => handleUpdateMorning(
                          Number(e.target.value),
                          regularMorning.ot1Headcount,
                          regularMorning.ot2Headcount,
                          regularMorning.ot3Headcount,
                          regularMorning.ot4Headcount,
                          regularMorning.ot5Headcount,
                          regularMorning.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-center font-black text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 1h */}
                  <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                        OT ต่อเนื่อง (1 ชม.)
                      </label>
                      <span className="text-[10px] text-sky-600 dark:text-sky-400 font-bold">
                        {regularMorning.ot1Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularMorning.ot1Headcount}
                        onChange={(e) => handleUpdateMorning(
                          regularMorning.normalHeadcount,
                          Number(e.target.value),
                          regularMorning.ot2Headcount,
                          regularMorning.ot3Headcount,
                          regularMorning.ot4Headcount,
                          regularMorning.ot5Headcount,
                          regularMorning.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-sky-700 dark:text-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 2h */}
                  <div className="p-3 rounded-xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                        OT ต่อเนื่อง (2 ชม.)
                      </label>
                      <span className="text-[10px] text-violet-600 dark:text-violet-400 font-bold">
                        {regularMorning.ot2Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularMorning.ot2Headcount}
                        onChange={(e) => handleUpdateMorning(
                          regularMorning.normalHeadcount,
                          regularMorning.ot1Headcount,
                          Number(e.target.value),
                          regularMorning.ot3Headcount,
                          regularMorning.ot4Headcount,
                          regularMorning.ot5Headcount,
                          regularMorning.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-violet-300 dark:border-violet-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-violet-700 dark:text-violet-300 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 3h */}
                  <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        OT ต่อเนื่อง (3 ชม.)
                      </label>
                      <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">
                        {regularMorning.ot3Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularMorning.ot3Headcount}
                        onChange={(e) => handleUpdateMorning(
                          regularMorning.normalHeadcount,
                          regularMorning.ot1Headcount,
                          regularMorning.ot2Headcount,
                          Number(e.target.value),
                          regularMorning.ot4Headcount,
                          regularMorning.ot5Headcount,
                          regularMorning.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-rose-700 dark:text-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 4h */}
                  <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        OT ต่อเนื่อง (4 ชม.)
                      </label>
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                        {regularMorning.ot4Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularMorning.ot4Headcount}
                        onChange={(e) => handleUpdateMorning(
                          regularMorning.normalHeadcount,
                          regularMorning.ot1Headcount,
                          regularMorning.ot2Headcount,
                          regularMorning.ot3Headcount,
                          Number(e.target.value),
                          regularMorning.ot5Headcount,
                          regularMorning.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-amber-700 dark:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 5h */}
                  <div className="p-3 rounded-xl bg-orange-50/60 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-orange-700 dark:text-orange-300">
                        OT ต่อเนื่อง (5 ชม.)
                      </label>
                      <span className="text-[10px] text-orange-600 dark:text-orange-400 font-bold">
                        {regularMorning.ot5Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularMorning.ot5Headcount}
                        onChange={(e) => handleUpdateMorning(
                          regularMorning.normalHeadcount,
                          regularMorning.ot1Headcount,
                          regularMorning.ot2Headcount,
                          regularMorning.ot3Headcount,
                          regularMorning.ot4Headcount,
                          Number(e.target.value),
                          regularMorning.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-orange-700 dark:text-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 6h */}
                  <div className="p-3 rounded-xl bg-fuchsia-50/60 dark:bg-fuchsia-950/20 border border-fuchsia-100 dark:border-fuchsia-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-fuchsia-700 dark:text-fuchsia-300">
                        OT ต่อเนื่อง (6 ชม.)
                      </label>
                      <span className="text-[10px] text-fuchsia-600 dark:text-fuchsia-400 font-bold">
                        {regularMorning.ot6Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularMorning.ot6Headcount}
                        onChange={(e) => handleUpdateMorning(
                          regularMorning.normalHeadcount,
                          regularMorning.ot1Headcount,
                          regularMorning.ot2Headcount,
                          regularMorning.ot3Headcount,
                          regularMorning.ot4Headcount,
                          regularMorning.ot5Headcount,
                          Number(e.target.value)
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-fuchsia-300 dark:border-fuchsia-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-fuchsia-700 dark:text-fuchsia-300 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Realtime Calculation Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-500">ชั่วโมง OT รวม:</span>
                  <span className="font-black text-amber-600 dark:text-amber-400">
                    {regularMorning.otHours} ชม.
                  </span>
                  <span className="text-slate-400 text-[10px]">
                    {formatActiveOtSummary(regularMorning)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-300">
                  <span className="text-slate-400">Man-Hours:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-black">{regularMorning.manHours} ชม.</span>
                </div>
              </div>
            </div>

            {/* ช่องกะดึก */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-400 flex items-center justify-center">
                      <Moon size={20} />
                    </div>
                    <div>
                      <h4 className="font-black text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        กะดึก
                        <span className="text-xs font-normal text-slate-400">(20:00 - 08:00)</span>
                      </h4>
                      <p className="text-xs text-slate-500">วันทำงานปกติ จันทร์ - เสาร์</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-full text-xs font-black bg-indigo-100 dark:bg-indigo-900/40 text-indigo-800 dark:text-indigo-300">
                      รวม {regularNight.totalCount} คน
                    </span>
                  </div>
                </div>

                {/* Inputs Grid: Normal (8h), OT 1h - 6h */}
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* Normal 8h */}
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        ปกติ (8 ชม.)
                      </label>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        {regularNight.normalHours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularNight.normalHeadcount}
                        onChange={(e) => handleUpdateNight(
                          Number(e.target.value),
                          regularNight.ot1Headcount,
                          regularNight.ot2Headcount,
                          regularNight.ot3Headcount,
                          regularNight.ot4Headcount,
                          regularNight.ot5Headcount,
                          regularNight.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-center font-black text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 1h */}
                  <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                        OT ต่อเนื่อง (1 ชม.)
                      </label>
                      <span className="text-[10px] text-sky-600 dark:text-sky-400 font-bold">
                        {regularNight.ot1Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularNight.ot1Headcount}
                        onChange={(e) => handleUpdateNight(
                          regularNight.normalHeadcount,
                          Number(e.target.value),
                          regularNight.ot2Headcount,
                          regularNight.ot3Headcount,
                          regularNight.ot4Headcount,
                          regularNight.ot5Headcount,
                          regularNight.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-sky-700 dark:text-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 2h */}
                  <div className="p-3 rounded-xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                        OT ต่อเนื่อง (2 ชม.)
                      </label>
                      <span className="text-[10px] text-violet-600 dark:text-violet-400 font-bold">
                        {regularNight.ot2Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularNight.ot2Headcount}
                        onChange={(e) => handleUpdateNight(
                          regularNight.normalHeadcount,
                          regularNight.ot1Headcount,
                          Number(e.target.value),
                          regularNight.ot3Headcount,
                          regularNight.ot4Headcount,
                          regularNight.ot5Headcount,
                          regularNight.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-violet-300 dark:border-violet-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-violet-700 dark:text-violet-300 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 3h */}
                  <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        OT ต่อเนื่อง (3 ชม.)
                      </label>
                      <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">
                        {regularNight.ot3Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularNight.ot3Headcount}
                        onChange={(e) => handleUpdateNight(
                          regularNight.normalHeadcount,
                          regularNight.ot1Headcount,
                          regularNight.ot2Headcount,
                          Number(e.target.value),
                          regularNight.ot4Headcount,
                          regularNight.ot5Headcount,
                          regularNight.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-rose-700 dark:text-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 4h */}
                  <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        OT ต่อเนื่อง (4 ชม.)
                      </label>
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                        {regularNight.ot4Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularNight.ot4Headcount}
                        onChange={(e) => handleUpdateNight(
                          regularNight.normalHeadcount,
                          regularNight.ot1Headcount,
                          regularNight.ot2Headcount,
                          regularNight.ot3Headcount,
                          Number(e.target.value),
                          regularNight.ot5Headcount,
                          regularNight.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-amber-700 dark:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 5h */}
                  <div className="p-3 rounded-xl bg-orange-50/60 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-orange-700 dark:text-orange-300">
                        OT ต่อเนื่อง (5 ชม.)
                      </label>
                      <span className="text-[10px] text-orange-600 dark:text-orange-400 font-bold">
                        {regularNight.ot5Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularNight.ot5Headcount}
                        onChange={(e) => handleUpdateNight(
                          regularNight.normalHeadcount,
                          regularNight.ot1Headcount,
                          regularNight.ot2Headcount,
                          regularNight.ot3Headcount,
                          regularNight.ot4Headcount,
                          Number(e.target.value),
                          regularNight.ot6Headcount
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-orange-700 dark:text-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>

                  {/* OT 6h */}
                  <div className="p-3 rounded-xl bg-fuchsia-50/60 dark:bg-fuchsia-950/20 border border-fuchsia-100 dark:border-fuchsia-900/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-fuchsia-700 dark:text-fuchsia-300">
                        OT ต่อเนื่อง (6 ชม.)
                      </label>
                      <span className="text-[10px] text-fuchsia-600 dark:text-fuchsia-400 font-bold">
                        {regularNight.ot6Hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={regularNight.ot6Headcount}
                        onChange={(e) => handleUpdateNight(
                          regularNight.normalHeadcount,
                          regularNight.ot1Headcount,
                          regularNight.ot2Headcount,
                          regularNight.ot3Headcount,
                          regularNight.ot4Headcount,
                          regularNight.ot5Headcount,
                          Number(e.target.value)
                        )}
                        className="w-full bg-white dark:bg-slate-900 border border-fuchsia-300 dark:border-fuchsia-700/60 rounded-lg px-2 py-1.5 text-center font-black text-base text-fuchsia-700 dark:text-fuchsia-300 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                      />
                      <span className="text-[11px] text-slate-400 font-bold">คน</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Realtime Calculation Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-500">ชั่วโมง OT รวม:</span>
                  <span className="font-black text-indigo-600 dark:text-indigo-400">
                    {regularNight.otHours} ชม.
                  </span>
                  <span className="text-slate-400 text-[10px]">
                    {formatActiveOtSummary(regularNight)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-300">
                  <span className="text-slate-400">Man-Hours:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-black">{regularNight.manHours} ชม.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Real-Time Sync Notice */}
          <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 flex items-center gap-3">
            <CheckCircle2 size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <p className="text-xs text-slate-600 dark:text-slate-300">
              ข้อมูลจำนวนคนกะเช้าและกะดึก พร้อม OT ต่อเนื่อง (1–6 ชม.) จะเชื่อมโยงคำนวณเข้าสู่ไซด์บาร์ <span className="font-bold text-indigo-600 dark:text-indigo-400">เช้า {regularMorning.totalCount} / ดึก {regularNight.totalCount} คน • OT {regularTotal.totalOtHours} ชม.</span> และอัตราประสิทธิภาพในแดชบอร์ดงานผลิตทันทีโดยอัตโนมัติ (แสดงเฉพาะช่วง OT ที่กรอกข้อมูล)
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. ALL STAFF TABLE (แสดงพนักงานทั้งหมด) */}
      {/* ========================================================================= */}
      {subTab === 'all' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
              <Users size={18} className="text-indigo-600" />
              รายชื่อบันทึกพนักงานทั้งหมด ({staffData.length} รายการ)
            </h4>
            <span className="text-xs text-slate-400">
              วันอาทิตย์ {sundayStaffList.length} รายการ • วันทำงานปกติ {regularStaffList.length} รายการ
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 dark:text-slate-400 font-black tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-5 py-3">วันที่</th>
                  <th className="px-4 py-3">ประเภทวัน</th>
                  <th className="px-4 py-3 text-center">กะการทำงาน</th>
                  <th className="px-4 py-3 text-center">ปกติ (8 ชม.)</th>
                  <th className="px-4 py-3 text-center">OT 1 ชม.</th>
                  <th className="px-4 py-3 text-center">OT 2 ชม.</th>
                  <th className="px-4 py-3 text-center">OT 3 ชม.</th>
                  <th className="px-4 py-3 text-center">OT 4 ชม.</th>
                  <th className="px-4 py-3 text-center">OT 5 ชม.</th>
                  <th className="px-4 py-3 text-center">OT 6 ชม.</th>
                  <th className="px-4 py-3 text-center">Man-Hours</th>
                  <th className="px-4 py-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {staffData.map(staff => {
                  const sunday = isSunday(staff.date);
                  const ot1 = staff.ot1Headcount ?? 0;
                  const ot2 = staff.ot2Headcount ?? 0;
                  const ot3 = staff.ot3Headcount ?? (sunday ? 0 : staff.otHeadcount ?? 0);
                  const ot4 = staff.ot4Headcount ?? (sunday ? staff.otHeadcount ?? 0 : 0);
                  const ot5 = staff.ot5Headcount ?? 0;
                  const ot6 = staff.ot6Headcount ?? 0;
                  const normalH = staff.normalHeadcount * 8;
                  const otH = (ot1 * 1) + (ot2 * 2) + (ot3 * 3) + (ot4 * 4) + (ot5 * 5) + (ot6 * 6);
                  const totalHours = normalH + otH;
                  return (
                    <tr key={staff.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-3">
                        <div className="font-bold text-slate-800 dark:text-slate-100 text-xs">
                          {formatThaiDate(staff.date)}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {staff.date}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {sunday ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                            <Sun size={10} /> วันอาทิตย์ (OT)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            วันทำงานปกติ
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {staff.shift === 'เช้า' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">
                            <Sun size={12} /> กะเช้า
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">
                            <Moon size={12} /> กะดึก
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="number" 
                          min="0"
                          value={staff.normalHeadcount}
                          onChange={(e) => onUpdateNormalHeadcount(staff.id, Number(e.target.value))}
                          className="w-14 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1 font-bold text-slate-900 dark:text-slate-100 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="number" 
                          min="0"
                          value={ot1}
                          onChange={(e) => onUpdateOt1Headcount?.(staff.id, Number(e.target.value))}
                          className="w-14 text-center bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800/40 rounded-lg px-1.5 py-1 font-bold text-sky-600 dark:text-sky-400 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="number" 
                          min="0"
                          value={ot2}
                          onChange={(e) => onUpdateOt2Headcount?.(staff.id, Number(e.target.value))}
                          className="w-14 text-center bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-800/40 rounded-lg px-1.5 py-1 font-bold text-violet-600 dark:text-violet-400 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="number" 
                          min="0"
                          value={ot3}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            onUpdateOt3Headcount?.(staff.id, val);
                            if (!sunday) onUpdateOtHeadcount(staff.id, val);
                          }}
                          className="w-14 text-center bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/40 rounded-lg px-1.5 py-1 font-bold text-amber-600 dark:text-amber-400 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="number" 
                          min="0"
                          value={ot4}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            onUpdateOt4Headcount?.(staff.id, val);
                            if (sunday) onUpdateOtHeadcount(staff.id, val);
                          }}
                          className="w-14 text-center bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/40 rounded-lg px-1.5 py-1 font-bold text-rose-600 dark:text-rose-400 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="number" 
                          min="0"
                          value={ot5}
                          onChange={(e) => onUpdateOt5Headcount?.(staff.id, Number(e.target.value))}
                          className="w-14 text-center bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800/40 rounded-lg px-1.5 py-1 font-bold text-orange-600 dark:text-orange-400 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="number" 
                          min="0"
                          value={ot6}
                          onChange={(e) => onUpdateOt6Headcount?.(staff.id, Number(e.target.value))}
                          className="w-14 text-center bg-white dark:bg-slate-900 border border-fuchsia-200 dark:border-fuchsia-800/40 rounded-lg px-1.5 py-1 font-bold text-fuchsia-600 dark:text-fuchsia-400 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-xs text-slate-700 dark:text-slate-300">
                        {totalHours.toLocaleString()} ชม.
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {!sunday && (
                            <button 
                              onClick={() => onSwapShift(staff.id)}
                              className="p-1 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-md transition-all"
                              title="สลับกะ"
                            >
                              <ArrowRightLeft size={13} />
                            </button>
                          )}
                          <button 
                            onClick={() => onDeleteStaff(staff.id)}
                            className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-md transition-all"
                            title="ลบพนักงาน"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
