import React, { useMemo } from 'react';
import { 
  LayoutDashboard, CalendarDays, Users, 
  Sun, Moon, ChevronLeft, ChevronRight, X, 
  TrendingUp, Activity, BarChart3, Table as TableIcon, Layers,
  Clock, CheckCircle2, LogOut
} from 'lucide-react';
import { ActiveTab, StaffData, isSunday } from './types';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  staffSubTab?: 'sunday' | 'regular' | 'all';
  setStaffSubTab?: (tab: 'sunday' | 'regular' | 'all') => void;
  staffData?: StaffData[];
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean | ((prev: boolean) => boolean)) => void;
  today: string;
  dashboardCount: number;
  sundayCount: number;
  staffCount: number;
  onOpenImportModal?: (target: 'dashboard' | 'sunday') => void;
  onClearData?: (target: 'dashboard' | 'sunday') => void;
  onOpenWithdrawalModal?: () => void;
  onCaptureDashboard?: () => void;
  currentUser?: string;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  staffSubTab = 'sunday',
  setStaffSubTab,
  staffData = [],
  isMobileOpen,
  setIsMobileOpen,
  isCollapsed,
  setIsCollapsed,
  isDarkMode,
  setIsDarkMode,
  today,
  dashboardCount,
  sundayCount,
  staffCount,
  currentUser,
  onLogout,
}) => {
  const handleNavClick = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (window.innerWidth < 1024) {
      setIsMobileOpen(false);
    }
  };

  // Sunday Staff Stats (กะเช้า OT วันอาทิตย์)
  const sundayStaffStats = useMemo(() => {
    const list = staffData.filter(s => isSunday(s.date) && s.shift === 'เช้า');
    const normalCount = list.length > 0 ? list.reduce((sum, s) => sum + s.normalHeadcount, 0) : 40;
    const ot3Count = list.length > 0 ? list.reduce((sum, s) => sum + (s.ot3Headcount ?? 0), 0) : 0;
    const ot4Count = list.length > 0 ? list.reduce((sum, s) => sum + (s.ot4Headcount ?? s.otHeadcount ?? 0), 0) : 27;
    const headcount = Math.max(normalCount, ot3Count + ot4Count) || 40;
    const holidayHours = normalCount * 8;
    const ot3Hours = ot3Count * 3;
    const ot4Hours = ot4Count * 4;
    const otHours = ot3Hours + ot4Hours;
    const totalHours = holidayHours + otHours;
    return {
      count: list.length || 1,
      normalCount,
      ot3Count,
      ot4Count,
      otCount: ot3Count + ot4Count,
      headcount,
      holidayHours,
      otHours,
      totalHours
    };
  }, [staffData]);

  // Regular Staff Stats (วันทำงานปกติ จ.-ส. กะเช้า/กะดึก)
  const regularStaffStats = useMemo(() => {
    const regularList = staffData.filter(s => !isSunday(s.date));
    const morningList = regularList.filter(s => s.shift === 'เช้า');
    const nightList = regularList.filter(s => s.shift === 'ดึก');

    const getOtHours = (list: typeof staffData) => {
      return list.reduce((sum, s) => {
        const h1 = (s.ot1Headcount ?? 0) * 1;
        const h2 = (s.ot2Headcount ?? 0) * 2;
        const h3 = (s.ot3Headcount ?? s.otHeadcount ?? 0) * 3;
        const h4 = (s.ot4Headcount ?? 0) * 4;
        const h5 = (s.ot5Headcount ?? 0) * 5;
        const h6 = (s.ot6Headcount ?? 0) * 6;
        return sum + h1 + h2 + h3 + h4 + h5 + h6;
      }, 0);
    };

    const getShiftHeadcount = (list: typeof staffData, fallback: number) => {
      if (list.length === 0) return fallback;
      return list.reduce((sum, s) => {
        const maxOtTier = Math.max(s.ot1Headcount ?? 0, s.ot2Headcount ?? 0, s.ot3Headcount ?? s.otHeadcount ?? 0, s.ot4Headcount ?? 0, s.ot5Headcount ?? 0, s.ot6Headcount ?? 0);
        return sum + (s.normalHeadcount > 0 ? s.normalHeadcount : maxOtTier);
      }, 0);
    };

    const morningCount = getShiftHeadcount(morningList, 22);
    const nightCount = getShiftHeadcount(nightList, 10);
    const totalHeadcount = morningCount + nightCount;

    const morningOtHours = morningList.length > 0 ? getOtHours(morningList) : 66;
    const nightOtHours = nightList.length > 0 ? getOtHours(nightList) : 30;
    const totalOtHours = morningOtHours + nightOtHours;

    return {
      morningCount,
      nightCount,
      totalHeadcount,
      morningOtHours,
      nightOtHours,
      totalOtHours
    };
  }, [staffData]);

  const scrollToSection = (elementId: string) => {
    if (activeTab !== 'production') {
      setActiveTab('production');
      setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } else {
      const el = document.getElementById(elementId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    if (window.innerWidth < 1024) {
      setIsMobileOpen(false);
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div 
          id="sidebar-backdrop"
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="app-sidebar"
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-slate-900 dark:bg-slate-950 text-slate-200 border-r border-slate-800 shadow-2xl transition-all duration-300 ease-in-out ${
          isCollapsed ? 'lg:w-20' : 'lg:w-72'
        } ${
          isMobileOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand / Logo Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="p-2 bg-gradient-to-tr from-indigo-600 to-indigo-500 rounded-xl shadow-md shadow-indigo-500/30 text-white shrink-0">
              <Layers size={22} className="animate-pulse" />
            </div>
            {(!isCollapsed || isMobileOpen) && (
              <div className="flex flex-col min-w-0 transition-opacity duration-200">
                <span className="text-sm font-black text-white tracking-wide truncate uppercase flex items-center gap-1.5">
                  TMT Monitor
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                </span>
                <span className="text-[10px] font-bold text-slate-400 truncate">
                  ระบบสรุปงานย้ายฟิล์ม
                </span>
              </div>
            )}
          </div>

          {/* Close button on mobile */}
          <button
            id="sidebar-close-mobile-btn"
            onClick={() => setIsMobileOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden cursor-pointer"
            title="ปิดเมนู"
          >
            <X size={20} />
          </button>

          {/* Collapse button on desktop */}
          <button
            id="sidebar-toggle-desktop-btn"
            onClick={() => setIsCollapsed(prev => !prev)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title={isCollapsed ? "ขยายแถบเมนู" : "ย่อแถบเมนู"}
          >
            {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* Scrollable Navigation Area */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 custom-scrollbar">
          
          {/* Main Navigation Group */}
          <div>
            {(!isCollapsed || isMobileOpen) && (
              <p className="px-3 text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                เมนูหลัก
              </p>
            )}

            <nav className="space-y-1.5" aria-label="Main Navigation">
              {/* Dashboard Tab / วันทำงานปกติ (จ.-ส.) */}
              <button
                id="sidebar-tab-dashboard"
                onClick={() => handleNavClick('production')}
                title="วันทำงานปกติ (จ.-ส.) - ภาพรวมงานผลิต"
                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer group ${
                  activeTab === 'production'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-1.5 rounded-lg transition-colors ${
                    activeTab === 'production' ? 'bg-indigo-500/40 text-white' : 'text-indigo-400 group-hover:text-indigo-300'
                  }`}>
                    <LayoutDashboard size={18} />
                  </div>
                  {(!isCollapsed || isMobileOpen) && (
                    <div className="text-left truncate">
                      <div className="flex items-center gap-1.5">
                        <p className="font-black">วันทำงานปกติ (จ.-ส.)</p>
                        <span className={`text-[9px] px-1 py-0.2 rounded font-black border ${
                          activeTab === 'production'
                            ? 'bg-indigo-500/40 text-white border-indigo-400/40'
                            : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                        }`}>
                          เช้า/ดึก
                        </span>
                      </div>
                      <p className={`text-[10px] font-normal truncate ${activeTab === 'production' ? 'text-indigo-100' : 'text-slate-400'}`}>
                        ภาพรวมงานผลิต & ยอดเบิกจ่าย
                      </p>
                    </div>
                  )}
                </div>
                {(!isCollapsed || isMobileOpen) && (
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 leading-none ${
                    activeTab === 'production' ? 'bg-indigo-700/80 text-white' : 'bg-slate-800/90 text-slate-400 border border-slate-700/50'
                  }`}>
                    {dashboardCount}
                  </span>
                )}
              </button>

              {/* Sub-menu anchors when Dashboard is active */}
              {activeTab === 'production' && (!isCollapsed || isMobileOpen) && (
                <div className="ml-6 pl-3 border-l-2 border-indigo-500/30 space-y-1 my-1 animate-fadeIn">
                  <button
                    id="sidebar-sub-kpi"
                    onClick={() => scrollToSection('stats-section')}
                    className="w-full text-left py-1 px-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/50 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <TrendingUp size={13} className="text-emerald-400" />
                    <span>สรุปยอดเบิก/จ่าย</span>
                  </button>
                  <button
                    id="sidebar-sub-productivity"
                    onClick={() => scrollToSection('efficiency-section')}
                    className="w-full text-left py-1 px-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/50 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Activity size={13} className="text-amber-400" />
                    <span>ประสิทธิภาพแรงงาน</span>
                  </button>
                  <button
                    id="sidebar-sub-charts"
                    onClick={() => scrollToSection('charts-container')}
                    className="w-full text-left py-1 px-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/50 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <BarChart3 size={13} className="text-indigo-400" />
                    <span>กราฟเครื่องจักร TM/CF</span>
                  </button>
                  <button
                    id="sidebar-sub-table"
                    onClick={() => scrollToSection('table-section')}
                    className="w-full text-left py-1 px-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/50 rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <TableIcon size={13} className="text-blue-400" />
                    <span>ตารางงานผลิตแยกเครื่อง</span>
                  </button>
                </div>
              )}

              {/* Sunday OT Tab */}
              <button
                id="sidebar-tab-sunday-ot"
                onClick={() => handleNavClick('sunday_ot')}
                title="รายงาน OT วันอาทิตย์"
                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer group ${
                  activeTab === 'sunday_ot'
                    ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30 font-black'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-1.5 rounded-lg transition-colors ${
                    activeTab === 'sunday_ot' ? 'bg-amber-600/30 text-slate-950' : 'text-amber-400 group-hover:text-amber-300'
                  }`}>
                    <CalendarDays size={18} />
                  </div>
                  {(!isCollapsed || isMobileOpen) && (
                    <div className="text-left truncate">
                      <div className="flex items-center gap-1.5">
                        <p className="font-black">OT วันอาทิตย์</p>
                        <span className="text-[9px] bg-amber-400/30 text-amber-300 border border-amber-400/40 px-1 py-0.2 rounded font-black">
                          กะเช้า
                        </span>
                      </div>
                      <p className={`text-[10px] font-normal truncate ${activeTab === 'sunday_ot' ? 'text-amber-950/80 font-semibold' : 'text-slate-400'}`}>
                        รายงานคำนวณแยกเฉพาะ OT
                      </p>
                    </div>
                  )}
                </div>
                {(!isCollapsed || isMobileOpen) && (
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 leading-none ${
                    activeTab === 'sunday_ot' ? 'bg-amber-600/40 text-slate-950 border border-amber-600/50' : 'bg-slate-800/90 text-amber-400/90 border border-slate-700/50'
                  }`}>
                    {sundayCount}
                  </span>
                )}
              </button>

              {/* Staff Management Section - replacing single button */}
              <div className="pt-2 pb-0.5">
                {(!isCollapsed || isMobileOpen) ? (
                  <div className="px-3 flex items-center justify-between">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      ระบบจัดการพนักงาน (OT)
                    </p>
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700/50">
                      กะเช้า/ดึก & ชม.
                    </span>
                  </div>
                ) : (
                  <div className="border-t border-slate-800 my-1 mx-2" />
                )}
              </div>

              {/* 1. วันทำงานปกติ (จ.-ส.) */}
              <button
                id="sidebar-tab-staff-regular"
                onClick={() => {
                  setActiveTab('staff');
                  setStaffSubTab?.('regular');
                  if (window.innerWidth < 1024) setIsMobileOpen(false);
                }}
                title={`วันทำงานปกติ (จ.-ส.): กะเช้า ${regularStaffStats.morningCount} คน • กะดึก ${regularStaffStats.nightCount} คน • รวม OT ${regularStaffStats.totalOtHours} ชม.`}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer group ${
                  activeTab === 'staff' && staffSubTab === 'regular'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 font-black'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                    activeTab === 'staff' && staffSubTab === 'regular'
                      ? 'bg-indigo-500/40 text-white' 
                      : 'text-indigo-400 bg-indigo-500/10 group-hover:bg-indigo-500/20'
                  }`}>
                    <Users size={17} />
                  </div>
                  {(!isCollapsed || isMobileOpen) && (
                    <div className="text-left truncate">
                      <div className="flex items-center gap-1.5">
                        <p className="font-black text-xs truncate">วันทำงานปกติ (จ.-ส.)</p>
                        <span className={`text-[9px] px-1 py-0.2 rounded font-black border ${
                          activeTab === 'staff' && staffSubTab === 'regular'
                            ? 'bg-indigo-500/40 text-white border-indigo-400/40'
                            : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                        }`}>
                          เช้า/ดึก
                        </span>
                      </div>
                      <p className={`text-[10px] truncate mt-0.5 ${
                        activeTab === 'staff' && staffSubTab === 'regular' ? 'text-indigo-100 font-medium' : 'text-slate-400'
                      }`}>
                        เช้า {regularStaffStats.morningCount} / ดึก {regularStaffStats.nightCount} คน • OT {regularStaffStats.totalOtHours} ชม.
                      </p>
                    </div>
                  )}
                </div>
                {(!isCollapsed || isMobileOpen) && (
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ml-1 leading-none ${
                    activeTab === 'staff' && staffSubTab === 'regular'
                      ? 'bg-indigo-700 text-white'
                      : 'bg-slate-800 text-indigo-300 border border-slate-700/50'
                  }`}>
                    {regularStaffStats.totalHeadcount} คน
                  </span>
                )}
              </button>

              {/* 2. พนักงาน OT วันอาทิตย์ */}
              <button
                id="sidebar-tab-staff-sunday"
                onClick={() => {
                  setActiveTab('staff');
                  setStaffSubTab?.('sunday');
                  if (window.innerWidth < 1024) setIsMobileOpen(false);
                }}
                title={`พนักงาน OT วันอาทิตย์: กะเช้า 8 ชม. ${sundayStaffStats.normalCount} คน / OT 3 ชม. ${sundayStaffStats.ot3Count} คน / OT 4 ชม. ${sundayStaffStats.ot4Count} คน • รวม ${sundayStaffStats.totalHours} ชม.`}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer group ${
                  activeTab === 'staff' && staffSubTab === 'sunday'
                    ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30 font-black'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                    activeTab === 'staff' && staffSubTab === 'sunday'
                      ? 'bg-amber-600/30 text-slate-950' 
                      : 'text-amber-400 bg-amber-500/10 group-hover:bg-amber-500/20'
                  }`}>
                    <Sun size={17} />
                  </div>
                  {(!isCollapsed || isMobileOpen) && (
                    <div className="text-left truncate">
                      <div className="flex items-center gap-1.5">
                        <p className="font-black text-xs truncate">พนักงาน OT วันอาทิตย์</p>
                        <span className={`text-[9px] px-1 py-0.2 rounded font-black border ${
                          activeTab === 'staff' && staffSubTab === 'sunday'
                            ? 'bg-amber-600/40 text-slate-950 border-amber-600/50'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        }`}>
                          กะเช้า
                        </span>
                      </div>
                      <p className={`text-[10px] truncate mt-0.5 ${
                        activeTab === 'staff' && staffSubTab === 'sunday' ? 'text-amber-950 font-bold' : 'text-slate-400'
                      }`}>
                        กะเช้า {sundayStaffStats.headcount} คน • รวม {sundayStaffStats.totalHours} ชม.
                      </p>
                    </div>
                  )}
                </div>
                {(!isCollapsed || isMobileOpen) && (
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ml-1 leading-none ${
                    activeTab === 'staff' && staffSubTab === 'sunday'
                      ? 'bg-amber-600/40 text-slate-950'
                      : 'bg-slate-800 text-amber-300 border border-slate-700/50'
                  }`}>
                    {sundayStaffStats.headcount} คน
                  </span>
                )}
              </button>
            </nav>
          </div>

        </div>

        {/* Sidebar Footer: Theme Switcher, Date & Version */}
        <div className="p-3 border-t border-slate-800 bg-slate-900/90 dark:bg-slate-950/90 shrink-0 space-y-2">
          {/* Dark / Light Toggle */}
          <button
            id="sidebar-theme-toggle-btn"
            onClick={() => setIsDarkMode(prev => !prev)}
            className="w-full flex items-center justify-between p-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title={isDarkMode ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"}
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-slate-800 text-amber-400 dark:text-amber-300">
                {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
              </div>
              {(!isCollapsed || isMobileOpen) && (
                <span className="font-semibold text-slate-200">
                  {isDarkMode ? 'โหมดสว่าง' : 'โหมดมืด'}
                </span>
              )}
            </div>
            {(!isCollapsed || isMobileOpen) && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                {isDarkMode ? 'Dark' : 'Light'}
              </span>
            )}
          </button>

          {/* Logout button */}
          {onLogout && (
            <button
              id="sidebar-logout-btn"
              onClick={onLogout}
              className="w-full flex items-center justify-between p-2 rounded-xl text-xs font-bold text-rose-300 hover:text-white hover:bg-rose-600/20 border border-transparent hover:border-rose-500/30 transition-colors cursor-pointer"
              title="ออกจากระบบ"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 shrink-0">
                  <LogOut size={16} />
                </div>
                {(!isCollapsed || isMobileOpen) && (
                  <span className="font-semibold truncate">ออกจากระบบ</span>
                )}
              </div>
              {(!isCollapsed || isMobileOpen) && currentUser && (
                <span className="font-mono text-[10px] text-slate-400 truncate max-w-[90px]">
                  {currentUser}
                </span>
              )}
            </button>
          )}

          {/* Date info */}
          {(!isCollapsed || isMobileOpen) && (
            <div className="px-2 py-1.5 rounded-xl bg-slate-800/40 border border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
              <span className="truncate">{today}</span>
              <span className="font-mono text-[10px] text-indigo-400 font-bold">V6</span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
