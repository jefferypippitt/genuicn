import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
The playground replays its first recorded chat on load. Wait for that prompt to show as the user's message.
*/
export async function expectReplayedPrompt(page: Page, prompt: string) {
  const [firstLine] = prompt.split("\n", 1);
  // A pasted, multi-line prompt doesn't match as one exact string, so match its first line inside the message.
  const locator =
    firstLine === prompt
      ? page.getByText(prompt, { exact: true })
      : page.getByText(firstLine);
  await expect(locator.first()).toBeVisible();
}
