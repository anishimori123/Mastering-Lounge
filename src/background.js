/* Mastering Lounge - Copyright © 2026 Atsushi Dupuri Nishimori. All rights reserved. See LICENSE. */
/*
 * Mastering Lounge - background helper
 *
 * When you install or update the extension, YouTube tabs that are already open
 * do not have the Lounge inside them yet. This connects them right away,
 * so you do not have to reload YouTube by hand.
 */
const YT = ['https://www.youtube.com/*', 'https://music.youtube.com/*', 'https://m.youtube.com/*'];

chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: YT });
  for (const tab of tabs) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        // Same files, same order, as the content script list in manifest.json.
        files: chrome.runtime.getManifest().content_scripts[0].js
      });
    } catch (err) {
      // Some tabs (for example ones that are still loading or discarded) cannot be reached. That's fine.
      console.warn('[Mastering Lounge] could not connect tab', tab.id, err);
    }
  }
});
