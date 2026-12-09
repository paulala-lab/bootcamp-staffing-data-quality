import type { OpenRole, ParseResult, Question, Ticket } from '../../shared/types';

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
  [/\bllms?\b|\bagents?\b|gen ?ai/, 'LLMs & agents'],
  [/python/, 'Python'],
  [/automation/, 'Automation'],
  [/data readiness|data quality/, 'Data readiness'],
];

const CITIES = /munich|berlin|helsinki|tampere|stockholm|london/;
const PROJECT = /redesign|building|\bgoal\b|\bproject\b|in tandem|working (on|with)/i;
const TEAM = /already (on|in) the team|already staffed/i;
const TEAM_PREFIX = /^.*?(already (on|in) the team|already staffed)\s*:?\s*/i;

export function parseRequest(text: string): ParseResult {
  const s = text.toLowerCase();
  const sentences = s.split(/[.\n;!?]/);
  const questions: Question[] = [];
  const ticket: Ticket = {
    client: '',
    project: '',
    priority: '',
    likelihood: '',
    domain: '',
    start: '',
    alloc: '',
    dur: '',
    loc: '',
    lang: '',
    roles: [],
    team: '',
    contact: '',
  };

  // Context sentences, kept in the requester's own words (original case).
  const raw = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  ticket.project = raw.filter((x) => PROJECT.test(x)).join(' ');
  const teamSentence = raw.find((x) => TEAM.test(x));
  ticket.team = teamSentence ? teamSentence.replace(TEAM_PREFIX, '').replace(/\.$/, '') : '';
  const contact = text.match(/contact(?: person)?\s*:?\s*([A-Z][^.\n]*)/i);
  ticket.contact = contact ? contact[1].trim() : '';

  const role: OpenRole = { id: 'r1', role: '', sen: '', must: [], nice: [] };
  ticket.roles.push(role);
  role.role = /ux|ui|design/.test(s) ? 'UX Designer' : /develop|engineer/.test(s) ? 'Software Engineer' : '';
  role.sen = /\blead\b/.test(s) ? 'Lead' : /senior/.test(s) ? 'Senior' : /junior/.test(s) ? 'Junior' : '';
  ticket.domain = /automotive|oem|car\b/.test(s) ? 'Automotive' : '';
  ticket.client = /confidential|oem/.test(s) ? 'Automotive OEM (confidential)' : '';

  // Skills: per sentence. A sentence that says nice/plus/bonus makes them nice-to-haves.
  for (const sentence of sentences) {
    const isNice = /nice|plus|bonus/.test(sentence);
    for (const [re, skill] of SKILL_KEYWORDS) {
      if (!re.test(sentence)) continue;
      if (role.must.includes(skill) || role.nice.includes(skill)) continue;
      (isNice ? role.nice : role.must).push(skill);
    }
  }

  // Languages
  const germanIsNice = /german[^.]*nice|nice[^.]*german/.test(s);
  if (/german/.test(s)) {
    ticket.lang = germanIsNice ? 'English; German nice-to-have' : 'English and German';
    if (germanIsNice && !role.nice.includes('German')) role.nice.push('German');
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

  // Priority case
  if (/not a priority|low priority/.test(s)) ticket.priority = 'No';
  else if (/priority|urgent|strategic/.test(s)) ticket.priority = 'Yes';
  else
    questions.push({
      id: 'priority',
      field: 'priority',
      prompt: 'Is this a priority case for staffing?',
      options: ['Yes', 'No'],
    });

  // Likelihood
  const likely = s.match(/(?:likelihood|likely|chance)\D{0,12}(\d{2,3})\s*%|(\d{2,3})\s*%\s*(?:likely|likelihood|chance|sure)/);
  if (likely) ticket.likelihood = `${likely[1] || likely[2]}%`;
  else if (/signed|confirmed|\bwon\b/.test(s)) ticket.likelihood = '100%';
  else
    questions.push({
      id: 'likelihood',
      field: 'likelihood',
      prompt: 'How likely is this deal to close?',
      options: ['50%', '75%', '100%'],
    });

  if (!role.role) {
    questions.push({
      id: 'role',
      field: 'role',
      prompt: 'What role is this for?',
      options: ['UX Designer', 'Software Engineer', 'Service Designer'],
    });
  }

  return { ticket, questions };
}
