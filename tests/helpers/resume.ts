import type { Page } from '@playwright/test';

export async function recordResumeActions(page: Page) {
  await page.addInitScript(() => {
    const recorded: string[] = [];
    const record = (url: string) => {
      recorded.push(url);
      document.body.dataset.resumeActions = JSON.stringify(recorded);
    };
    window.open = (url) => {
      if (url) record(String(url));
      return null;
    };
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.href.includes('export=download')) record(this.href);
      else click.call(this);
    };
  });
}
