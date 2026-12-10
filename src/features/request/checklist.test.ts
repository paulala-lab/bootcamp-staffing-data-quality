import { describe, expect, it } from 'vitest';
import { checklist, templateFields, type CheckStatus } from './checklist';
import { SAMPLE_REQUEST, SLACK_TICKET } from './sample';
import { cleanPdfText, looksScanned } from './readPdf';

/** A quick message sent before anyone has filled in the template. */
const QUICK_SLACK = 'anyone free for a ux gig? client wants someone from jan, munich, figma + research. prob 3 months';

const statuses = (text: string) => Object.fromEntries(checklist(text).map((i) => [i.id, i.status])) as Record<string, CheckStatus>;
const detail = (text: string, id: string) => checklist(text).find((i) => i.id === id)?.detail;

describe('checklist', () => {
  it('marks everything missing for an empty request', () => {
    const items = checklist('   ');
    expect(items).toHaveLength(12);
    expect(items.every((i) => i.status === 'missing')).toBe(true);
  });

  describe('Slack staffing ticket', () => {
    it('reads each field of the template', () => {
      const s = statuses(SLACK_TICKET);
      for (const id of ['client', 'project', 'domain', 'priority', 'dur', 'roles', 'alloc', 'lang', 'loc', 'likelihood', 'contact']) {
        expect(s[id], id).toBe('found');
      }
      expect(detail(SLACK_TICKET, 'client')).toBe('Nordlicht Energy');
      expect(detail(SLACK_TICKET, 'likelihood')).toBe('70%');
    });

    it('treats TBD as unclear', () => {
      expect(statuses(SLACK_TICKET).start).toBe('unclear');
      expect(detail(SLACK_TICKET, 'start')).toBe('TBD, probably early February 2027');
    });

    it('lists numbered roles', () => {
      expect(detail(SLACK_TICKET, 'roles')).toBe('2 roles: Service Designer, senior; Full-stack Developer, mid');
    });

    it('keeps multi-line values together and stops at fields it does not show', () => {
      const f = templateFields(SLACK_TICKET);
      expect(f.get('roles')).toContain('Integrating billing and CRM systems');
      expect(f.get('lang')).toBe('German preferred'); // the Team line after it is not added
    });

    it('marks an empty field as missing and a role without seniority as unclear', () => {
      const ticket = '*Client: Acme\n*Domain:\n*Skills/Roles (open)\n* Python\n* Data pipelines\n*Contact: [@sam](https://example.com/sam)';
      const s = statuses(ticket);
      expect(s.domain).toBe('missing');
      expect(s.roles).toBe('unclear');
      expect(detail(ticket, 'contact')).toBe('@sam');
    });

    it('reads a priority line with a reason in brackets', () => {
      expect(statuses('*Priority case (key account): Y').priority).toBe('found');
    });
  });

  describe('rough Slack message', () => {
    it('separates found, unclear and missing', () => {
      const s = statuses(SAMPLE_REQUEST);
      expect(s.roles).toBe('found');
      expect(s.client).toBe('found');
      expect(s.contact).toBe('found');
      expect(s.lang).toBe('found');
      expect(s.start).toBe('unclear'); // "ASAP" and "mid Jan"
      expect(s.alloc).toBe('unclear'); // "3-4 days"
      expect(s.dur).toBe('unclear'); // "TBD"
      expect(s.loc).toBe('unclear'); // "some remote fine I guess"
      expect(s.priority).toBe('missing');
      expect(s.likelihood).toBe('missing');
    });

    it('shows the role and its skills', () => {
      expect(detail(SAMPLE_REQUEST, 'roles')).toBe('Senior UX Designer · Navigation, Instrument cluster, Design systems');
    });

    it('flags a role without seniority and does not assume a language', () => {
      const s = statuses(QUICK_SLACK);
      expect(s.roles).toBe('unclear');
      expect(s.lang).toBe('missing');
    });
  });
});

describe('checklist and ticket agree', () => {
  const status = (text: string, id: string) => checklist(text).find((c) => c.id === id)?.status;

  it('marks a field unclear when the ticket step will ask about it, even in the template', () => {
    const ticket =
      'Client: Acme\nStart date: March 2027\nAllocation needed: Designers 100%, then 60%\nDuration: 6 months';
    expect(status(ticket, 'start')).toBe('unclear');
    expect(status(ticket, 'alloc')).toBe('unclear');
    expect(status(ticket, 'dur')).toBe('found');
  });

  it('marks roles unclear when one of them has no seniority', () => {
    const ticket = 'Client: Acme\nSkills/Roles:\n1. Senior UX designer\n2. Mobile developer\n   * Builds the app in React Native.';
    expect(status(ticket, 'roles')).toBe('unclear');
    expect(checklist(ticket).find((c) => c.id === 'roles')?.detail).toBe('Seniority not given for Mobile Developer');
  });

  it('keeps a template field found when the ticket step settles it', () => {
    expect(status('Client: Acme\nStart date: 1 February 2027\nAllocation needed: 100%', 'start')).toBe('found');
  });
});

describe('PDF text helpers', () => {
  it('tidies spacing from extracted text', () => {
    expect(cleanPdfText('  Senior   UX \n\n\n\n Munich  ')).toBe('Senior UX\n\nMunich');
  });

  it('spots a PDF with no real text', () => {
    expect(looksScanned(' \n \n ')).toBe(true);
    expect(looksScanned(SAMPLE_REQUEST)).toBe(false);
  });
});
