import { useContext } from 'react';
import AppShell from '../../src/components/AppShell';
import AuthContext from '../../src/context/AuthContext';
import AuthPage from '../../src/pages/AuthPage';
import App from '../../src/App';
import { mockSession, mountPage, student } from '../support/mountPage';

function SessionStatus() {
  const { user, loading } = useContext(AuthContext);
  return <p>{loading ? 'Чекаємо на сесію' : (user?.name ?? 'Гість')}</p>;
}

function fillLogin() {
  cy.get('#email').type('student@example.test');
  cy.get('#password').type('example-password', { log: false });
}

describe('AuthProvider і AppShell', () => {
  it('відновлює сесію і передає користувача в шапку', () => {
    cy.intercept('GET', '**/api/auth/me', { delay: 300, body: { user: student } }).as('session');
    mountPage(
      <AppShell breadcrumb="Тема">
        <SessionStatus />
      </AppShell>,
    );
    cy.contains('main', 'Чекаємо на сесію').should('be.visible');
    cy.wait('@session');
    cy.contains('main', 'Олена').should('be.visible');
    cy.contains('header', 'Олена').should('be.visible');
    cy.contains('a', 'Обговорення').should('have.attr', 'aria-current', 'page');
  });

  it('залишає гостьовий стан після помилки перевірки сесії', () => {
    cy.intercept('GET', '**/api/auth/me', { statusCode: 500, body: { message: 'Помилка' } }).as(
      'session',
    );
    mountPage(
      <AppShell breadcrumb="Тема">
        <SessionStatus />
      </AppShell>,
    );
    cy.wait('@session');
    cy.contains('main', 'Гість').should('be.visible');
    cy.contains('a', 'Вхід').should('have.attr', 'href', '/login');
  });

  it('надсилає запит виходу і показує гостьове меню', () => {
    mockSession(student);
    cy.intercept('POST', '**/api/auth/logout', { body: { ok: true } }).as('logout');
    mountPage(<AppShell breadcrumb="Тема">Вміст сторінки</AppShell>, '/review');
    cy.contains('a', 'Code Review').should('have.attr', 'aria-current', 'page');
    cy.contains('main', 'Вміст сторінки').should('be.visible');
    cy.contains('button', 'Вийти').click();
    cy.wait('@logout');
    cy.contains('a', 'Вхід').should('be.visible');
  });

  it('показує помилку виходу та залишає користувача в меню', () => {
    mockSession(student);
    cy.intercept('POST', '**/api/auth/logout', {
      statusCode: 500,
      body: { message: 'Не вдалося вийти' },
    });
    mountPage(<AppShell breadcrumb="Тема">Вміст</AppShell>);
    cy.contains('button', 'Вийти').click();
    cy.get('[role="alert"]').should('have.text', 'Не вдалося вийти');
    cy.contains('header', 'Олена').should('be.visible');
  });
});

describe('AuthPage', () => {
  beforeEach(() => {
    mockSession();
  });

  it('показує помилку для неправильного пароля', () => {
    cy.intercept('POST', '**/api/auth/login', {
      statusCode: 401,
      body: { message: 'Неправильний пароль' },
    }).as('login');
    mountPage(<AuthPage />, '/login');
    cy.wait('@session');
    cy.get('#name').should('not.exist');
    fillLogin();
    cy.contains('button', 'Увійти').click();
    cy.wait('@login').its('request.body.email').should('eq', 'student@example.test');
    cy.get('[role="alert"]').should('have.text', 'Неправильний пароль');
  });

  it('після входу відкриває стрічку і показує ім’я користувача', () => {
    cy.intercept('POST', '**/api/auth/login', { body: { user: student } }).as('login');
    cy.intercept('GET', '**/api/topics*', { body: [] });
    mountPage(<App />, '/login');
    cy.wait('@session');
    fillLogin();
    cy.contains('button', 'Увійти').click();
    cy.wait('@login');
    cy.get('h1').should('have.text', 'Обговорення');
    cy.contains('header', 'Олена').should('be.visible');
  });

  it('надсилає ім’я при реєстрації і блокує кнопку до відповіді', () => {
    cy.intercept('POST', '**/api/auth/register', {
      delay: 600,
      statusCode: 201,
      body: { user: student },
    }).as('register');
    cy.intercept('GET', '**/api/topics*', { body: [] });
    mountPage(<App />, '/register');
    cy.wait('@session');
    cy.get('#name').type('Олена');
    fillLogin();
    cy.contains('button', 'Зареєструватися').click();
    cy.contains('button', 'Зачекай…').should('be.disabled');
    cy.wait('@register').its('request.body.name').should('eq', 'Олена');
    cy.get('h1').should('have.text', 'Обговорення');
  });
});
