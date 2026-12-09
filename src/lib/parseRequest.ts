import type { ParseResult, Question, Ticket } from '../types';

/**
 * Rule-based request parser. Pure on purpose: in a later challenge this is
 * swapped for a Claude call that returns the same { ticket, questions } JSON.
 */

const SKILL_KEYWORDS: [RegExp, string][] = [
  [/navigation|turn-by-turn/, 'Navigation'],
  [/cluster/, 'Instrument cluster'],
  [/design system|component/, 'Design systems'],
  [/research/, 'User research'],
  [/\bai\b|chatbot|conversational/, 'AI/conversational UI'],
  [/figma/, 'Figma'],
  [/prototyp/, 'Prototyping'],
  [/\bhmi\b|in-car|infotainment/, 'Automotive HMI'],
];

const CITIES = /munich|berlin|helsinki|tampere|stockholm|london/;

export function parseRequest(text: string): ParseResult {
  const s = text.toLowerCase();
  const sentences = s.split(/[.\n;!?]/);
  const questions: Question[] = [];
  const ticket: Ticket = {
    client: '',
    role: '',
    sen: '',
    domain: '',
    start: '',
    alloc: '',
    dur: '',
    loc: '',
    lang: '',
    must: [],
    nice: [],
  };

  ticket.role = /ux|ui|design/.test(s) ? 'UX Designer' : /develop|engineer/.test(s) ? 'Software Engineer' : '';
  ticket.sen = /\blead\b/.test(s) ? 'Lead' : /senior/.test(s) ? 'Senior' : /junior/.test(s) ? 'Junior' : '';
  ticket.domain = /automotive|oem|car\b/.test(s) ? 'Automotive' : '';
  ticket.client = /confidential|oem/.test(s) ? 'Automotive OEM (confidential)' : '';

  // Skills: per sentence. A sentence that says nice/plus/bonus makes them nice-to-haves.
  for (const sentence of sentences) {
    const isNice = /nice|plus|bonus/.test(sentence);
    for (const [re, skill] of SKILL_KEYWORDS) {
      if (!re.test(sentence)) continue;
      if (ticket.must.includes(skill) || ticket.nice.includes(skill)) continue;
      (isNice ? ticket.nice : ticket.must).push(skill);
    }
  }

  // Languages
  const germanIsNice = /german[^.]*nice|nice[^.]*german/.test(s);
  if (/german/.test(s)) {
    ticket.lang = germanIsNice ? 'English; German nice-to-have' : 'English and German';
    if (germanIsNice && !ticket.nice.includes('German')) ticket.nice.push('German');
  } else {
    ticket.lang = 'English';
  }

  // Start date
  const asap = /asap|immediately/.test(s);
  const midJan = /mid[- ]?jan/.test(s);
  if (asap && midJan) {
    questions.push({
      id: 'start',
      field: 'start',
      prompt: 'The request says both "ASAP" and "mid Jan". Which start date should the ticket use?',
      options: ['21 Dec 2026', '4 Jan 2027', '15 Jan 2027'],
    });
  } else {
    ticket.start = asap ? '21 Dec 2026' : midJan ? '15 Jan 2027' : '';
  }

  // Allocation
  const range = s.match(/(\d)\s*-\s*(\d)\s*days/);
  const percent = s.match(/(\d{2,3})\s*%/);
  if (range) {
    const [lo, hi] = [Number(range[1]), Number(range[2])];
    questions.push({
      id: 'alloc',
      field: 'alloc',
      prompt: `"${lo}-${hi} days a week" is a range. What should staffing plan for?`,
      options: [`${lo * 20}% (${lo} days)`, `${hi * 20}% (${hi} days)`],
    });
  } else {
    ticket.alloc = percent ? `${percent[1]}%` : /full[- ]time/.test(s) ? '100%' : '';
  }

  // Duration
  const months = s.match(/(\d+)\s*months?/);
  if (months) {
    ticket.dur = `${months[1]} months`;
  } else {
    questions.push({
      id: 'dur',
      field: 'dur',
      prompt: 'The length is "TBD". What is the best current estimate?',
      options: ['3 months', '6 months', '12 months'],
    });
  }

  // Location
  const city = (s.match(CITIES) || [''])[0];
  const remote = /remote/.test(s);
  if (city) {
    ticket.loc = city[0].toUpperCase() + city.slice(1) + (remote ? ', hybrid' : '');
  } else {
    ticket.loc = remote ? 'Remote' : '';
  }
  if (/remote[^.]*(guess|maybe|fine)/.test(s)) {
    const base = ticket.loc.split(',')[0];
    questions.push({
      id: 'remote',
      field: 'loc',
      prompt: 'Remote is mentioned loosely. How many days on site does the client expect?',
      options: [`${base}, 1 day on site`, `${base}, 2-3 days on site`, 'Fully remote'],
    });
  }

  if (!ticket.role) {
    questions.push({
      id: 'role',
      field: 'role',
      prompt: 'What role is this for?',
      options: ['UX Designer', 'Software Engineer', 'Service Designer'],
    });
  }

  return { ticket, questions };
}
