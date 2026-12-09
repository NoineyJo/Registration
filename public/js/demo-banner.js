// Shows elements marked .demo-only when the site runs without its server.
import { serverAvailable } from './demo-store.js';
serverAvailable().then((ok) => {
  if (!ok) document.querySelectorAll('.demo-only').forEach((el) => { el.hidden = false; });
});
