// Shows the banner for how this site is running: .demo-only when applications
// stay in the browser, .register-only when they go to the SharePoint register.
import { siteMode } from './demo-store.js';
siteMode().then((mode) => {
  document.querySelectorAll(`.${mode}-only`).forEach((el) => { el.hidden = false; });
});
