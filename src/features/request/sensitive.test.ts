import { describe, expect, it } from 'vitest';
import { closedLinkService, findSensitive, kindsFound, removeSensitive } from './sensitive';
import { SAMPLE_REQUEST, SLACK_TICKET } from './sample';

// All fictional: the shapes match real Slack tickets, the content is made up.
const TICKET = `*Client: Acme Mobility
*Project: Booking app redesign
End price for the client: 48.000 EUR (per sprint)
Profitability: 55-60%
Salesforce: https://acme.lightning.force.com/lightning/r/Opportunity/006XX/view
*Contact: [@sam.ito](https://acme.slack.com/team/U0ABC123), lea@example.com`;

describe('findSensitive', () => {
  it('finds prices, profitability, CRM links, Slack profiles and emails', () => {
    expect(kindsFound(findSensitive(TICKET))).toEqual(['price', 'profit', 'crm', 'slack', 'email']);
  });

  it('finds amounts written in different ways', () => {
    for (const text of ['budget around 120k', 'day rate 950 €', '€ 12,500 total', 'about 30.000 EUR']) {
      expect(kindsFound(findSensitive(text)), text).toEqual(['price']);
    }
  });

  it('leaves ordinary requests alone', () => {
    expect(findSensitive(SAMPLE_REQUEST)).toEqual([]);
    expect(findSensitive(SLACK_TICKET)).toEqual([]);
    expect(findSensitive('Likelihood: 70%. 3-4 days a week from 15 Jan 2027, priority case Y')).toEqual([]);
    expect(findSensitive('Profitability: TBD')).toEqual([]);
  });
});

describe('removeSensitive', () => {
  it('drops whole field lines and keeps the contact person', () => {
    const out = removeSensitive(TICKET, findSensitive(TICKET));
    expect(out).toBe('*Client: Acme Mobility\n*Project: Booking app redesign\n*Contact: @sam.ito');
  });

  it('removes just the value inside a sentence', () => {
    const text = 'Senior UX for Acme, budget 120k, starts in March.';
    expect(removeSensitive(text, findSensitive(text))).toBe('Senior UX for Acme, starts in March.');
  });
});

describe('closedLinkService', () => {
  it('spots links the assistant cannot open', () => {
    expect(closedLinkService('Deck: https://docs.google.com/presentation/d/abc/edit')).toBe('Google Drive');
    expect(closedLinkService('see drive.google.com/file/d/xyz')).toBe('Google Drive');
    expect(closedLinkService('https://acme.sharepoint.com/sites/x/deck.pptx')).toBe('SharePoint or OneDrive');
    expect(closedLinkService(SAMPLE_REQUEST)).toBe('');
  });
});
