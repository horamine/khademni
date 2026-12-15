import { afterRegisterRoute } from './register';
import { Role } from '../../../core/models/user.model';

describe('After signing up', () => {
  it('a freelancer lands on « Mon portfolio »', () => {
    expect(afterRegisterRoute(Role.FREELANCER, '/freelancer/dashboard')).toBe('/freelancer/portfolio');
  });

  it('a company lands on its dashboard', () => {
    expect(afterRegisterRoute(Role.CLIENT, '/client/dashboard')).toBe('/client/dashboard');
  });
});
