import { createApp } from './server/app.ts';
import { config } from './server/config.ts';

const app = await createApp({ vite: !config.isProduction });
const PORT = Number(process.env.PORT || 3000);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`StepInside platform listening on http://0.0.0.0:${PORT}`);
});
