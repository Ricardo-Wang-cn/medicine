
export interface MedicineLog {
  id: string;
  timestamp: number;
  timeSlot: 'Morning' | 'Evening'; // 11:30 or 17:30
  dateString: string;
}

export interface ReminderConfig {
  morningTime: string; // "11:30"
  eveningTime: string; // "17:30"
}

export enum AppMode {
  NORMAL = 'NORMAL',
  ALARM = 'ALARM',
  SUPERVISOR = 'SUPERVISOR'
}
