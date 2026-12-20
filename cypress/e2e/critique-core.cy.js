const password = 'lab9-demo-password';

function register(name, email) {
  cy.visit('/register');
  cy.get('#name').type(name);
  cy.get('#email').type(email);
  cy.get('#password').type(password, { log: false });
  cy.contains('button', 'Зареєструватися').click();
  cy.location('pathname').should('eq', '/');
  cy.contains('header', name).should('be.visible');
}

function login(email, value) {
  cy.visit('/login');
  cy.get('#email').type(email);
  cy.get('#password').type(value, { log: false });
  cy.contains('button', 'Увійти').click();
}

describe('Сценарії CritiqueCore', () => {
  it('реєструє користувача, відновлює сесію та перевіряє повторний вхід', () => {
    const email = 'olena-e2e@example.test';
    register('Олена Тест', email);

    cy.reload();
    cy.contains('header', 'Олена Тест').should('be.visible');
    cy.contains('button', 'Вийти').click();
    cy.contains('header a', 'Вхід').should('be.visible');

    login(email, 'incorrect-password');
    cy.get('[role="alert"]').should('contain.text', 'Неправильна пошта або пароль');
    cy.location('pathname').should('eq', '/login');

    login(email, password);
    cy.location('pathname').should('eq', '/');
    cy.contains('header', 'Олена Тест').should('be.visible');
  });

  it('створює тему, знаходить її і зберігає відповідь та статус', () => {
    const title = 'Питання про React у тесті';
    const reply = 'Значення можна передати через props.';
    const body = 'Як передати дані у вкладений компонент React?';
    register('Андрій Тест', 'andrii-e2e@example.test');

    cy.contains('main a', 'Створити тему').click();
    cy.get('#title').type(title);
    cy.get('#body').type(body);
    cy.get('#tags').type('react, props');
    cy.contains('button', 'Опублікувати тему').click();
    cy.location('pathname').should('match', /^\/discussion\/[^/]+$/);
    cy.get('h1').should('have.text', title);

    cy.contains('header a', 'CritiqueCore').click();
    cy.get('input[name="q"]').type('React');
    cy.contains('button', 'Знайти').click();
    cy.location('search').should('include', 'q=React');
    cy.contains('main a', title).click();
    cy.get('h1').should('have.text', title);
    cy.get('#comment').type(reply);
    cy.contains('button', 'Надіслати відповідь').click();
    cy.contains('h2', 'Відповіді · 1').should('be.visible');
    cy.contains('button', 'Позначити вирішеною').click();
    cy.contains('main p', 'Вирішено').should('be.visible');

    cy.reload();
    cy.get('h1').should('have.text', title);
    cy.contains('p', reply).should('be.visible');
    cy.contains('main p', 'Вирішено').should('be.visible');
    cy.screenshot('Тема після оновлення', { capture: 'viewport' });
  });

  it('пропонує гостю увійти перед створенням теми', () => {
    cy.visit('/create');
    cy.contains('h2', 'Потрібен вхід').should('be.visible');
    cy.get('input[name="title"]').should('not.exist');
    cy.screenshot('Гостьовий доступ', { capture: 'viewport' });
    cy.contains('main a', 'Увійти').click();
    cy.location('pathname').should('eq', '/login');
    cy.get('h1').should('have.text', 'З поверненням');
  });
});
