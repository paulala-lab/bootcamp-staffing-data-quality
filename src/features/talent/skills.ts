/**
 * How skills are grouped in a person's profile: category → group → skills.
 * Skills that aren't listed here show under "Other".
 */
export const SKILL_TREE: { category: string; groups: { name: string; skills: string[] }[] }[] = [
  {
    category: 'Design',
    groups: [
      {
        name: 'Digital product design',
        skills: [
          'Interaction design',
          'Information architecture',
          'Wireframing',
          'Concept design',
          'Prototyping',
          'Figma',
          'Motion design',
          'UX writing',
          'Sketching',
          'A/B testing',
        ],
      },
      {
        name: 'Design systems & UI',
        skills: ['Design systems', 'Component libraries', 'Dashboard design', 'Data visualisation'],
      },
      {
        name: 'Automotive & embedded',
        skills: ['Automotive HMI', 'Instrument cluster', 'Navigation', 'Embedded UI', 'Hardware prototyping', 'Unity'],
      },
      { name: 'Mobility & location', skills: ['Mobility apps', 'Maps & location'] },
      { name: 'AI experiences', skills: ['AI/conversational UI', 'Chatbots'] },
      { name: 'Accessibility', skills: ['Accessibility (WCAG)'] },
    ],
  },
  {
    category: 'Research & service design',
    groups: [
      { name: 'Research', skills: ['User research', 'Usability testing', 'Survey design'] },
      { name: 'Service design', skills: ['Service design', 'Journey mapping', 'Service blueprinting'] },
      { name: 'Facilitation', skills: ['Workshops', 'Facilitation'] },
    ],
  },
  {
    category: 'Engineering',
    groups: [
      { name: 'Frontend', skills: ['TypeScript', 'React', 'React Native', 'CSS', 'Testing (Playwright)'] },
      {
        name: 'Backend & cloud',
        skills: ['Node.js', 'GraphQL', 'FastAPI', 'Cloud infrastructure', 'Docker', 'Terraform', 'CI/CD'],
      },
      { name: 'Low-code', skills: ['Low-code tools'] },
    ],
  },
  {
    category: 'Data & AI',
    groups: [
      {
        name: 'AI engineering',
        skills: ['LLMs & agents', 'RAG', 'Prompt engineering', 'AI evaluation', 'Vector databases', 'MLOps'],
      },
      {
        name: 'Data engineering',
        skills: ['Data pipelines', 'Data readiness', 'Data modelling', 'SQL', 'dbt', 'Airflow', 'Spark', 'Kafka'],
      },
      { name: 'Programming & automation', skills: ['Python', 'Automation'] },
    ],
  },
  {
    category: 'Business & leadership',
    groups: [
      { name: 'Strategy', skills: ['Product strategy', 'Business design', 'Storytelling'] },
      {
        name: 'Leadership & delivery',
        skills: ['Stakeholder management', 'Design leadership', 'Hiring & coaching', 'Design ops', 'Agile coaching'],
      },
    ],
  },
];

export interface SkillGroup {
  name: string;
  skills: string[];
}

export interface SkillCategory {
  category: string;
  count: number;
  groups: SkillGroup[];
}

/** A person's skills sorted into categories and groups, in the tree's order. Unknown skills go under "Other". */
export function categorize(skills: string[]): SkillCategory[] {
  const have = new Set(skills);
  const known = new Set(SKILL_TREE.flatMap((c) => c.groups.flatMap((g) => g.skills)));
  const out: SkillCategory[] = [];
  for (const c of SKILL_TREE) {
    const groups = c.groups
      .map((g) => ({ name: g.name, skills: g.skills.filter((s) => have.has(s)) }))
      .filter((g) => g.skills.length);
    if (groups.length)
      out.push({ category: c.category, count: groups.reduce((n, g) => n + g.skills.length, 0), groups });
  }
  const other = skills.filter((s) => !known.has(s));
  if (other.length) out.push({ category: 'Other', count: other.length, groups: [{ name: 'Other', skills: other }] });
  return out;
}
