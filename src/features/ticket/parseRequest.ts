import type { OpenRole, ParseResult, Question, Ticket } from '../../shared/types';
import { formatLanguages, type LangChoice } from './languages';
import { LANGUAGES } from './suggestions';
import { percents, readLabels, readStart, roleBlocks, rolesFrom } from './structured';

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
  // Mostly from template requests with a list of roles (docs/mock-requests).
  [/service design/, 'Service design'],
  [/blueprint/, 'Service blueprinting'],
  [/information architecture/, 'Information architecture'],
  [/workshop|facilitat/, 'Facilitation'],
  [/dashboard/, 'Dashboard design'],
  [/data visuali[sz]ation|\bcharts?\b/, 'Data visualisation'],
  [/accessibility|wcag/, 'Accessibility (WCAG)'],
  [/\breact\b/, 'React'],
  [/typescript/, 'TypeScript'],
  [/node\.?js/, 'Node.js'],
  [/data pipeline/, 'Data pipelines'],
  [/evaluat/, 'AI evaluation'],
  [/recommendation|retrieval|\brag\b/, 'RAG'],
  [/\bcloud\b/, 'Cloud infrastructure'],
  [/journey/, 'Journey mapping'],
];

/** Must-have and nice-to-have skills in some sentences. A sentence that says nice/plus/bonus/preferred makes them nice-to-haves. */
function skillsIn(sentences: string[]): Pick<OpenRole, 'must' | 'nice'> {
  const must: string[] = [];
  const nice: string[] = [];
  for (const sentence of sentences.map((x) => x.toLowerCase())) {
    const isNice = /nice|plus|bonus|preferred/.test(sentence);
    for (const [re, skill] of SKILL_KEYWORDS) {
      if (!re.test(sentence) || must.includes(skill) || nice.includes(skill)) continue;
      (isNice ? nice : must).push(skill);
    }
  }
  return { must, nice };
}

/** The template's language line: "Finnish & English (English mandatory, …)" → "English and Finnish". */
function readLanguages(value: string): string {
  const clauses = value.split(/[,;()]/);
  const found: LangChoice[] = LANGUAGES.filter((name) => new RegExp(`\\b${name}\\b`, 'i').test(value)).map((name) => ({
    name,
    mandatory: !clauses.some((c) => new RegExp(`\\b${name}\\b`, 'i').test(c) && /nice|plus|preferred|bonus/i.test(c)),
  }));
  if (!found.some((l) => l.name === 'English')) found.unshift({ name: 'English', mandatory: true });
  return formatLanguages(found);
}

const CITIES = /munich|berlin|hamburg|helsinki|espoo|tampere|stockholm|london/;
const PROJECT = /redesign|building|\bgoal\b|\bproject\b|in tandem|working (on|with)/i;
const TEAM = /already (on|in) the team|already staffed/i;
const TEAM_PREFIX = /^.*?(already (on|in) the team|already staffed)\s*:?\s*/i;

export function parseRequest(text: string): ParseResult {
  const s = text.toLowerCase();
  // Template requests ("Client: …", "Start date: …"): read each field from its own line.
  const labels = readLabels(text);
  const field = (key: string) => (labels[key] ?? '').toLowerCase();
  const from = (key: string) => (labels[key] ? field(key) : s);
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
  ticket.project = labels.project ?? raw.filter((x) => PROJECT.test(x)).join(' ');
  const teamSentence = raw.find((x) => TEAM.test(x));
  ticket.team = labels.team ?? (teamSentence ? teamSentence.replace(TEAM_PREFIX, '').replace(/\.$/, '') : '');
  // "Contact: Nora Field", not "personal contacts" or "contact person)" in a sentence.
  const contact = text.match(/\b[Cc]ontact(?: [Pp]erson)?\b\s*:?\s*([A-Z][^.\n]*)/);
  ticket.contact = labels.contact ?? (contact ? contact[1].trim() : '');
  ticket.domain = labels.domain ?? (/automotive|oem|car\b/.test(s) ? 'Automotive' : '');
  ticket.client = labels.client ?? (/confidential|oem/.test(s) ? 'Automotive OEM (confidential)' : '');

  // Roles: a numbered list under "Skills/Roles" gives one open role each, with skills from its own bullets.
  // Otherwise the whole request is one role.
  const blocks = roleBlocks(text);
  if (blocks.length) {
    ticket.roles = rolesFrom(blocks, (bullets) => {
      const skills = skillsIn(bullets);
      // "Nice to have: German" under a role
      for (const b of bullets) {
        for (const name of LANGUAGES) {
          if (new RegExp(`\\b${name}\\b`, 'i').test(b) && !skills.must.includes(name) && !skills.nice.includes(name)) {
            (/nice|plus|preferred|bonus/i.test(b) ? skills.nice : skills.must).push(name);
          }
        }
      }
      return skills;
    });
  } else {
    const role: OpenRole = { id: 'r1', role: '', sen: '', must: [], nice: [] };
    ticket.roles.push(role);
    role.role = /ux|ui|design/.test(s) ? 'UX Designer' : /develop|engineer/.test(s) ? 'Software Engineer' : '';
    role.sen = /\blead\b/.test(s) ? 'Lead' : /senior/.test(s) ? 'Senior' : /junior/.test(s) ? 'Junior' : '';
    Object.assign(role, skillsIn(sentences));
  }
  const [role] = ticket.roles;

  // Languages
  const germanIsNice = /german[^.]*nice|nice[^.]*german/.test(s);
  if (labels.lang) {
    ticket.lang = readLanguages(labels.lang);
  } else if (/german/.test(s)) {
    ticket.lang = germanIsNice ? 'English; German nice-to-have' : 'English and German';
    if (germanIsNice && !blocks.length && !role.nice.includes('German')) role.nice.push('German');
  } else {
    ticket.lang = 'English';
  }

  // Start date
  const startText = from('start');
  const asap = /asap|immediately/.test(startText);
  const midJan = /mid[- ]?jan/.test(startText);
  const written = labels.start ? readStart(labels.start) : {};
  if (written.date) {
    ticket.start = written.date;
  } else if (written.month) {
    const [month, year] = written.month;
    const mm = String(month).padStart(2, '0');
    questions.push({
      id: 'start',
      field: 'start',
      prompt: `The request gives the start as "${labels.start}". Which date should the ticket use?`,
      options: [`01.${mm}.${year}`, `15.${mm}.${year}`],
    });
  } else if (asap && midJan) {
    questions.push({
      id: 'start',
      field: 'start',
      prompt: 'The request says both "ASAP" and "mid Jan". Which start date should the ticket use?',
      options: ['21.12.2026', '04.01.2027', '15.01.2027'],
    });
  } else {
    ticket.start = asap ? '21.12.2026' : midJan ? '15.01.2027' : '';
  }

  // Allocation
  const allocText = from('alloc');
  const range = allocText.match(/(\d)\s*-\s*(\d)\s*days/);
  const percent = allocText.match(/(\d{2,3})\s*%/);
  const allocs = labels.alloc ? percents(labels.alloc) : [];
  if (allocs.length > 1) {
    questions.push({
      id: 'alloc',
      field: 'alloc',
      prompt: `The allocation changes over time or between roles: "${labels.alloc}" What should staffing plan for?`,
      options: allocs,
    });
  } else if (range) {
    const [lo, hi] = [Number(range[1]), Number(range[2])];
    questions.push({
      id: 'alloc',
      field: 'alloc',
      prompt: `"${lo}-${hi} days a week" is a range. What should staffing plan for?`,
      options: [`${lo * 20}%`, `${hi * 20}%`],
    });
  } else {
    ticket.alloc = percent ? `${percent[1]}%` : /full[- ]time/.test(allocText) ? '100%' : '';
  }

  // Duration
  const months = from('dur').match(/(\d+)\s*months?/);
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
  const locText = from('loc');
  const city = (locText.match(CITIES) || [''])[0];
  const remote = /remote|hybrid/.test(locText);
  if (city) {
    ticket.loc = city[0].toUpperCase() + city.slice(1) + (remote ? ', hybrid' : '');
  } else {
    ticket.loc = remote ? 'Remote' : '';
  }
  if (/remote[^.]*(guess|maybe|fine)/.test(locText)) {
    const base = ticket.loc.split(',')[0];
    questions.push({
      id: 'remote',
      field: 'loc',
      prompt: 'Remote is mentioned loosely. How many days on site does the client expect?',
      options: [`${base}, 1 day on site`, `${base}, 2-3 days on site`, 'Fully remote'],
    });
  }

  // Priority case
  if (labels.priority && /^\s*(y|yes)\b/.test(field('priority'))) ticket.priority = 'Yes';
  else if (labels.priority && /^\s*(n|no)\b/.test(field('priority'))) ticket.priority = 'No';
  else if (/not a priority|low priority/.test(s)) ticket.priority = 'No';
  else if (/priority|urgent|strategic/.test(s)) ticket.priority = 'Yes';
  else
    questions.push({
      id: 'priority',
      field: 'priority',
      prompt: 'Is this a priority case for staffing?',
      options: ['Yes', 'No'],
    });

  // Likelihood
  const likely = from('likelihood').match(
    /(?:likelihood|likely|chance)\D{0,12}(\d{2,3})\s*%|(\d{2,3})\s*%\s*(?:likely|likelihood|chance|sure)/,
  );
  if (likely) ticket.likelihood = `${likely[1] || likely[2]}%`;
  else if (labels.likelihood && percents(labels.likelihood).length) ticket.likelihood = percents(labels.likelihood)[0];
  else if (/\b(signed|confirmed|won)\b/.test(s)) ticket.likelihood = '100%';
  else
    questions.push({
      id: 'likelihood',
      field: 'likelihood',
      prompt: 'How likely is this deal to close?',
      options: ['50%', '75%', '100%'],
    });

  if (!role?.role) {
    questions.push({
      id: 'role',
      field: 'role',
      prompt: 'What role is this for?',
      options: ['UX Designer', 'Software Engineer', 'Service Designer'],
    });
  }

  return { ticket, questions };
}
