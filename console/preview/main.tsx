import "./zod";
import { renderConsole } from "@luminyra/console/console";
import { startI18n } from "@luminyra/console/lib/i18n";
import { shareLook } from "@luminyra/console/lib/look";
import { nameConsoles, productNames } from "@luminyra/console/lib/products";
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
  product: {
    name: "console",
    logo: "https://images.luminyra.dev/luminyra/assets/sha256/d9cc8a9294f58186cccb2f5b42473c04b56ea1a350d6fb7d9f4ecac83239def7.webp",
    cover: "https://images.luminyra.dev/luminyra/assets/sha256/cbc0bc7bb9d4354ab32cc2d1dbfba3951aa97a664a87cc99e83c80b106975913.webp?v=1",
  },
  queryClient: createQueryClient({ onExpired: () => {} }),
});
// As from a console's config.json, which comes after the first render.
setTimeout(() => {
  shareLook(new URLSearchParams(window.location.search).get("look_domain") ?? undefined);
  nameConsoles(Object.fromEntries(productNames.map((name) => [name, `https://${name}.example.com/`])));
}, 100);
