
export interface ProductionData {
  id: string;
  machine: string;
  date: string;
  shift: 'เช้า' | 'ดึก';
  orderNo: string;
  manufacturer: string;
  thickness: number;
  width: number;
  pickedQty: number;
  pickedWeight: number;
  dispatchedQty: number;
  dispatchedWeight: number;
  morningQty: number;
  nightQty: number;
  morningWeight: number;
  nightWeight: number;
  alreadyDispatchedQty: number;
  alreadyDispatchedWeight: number;
  pendingQty: number;
  pendingWeight: number;
  status: string;
  isComplete: boolean;
}

export interface StaffData {
  id: string;
  normalHeadcount: number;
  otHeadcount: number;
  ot1Headcount?: number;
  ot2Headcount?: number;
  ot3Headcount?: number;
  ot4Headcount?: number;
  ot5Headcount?: number;
  ot6Headcount?: number;
  date: string;
  shift: 'เช้า' | 'ดึก';
}

export type ActiveTab = 'production' | 'sunday_ot' | 'staff';
export type SortDirection = 'asc' | 'desc';
export type SortField = 'machine' | 'pendingQty' | 'pickedQty' | 'date';

export const isSunday = (dateStr: string): boolean => {
  if (!dateStr) return false;
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const d = new Date(year, month, day);
    return d.getDay() === 0;
  }
  const d = new Date(dateStr);
  return !isNaN(d.getTime()) && d.getDay() === 0;
};
