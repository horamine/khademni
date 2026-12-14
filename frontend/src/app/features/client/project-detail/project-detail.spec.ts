import { sortApplications } from './project-detail';
import { Application } from '../../../core/models/application.model';

const app = (id: number, matchScore: number | null, appliedAt: string): Application =>
  ({ id, projectId: 4, freelancerId: id, matchScore, appliedAt });

describe('sortApplications (applications received)', () => {
  const apps = [
    app(1, 62, '2026-12-01T10:00:00+01:00'),
    app(2, 91, '2026-12-02T10:00:00+01:00'),
    app(3, null, '2026-12-05T10:00:00+01:00'),
    app(4, 91, '2026-12-03T10:00:00+01:00')
  ];

  it('puts the best compatibility first, unknown scores last, ties newest first', () => {
    expect(sortApplications(apps, 'score').map(a => a.id)).toEqual([4, 2, 1, 3]);
  });

  it('can list them newest first', () => {
    expect(sortApplications(apps, 'date').map(a => a.id)).toEqual([3, 4, 2, 1]);
  });

  it('does not change the list it is given', () => {
    sortApplications(apps, 'score');
    expect(apps.map(a => a.id)).toEqual([1, 2, 3, 4]);
  });
});
