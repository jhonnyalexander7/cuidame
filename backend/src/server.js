import { config } from './config.js';
import { createStore } from './db/index.js';
import { createApp } from './app.js';

const store = createStore();
const app = createApp(store);

app.listen(config.port, () => {
  console.log(`Cuídame API escuchando en http://localhost:${config.port} (modo: ${store.mode})`);
});
