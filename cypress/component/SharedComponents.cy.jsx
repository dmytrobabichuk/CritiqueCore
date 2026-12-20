import { MemoryRouter } from 'react-router';
import AuthLayout from '../../src/components/AuthLayout';
import Button from '../../src/components/Button';
import CodeBlock from '../../src/components/CodeBlock';
import Field from '../../src/components/Field';
import Panel from '../../src/components/Panel';
import TopicCard from '../../src/components/TopicCard';

describe('Button', () => {
  it('виконує дію після натискання', () => {
    const onClick = cy.stub().as('clicked');
    cy.mount(<Button onClick={onClick}>Зберегти</Button>);
    cy.contains('button', 'Зберегти').should('have.attr', 'type', 'button').click();
    cy.get('@clicked').should('have.been.calledOnce');
  });

  it('підтримує тип submit і вимкнений стан', () => {
    cy.mount(
      <Button type="submit" disabled>
        Збереження
      </Button>,
    );
    cy.get('button').should('have.attr', 'type', 'submit').and('be.disabled');
  });

  it('створює посилання, якщо задано to', () => {
    cy.mount(
      <MemoryRouter>
        <Button secondary to="/login">
          Увійти
        </Button>
      </MemoryRouter>,
    );
    cy.contains('a', 'Увійти').should('have.attr', 'href', '/login');
  });
});

describe('Field, Panel і CodeBlock', () => {
  it('Field пов’язує підпис із полем і відображає підказку', () => {
    cy.mount(
      <Field id="email" label="Пошта" hint="Вкажи адресу">
        <input id="email" />
      </Field>,
    );
    cy.contains('label', 'Пошта').should('have.attr', 'for', 'email');
    cy.get('#email').type('student@example.test').should('have.value', 'student@example.test');
    cy.contains('small', 'Вкажи адресу').should('be.visible');
  });

  it('Field працює без підказки', () => {
    cy.mount(
      <Field id="name" label="Ім’я">
        <input id="name" />
      </Field>,
    );
    cy.get('#name').should('be.visible');
    cy.get('small').should('not.exist');
  });

  it('Panel показує заголовок і вміст', () => {
    cy.mount(
      <Panel title="Деталі">
        <p>Опис теми</p>
      </Panel>,
    );
    cy.get('h2').should('have.text', 'Деталі');
    cy.contains('p', 'Опис теми').should('be.visible');
  });

  it('Panel може показувати тільки вміст', () => {
    cy.mount(<Panel>Без заголовка</Panel>);
    cy.get('section').should('contain.text', 'Без заголовка');
    cy.get('h2').should('not.exist');
  });

  it('CodeBlock показує назву файлу й код як текст', () => {
    cy.mount(<CodeBlock filename="app.jsx">{'const item = <div />;'}</CodeBlock>);
    cy.contains('app.jsx').should('be.visible');
    cy.get('pre code').should('have.text', 'const item = <div />;');
    cy.get('pre code div').should('not.exist');
  });
});

describe('TopicCard і AuthLayout', () => {
  it('картка показує дані теми та посилання', () => {
    cy.mount(
      <MemoryRouter>
        <TopicCard
          author="Олена"
          title="React"
          description="Питання"
          tags="jsx"
          status="Вирішено"
          to="/discussion/1"
        />
      </MemoryRouter>,
    );
    cy.contains('h2 a', 'React').should('have.attr', 'href', '/discussion/1');
    cy.get('article')
      .should('contain.text', 'Олена')
      .and('contain.text', 'Питання')
      .and('contain.text', 'jsx')
      .and('contain.text', 'Вирішено');
  });

  it('картка без адреси показує звичайний заголовок', () => {
    cy.mount(<TopicCard title="React" />);
    cy.get('h2').should('have.text', 'React');
    cy.get('h2 a').should('not.exist');
  });

  it('AuthLayout показує переданий вміст і посилання на головну', () => {
    cy.mount(
      <MemoryRouter>
        <AuthLayout>
          <h1>Вхід</h1>
        </AuthLayout>
      </MemoryRouter>,
    );
    cy.get('h1').should('have.text', 'Вхід');
    cy.contains('a', 'CritiqueCore').should('have.attr', 'href', '/');
  });
});
