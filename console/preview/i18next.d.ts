import "i18next";

import type shared from "../src/locales/en.json";
import type en from "./locales/en.json";

// Translation keys are checked against the English resources: the shared
// ones and the preview's own.
declare module "i18next" {
  interface CustomTypeOptions {
    resources: { translation: typeof shared & typeof en };
  }
}
