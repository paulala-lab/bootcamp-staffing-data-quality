/**
 * Fictional sample request. It follows the shape of a real, detailed staffing
 * ticket (project context, team already staffed, contact) with made-up content.
 * Other areas' tests use it too, so change it with care.
 */
export const SAMPLE_REQUEST =
  "Hi team! New one from the automotive client (confidential OEM). They're redesigning the navigation and instrument cluster experience for their next EV platform, working in tandem with the client's own engineering team. They need a senior UX person, start ASAP, or mid Jan at the latest. Roughly 3-4 days/week, Munich office, some remote fine I guess. Design system experience is a must. German would be nice. Length TBD, probably longer. Already on the team: Lena Hartmann (design director) and Omar Reyes (tech architect). Contact: Nora Field.";

/**
 * A full staffing ticket in the team's Slack template. Client, people and numbers are made up.
 * Some fields are left vague or empty on purpose, as they often are in real tickets.
 */
export const SLACK_TICKET = `Staffing ticket :star:

*Client: Nordlicht Energy
*Project: Customer self-service portal for a regional energy provider. Customers should be able to change tariffs, report meter readings and solve billing questions without calling support. Futurice works in tandem with the client's in-house IT team.
*Domain: Energy & Utilities
*Priority case: Y, strategic new account
*Start date: TBD, probably early February 2027
*Duration: 6 months, with an option to extend
*Skills/Roles (open)

1. Service Designer, senior
* User research with customers and support staff
* Journey mapping and service blueprints
* Nice to have: German

2. Full-stack Developer, mid
* React, TypeScript, Node.js
* Integrating billing and CRM systems

*Allocation: 80% for both roles
*Language: German preferred
*Team (already staffed, for context): Tech Lead Jonas Berg (existing team)
*Location: Hybrid, Hamburg office 2 days a week
Likelihood: 70%
Proposal: (link to the deck)
*Contact: Mia Brandt`;
