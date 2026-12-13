import serverless from 'serverless-http';
import { createApp } from '../../server/app.js';
import * as store from '../db-store.js';

export const handler = serverless(createApp(store, { hosted: true }));
