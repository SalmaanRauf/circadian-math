export declare const MINUTES_PER_DAY = 1440;
export declare function normalizeMinutes(minutes: number): number;
export declare function formatMinutes(minutes: number): string;
export declare function parseTimeToMinutes(value: number | string, label?: string): number;
export declare function circularDifferenceMinutes(originMinutes: number, targetMinutes: number): number;
