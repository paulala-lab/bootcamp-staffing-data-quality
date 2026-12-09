import type { Ticket } from '../../shared/types';
import type { RankedPerson } from '../talent/match';
import type { Person } from '../../shared/types';

export interface Learner {
  person: Person;
  /** The skill from this ticket that the person wants to learn. */
  wants: string;
}

/**
 * Colleagues who are not on any shortlist but have a growth goal that
 * matches a must-have or nice-to-have of one of the open roles.
 */
export function findLearners(t: Ticket, people: Person[], shortlists: RankedPerson[][], max = 3): Learner[] {
  const onShortlist = new Set(shortlists.flat().map((x) => x.person.name));
  const wanted = t.roles.flatMap((r) => [...r.must, ...r.nice]);
  const learners: Learner[] = [];
  for (const person of people) {
    if (onShortlist.has(person.name)) continue;
    const wants = person.growthGoals.find((g) => wanted.includes(g));
    if (wants) learners.push({ person, wants });
  }
  return learners.slice(0, max);
}
