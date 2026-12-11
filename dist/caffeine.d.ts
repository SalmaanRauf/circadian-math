export interface CaffeineCutoffResult {
  bedtimeMinutes: number;
  bedtime: string;
  halfLifeHours: number;
  thresholdFraction: number;
  halfLivesElapsed: number;
  hoursBeforeBed: number;
  minutesBeforeBed: number;
  cutoffMinutes: number;
  cutoffTime: string;
}

export declare function caffeineRemainingFraction(
  hoursElapsed: number,
  halfLifeHours?: number
): number;

export declare function caffeineRemainingMg(
  doseMg: number,
  hoursElapsed: number,
  halfLifeHours?: number
): number;

export declare function caffeineCutoff(
  bedtimeMinutes: number,
  halfLifeHours?: number,
  thresholdFraction?: number
): CaffeineCutoffResult;
