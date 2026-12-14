import { splitByTrade } from './projects';
import { Project } from '../../../core/models/project.model';

const project = (id: number, tradeCode: string | null): Project =>
  ({ id, title: 'P' + id, description: '', requiredSkills: [], budget: 1000, tradeCode });

describe('splitByTrade ("Parcourir les projets")', () => {
  const projects = [project(1, 'UI_DESIGNER'), project(2, 'FRONTEND_DEV'), project(3, null), project(4, 'FRONTEND_DEV')];

  it('shows the projects of my métier first, in their order', () => {
    const { mine, others } = splitByTrade(projects, 'FRONTEND_DEV');
    expect(mine.map(p => p.id)).toEqual([2, 4]);
    expect(others.map(p => p.id)).toEqual([1, 3]);
  });

  it('keeps every project in one list without a métier', () => {
    expect(splitByTrade(projects, null)).toEqual({ mine: [], others: projects });
  });
});
