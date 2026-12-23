import "./zod";
import { renderConsole } from "@luminyra/console/console";
import { startI18n } from "@luminyra/console/lib/i18n";
import { shareLook } from "@luminyra/console/lib/look";
import { createQueryClient } from "@luminyra/console/lib/query";
import { startTheme } from "@luminyra/console/theme-provider";
import { RouterProvider } from "@tanstack/react-router";

import en from "./locales/en.json";
import { router } from "./router";
import "sonner/dist/styles.css";
import "./styles.css";

startTheme("console");
await startI18n({ name: "console", en, zh: () => import("./locales/zh.json") });
renderConsole(<RouterProvider router={router} />, {
  product: { name: "console" },
  queryClient: createQueryClient({ onExpired: () => {} }),
});
// As from a console's config.json, which comes after the first render.
setTimeout(() => shareLook(new URLSearchParams(window.location.search).get("look_domain") ?? undefined), 100);
