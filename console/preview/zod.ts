import { config } from "zod";

// zod compiles its checks with eval, which the consoles' CSP forbids: this
// module turns that off, and is imported before any schema is made.
config({ jitless: true });
