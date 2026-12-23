import { NotFound } from "@luminyra/console/not-found";
import { createHashHistory, createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";

import { Layout } from "./layout";
import { Base } from "./pages/base";
import { Charts } from "./pages/charts";
import { Detail } from "./pages/detail";
import { Forms } from "./pages/forms";
import { Lists } from "./pages/lists";
import { Overview } from "./pages/overview";
import { SignIn } from "./pages/sign-in";
import { Boot, Loading, States } from "./pages/states";

const root = createRootRoute({ component: Outlet });
const shell = createRoute({ getParentRoute: () => root, id: "shell", component: Layout, notFoundComponent: NotFound });
const getParentRoute = () => shell;

const routeTree = root.addChildren([
  createRoute({ getParentRoute: () => root, path: "/sign-in", component: SignIn }),
  createRoute({ getParentRoute: () => root, path: "/booting", component: Boot }),
  shell.addChildren([
    createRoute({ getParentRoute, path: "/", component: Overview }),
    createRoute({ getParentRoute, path: "/lists", component: Lists }),
    createRoute({ getParentRoute, path: "/lists/$name", component: Detail }),
    createRoute({ getParentRoute, path: "/forms", component: Forms }),
    createRoute({ getParentRoute, path: "/charts", component: Charts }),
    createRoute({ getParentRoute, path: "/states", component: States }),
    createRoute({ getParentRoute, path: "/loading", component: Loading }),
    createRoute({ getParentRoute, path: "/base", component: Base }),
    createRoute({ getParentRoute, path: "$", component: NotFound }),
  ]),
]);

export const router = createRouter({ routeTree, history: createHashHistory() });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
