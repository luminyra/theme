import type { i18n } from "i18next";

// Each console has an instance of i18next of its own, so that two on one page
// keep their texts apart. These are those of the page now: the console's that
// draws the page, and those of the consoles embedded in it. This file imports
// nothing that Node's test runner cannot read.

let page: i18n | null = null;
const embedded = new Set<i18n>();

export function setPageText(i18n: i18n) {
  page = i18n;
}

export function addText(i18n: i18n) {
  if (i18n !== page) embedded.add(i18n);
}

// pageText is the console's that draws the page: what is not said by any one
// console, such as why a sign-in failed, is in its words.
export function pageText(): i18n | null {
  return page;
}

// texts are all of them, the page's last: the others speak a new language
// before the page's says so.
export function texts(): i18n[] {
  return page ? [...embedded, page] : [...embedded];
}
