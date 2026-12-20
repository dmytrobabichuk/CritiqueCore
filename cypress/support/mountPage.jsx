import { MemoryRouter } from 'react-router';
import AuthProvider from '../../src/context/AuthProvider';

export const student = { id: 'student-1', name: 'Олена' };

export function mockSession(user = null) {
  cy.intercept('GET', '**/api/auth/me', { body: { user } }).as('session');
}

export function mountPage(page, path = '/') {
  cy.mount(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>{page}</AuthProvider>
    </MemoryRouter>,
  );
}
