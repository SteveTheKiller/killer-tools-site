// Checks a cron expression field by field, and knows the names from @hourly to @yearly.
// KillerMCP's engine has the same rules and messages in CronDescriptions.cs, so change both together.
const invalid = 'Invalid cron expression.';
const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

interface Field { name: string, minimum: number, maximum: number, names?: string[] }

const second: Field = { name: 'second', minimum: 0, maximum: 59 };
const minute: Field = { name: 'minute', minimum: 0, maximum: 59 };
const hour: Field = { name: 'hour', minimum: 0, maximum: 23 };
const dayOfMonth: Field = { name: 'day of the month', minimum: 1, maximum: 31 };
const month: Field = { name: 'month', minimum: 1, maximum: 12, names: months };
const year: Field = { name: 'year', minimum: 1970, maximum: 2099 };

const named: Record<string, string> = {
  '@hourly': '0 * * * *',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  // By name, since Sunday is 0 or 1 depending on where the week's numbers start.
  '@weekly': '0 0 * * SUN',
  '@monthly': '0 0 1 * *',
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
};

const toNumber = (text: string) => /^\d{1,9}$/.test(text) ? Number(text) : undefined;

function holds(text: string, field: Field) {
  const number = toNumber(text);
  return number === undefined ? field.names?.includes(text) === true : number >= field.minimum && number <= field.maximum;
}

// L is the last day, W the nearest weekday, and L-3 the third day before the last.
function fitsMonthDay(value: string) {
  const before = value.startsWith('L-') ? toNumber(value.slice(2)) : undefined;
  return ['L', 'LW', 'WL'].includes(value)
    || (value.endsWith('W') && holds(value.slice(0, -1), dayOfMonth))
    || (value.startsWith('W') && holds(value.slice(1), dayOfMonth))
    || (before !== undefined && before >= 1 && before <= 30);
}

// 5L is the month's last Friday, and 1#2 its second Monday.
function fitsWeekDay(value: string, field: Field) {
  const parts = value.split('#');
  const week = parts.length === 2 ? toNumber(parts[1]) : undefined;
  return value === 'L'
    || (value.endsWith('L') && holds(value.slice(0, -1), field))
    || (week !== undefined && week >= 1 && week <= 5 && holds(parts[0], field));
}

function fits(item: string, field: Field) {
  const step = item.split('/');
  if (step.length > 2) {
    return false;
  }
  if (step.length === 2) {
    // A step as wide as the field, such as every 60 minutes, is in use and means once.
    const every = toNumber(step[1]);
    if (every === undefined || every < 1 || every > field.maximum - field.minimum + 1) {
      return false;
    }
  }
  const value = step[0].toUpperCase();
  if (value === '*' || value === '?') {
    return true;
  }
  if ((field === dayOfMonth && fitsMonthDay(value)) || (field.names === days && fitsWeekDay(value, field))) {
    return true;
  }
  const range = value.split('-');
  return range.length <= 2 && range.every(end => holds(end, field));
}

function fieldsOf(parts: string[], startsAtZero: boolean) {
  const usual = [minute, hour, dayOfMonth, month, { name: 'day of the week', minimum: startsAtZero ? 0 : 1, maximum: 7, names: days }];
  switch (parts.length) {
    case 5: return usual;
    // Six fields end with a year or begin with the seconds. The describer decides it the same way.
    case 6: return /\d{4}$/.test(parts[5]) || parts[4] === '?' || parts[2] === '?' ? [...usual, year] : [second, ...usual];
    case 7: return [second, ...usual, year];
    default: throw new Error('A cron expression has five fields, or up to seven with the seconds and the year.');
  }
}

/** The schedule as fields, with a name such as @daily written out. Throws what is wrong when it can't run. */
export function readCronSchedule(expression: string, dayOfWeekStartIndexZero = true) {
  let schedule = expression.trim();
  if (!schedule || expression.length > 128) {
    throw new Error(invalid);
  }
  if (schedule.startsWith('@')) {
    schedule = named[schedule.toLowerCase()];
    if (!schedule) {
      throw new Error('Unknown schedule name. Use @hourly, @daily, @weekly, @monthly or @yearly.');
    }
  }
  const parts = schedule.split(' ').filter(Boolean);
  fieldsOf(parts, dayOfWeekStartIndexZero).forEach((field, index) => {
    if (!parts[index].split(',').every(item => fits(item, field))) {
      throw new Error(`The ${field.name} field can't be ${parts[index]}. It takes ${field.minimum} to ${field.maximum}.`);
    }
  });
  return schedule;
}
