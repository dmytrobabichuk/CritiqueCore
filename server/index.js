import { createApp } from './app.js';
import * as store from './store.js';

const app = createApp(store);
const port = Number(process.env.PORT || 3007);
const server = app.listen(port, '127.0.0.1', () => {
  console.log(`CritiqueCore API: http://127.0.0.1:${server.address().port}/api`);
});
