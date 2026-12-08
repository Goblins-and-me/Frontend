export type DayOff = {
  id: string;
  date: string;
  reason: string;
};

export type DayOffInput = {
  date: string;
  reason?: string;
};

export type DayOffRange = {
  from?: string;
  to?: string;
};

export type DaysOffByDate = Record<string, DayOff>;
