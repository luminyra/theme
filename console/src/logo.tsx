import { cn } from "cn";

import { useProduct } from "./console";

// Logo is the product's mark, the same art as its README and the Luminyra
// site.
export function Logo({ className }: { className?: string }) {
  return <img src={useProduct().logo} alt="" width={64} height={64} className={cn("rounded-[22%] shadow-xs ring-1 ring-foreground/10", className)} />;
}
