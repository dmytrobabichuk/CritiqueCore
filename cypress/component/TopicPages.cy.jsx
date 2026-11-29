import App from '../../src/App';
import HomePage from '../../src/pages/HomePage';
import CreateTopicPage from '../../src/pages/CreateTopicPage';
import { mockSession, mountPage, student } from '../support/mountPage';

const topic = {
  id: 'topic-1',
  title: 'Питання про React',
  body: 'Як передати дані в компонент?',
  author: student,
  createdAt: '2026-11-22T10:00:00Z',
  tags: ['react'],
  code: '<Button />',
  comments: [],
  resolved: false,
};

describe('HomePage і маршрути', () => {
  it('показує порожню стрічку після завантаження', () => {
    mockSession();
    cy.intercept('GET', '**/api/topics*', { delay: 300, body: [] }).as('topics');
    mountPage(<HomePage />);
    cy.get('[role="status"]').should('have.text', 'Завантаження…');
    cy.wait('@topics');
    cy.contains('h2', 'Тем поки немає').should('be.visible');
  });

  it('відновлює стрічку після помилки і повторної спроби', () => {
    mockSession();
    cy.intercept('GET', '**/api/topics*', { body: [topic] }).as('topics');
    cy.intercept(
      { method: 'GET', url: '**/api/topics*', times: 1 },
      { statusCode: 500, body: { message: 'Сервер недоступний' } },
    ).as('failed');
    mountPage(<HomePage />);
    cy.wait('@failed');
    cy.get('[role="alert"]').should('contain.text', 'Сервер недоступний');
    cy.contains('button', 'Повторити').click();
    cy.wait('@topics');
    cy.contains('a', topic.title).should('have.attr', 'href', '/discussion/topic-1');
  });

  it('передає текст пошуку і тип review у запиті', () => {
    mockSession();
    cy.intercept('GET', '**/api/topics*', { body: [{ ...topic, resolved: true }] }).as('topics');
    mountPage(<App />, '/review');
    cy.wait('@topics').its('request.query.type').should('eq', 'review');
    cy.get('input[name="q"]').type('React');
    cy.contains('button', 'Знайти').click();
    cy.wait('@topics').its('request.query.q').should('eq', 'React');
    cy.get('h1').should('have.text', 'Code Review');
    cy.contains('Вирішено').should('be.visible');
  });

  it('показує NotFoundPage для невідомої адреси', () => {
    mockSession();
    mountPage(<App />, '/missing');
    cy.get('h1').should('have.text', 'Сторінку не знайдено');
    cy.contains('a', 'До обговорень').should('have.attr', 'href', '/');
  });
});

describe('CreateTopicPage', () => {
  it('пропонує увійти, коли сесії немає', () => {
    cy.intercept('GET', '**/api/auth/me', { delay: 300, body: { user: null } }).as('session');
    mountPage(<CreateTopicPage />, '/create');
    cy.contains('Перевірка сесії…').should('be.visible');
    cy.wait('@session');
    cy.contains('h2', 'Потрібен вхід').should('be.visible');
    cy.get('form').should('not.exist');
  });

  it('надсилає дані теми та відкриває її сторінку', () => {
    mockSession(student);
    cy.intercept('POST', '**/api/topics', { delay: 600, statusCode: 201, body: topic }).as(
      'create',
    );
    cy.intercept('GET', '**/api/topics/topic-1', { body: topic });
    mountPage(<App />, '/create');
    cy.get('#title').type(topic.title);
    cy.get('#body').type(topic.body);
    cy.get('#tags').type('react, , jsx');
    cy.contains('button', 'Опублікувати тему').click();
    cy.contains('button', 'Збереження…').should('be.disabled');
    cy.wait('@create')
      .its('request.body')
      .should('deep.include', { title: topic.title, tags: ['react', 'jsx'] });
    cy.get('h1').should('have.text', topic.title);
  });

  it('показує помилку збереження і залишає введений текст', () => {
    mockSession(student);
    cy.intercept('POST', '**/api/topics', { statusCode: 400, body: { message: 'Перевір теги' } });
    mountPage(<CreateTopicPage />, '/create');
    cy.get('#title').type(topic.title);
    cy.get('#body').type(topic.body);
    cy.contains('button', 'Опублікувати тему').click();
    cy.get('[role="alert"]').should('have.text', 'Перевір теги');
    cy.get('#title').should('have.value', topic.title);
  });
});

describe('TopicPage', () => {
  it('показує допис, код і запрошення увійти для гостя', () => {
    mockSession();
    cy.intercept('GET', '**/api/topics/topic-1', { body: topic });
    mountPage(<App />, '/discussion/topic-1');
    cy.get('h1').should('have.text', topic.title);
    cy.get('pre code').should('have.text', topic.code);
    cy.contains('a', 'Увійди, щоб відповісти').should('have.attr', 'href', '/login');
    cy.contains('button', 'Позначити вирішеною').should('not.exist');
  });

  it('відображає помилку, якщо теми немає', () => {
    mockSession();
    cy.intercept('GET', '**/api/topics/topic-1', {
      statusCode: 404,
      body: { message: 'Тему не знайдено' },
    });
    mountPage(<App />, '/discussion/topic-1');
    cy.get('[role="alert"]').should('have.text', 'Тему не знайдено');
  });

  it('надсилає відповідь і оновлює список', () => {
    mockSession({ id: 'reader-2', name: 'Андрій' });
    const reply = {
      id: 'reply-1',
      author: { name: 'Андрій' },
      body: 'Передай значення через props.',
    };
    let current = { ...topic, code: '' };
    cy.intercept('GET', '**/api/topics/topic-1', (req) => req.reply({ body: current }));
    cy.intercept('POST', '**/api/topics/topic-1/comments', (req) => {
      current = { ...current, comments: [reply] };
      req.reply({ statusCode: 201, body: current });
    }).as('reply');
    mountPage(<App />, '/discussion/topic-1');
    cy.get('#comment').type(reply.body);
    cy.contains('button', 'Позначити вирішеною').should('not.exist');
    cy.contains('button', 'Надіслати відповідь').click();
    cy.wait('@reply').its('request.body.body').should('eq', reply.body);
    cy.contains('h2', 'Відповіді · 1').should('be.visible');
    cy.contains('p', reply.body).should('be.visible');
    cy.get('#comment').should('have.value', '');
  });

  it('показує помилку надсилання відповіді', () => {
    mockSession(student);
    cy.intercept('GET', '**/api/topics/topic-1', { body: topic });
    cy.intercept('POST', '**/api/topics/topic-1/comments', {
      statusCode: 400,
      body: { message: 'Перевір відповідь' },
    });
    mountPage(<App />, '/discussion/topic-1');
    cy.get('#comment').type('Тестова відповідь');
    cy.contains('button', 'Надіслати відповідь').click();
    cy.get('[role="alert"]').should('have.text', 'Перевір відповідь');
  });

  it('дає автору змогу позначити тему вирішеною', () => {
    mockSession(student);
    let resolved = false;
    cy.intercept('GET', '**/api/topics/topic-1', (req) =>
      req.reply({ body: { ...topic, resolved } }),
    );
    cy.intercept('POST', '**/api/topics/topic-1/resolve', (req) => {
      resolved = true;
      req.reply({ body: { ...topic, resolved } });
    }).as('resolve');
    mountPage(<App />, '/discussion/topic-1');
    cy.contains('button', 'Позначити вирішеною').click();
    cy.wait('@resolve');
    cy.contains('p', 'Вирішено').should('be.visible');
    cy.contains('button', 'Позначити вирішеною').should('not.exist');
  });

  it('повідомляє автору про помилку зміни статусу', () => {
    mockSession(student);
    cy.intercept('GET', '**/api/topics/topic-1', { body: topic });
    cy.intercept('POST', '**/api/topics/topic-1/resolve', {
      statusCode: 403,
      body: { message: 'Немає доступу' },
    });
    mountPage(<App />, '/discussion/topic-1');
    cy.contains('button', 'Позначити вирішеною').click();
    cy.get('[role="alert"]').should('have.text', 'Немає доступу');
  });
});
