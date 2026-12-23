export interface Hours {
  days: string[];
  opens: string;
  closes: string;
  closedDates: string[];
}

const ZONE = 'Europe/Sofia';
const ON_DAY: Record<string, string> = {
  Monday: 'в понеделник', Tuesday: 'във вторник', Wednesday: 'в сряда', Thursday: 'в четвъртък',
  Friday: 'в петък', Saturday: 'в събота', Sunday: 'в неделя',
};

/** Open or closed at this moment by the clock in Varna, wherever the phone is. */
export function openStatus(hours: Hours, now = new Date()): { open: boolean; text: string } | null {
  const part = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: ZONE, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(now).map((p) => [p.type, p.value]),
  );
  const time = `${part.hour}:${part.minute}`;

  for (let ahead = 0; ahead < 60; ahead++) {
    // Calendar days only, so UTC keeps daylight saving out of it.
    const day = new Date(Date.UTC(+part.year, +part.month - 1, +part.day + ahead));
    const name = day.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
    if (!hours.days.includes(name) || hours.closedDates.includes(day.toISOString().slice(0, 10))) continue;
    if (ahead === 0) {
      if (time >= hours.closes) continue;
      if (time >= hours.opens) return { open: true, text: `Отворено сега, до ${hours.closes}` };
    }
    const when =
      ahead === 0 ? 'днес'
      : ahead === 1 ? 'утре'
      : ahead < 7 ? ON_DAY[name]
      : `на ${day.toLocaleDateString('bg-BG', { day: 'numeric', month: 'long', timeZone: 'UTC' })}`;
    return { open: false, text: `Затворено. Отваря ${when} в ${hours.opens}` };
  }
  return null;
}
