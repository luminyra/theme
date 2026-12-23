import { CircleAlert } from "lucide-react";

import { useProduct } from "./console";
import { Alert, AlertDescription } from "./ui/alert";

// ErrorAlert says what failed, or nothing when nothing did, with what the
// console has to do about it (Product.errorAction); onDone then puts away
// the form the error is in.
export function ErrorAlert({ error, className, onDone }: { error?: Error | string | null; className?: string; onDone?: () => void }) {
  const { errorAction } = useProduct();
  if (!error) return null;
  return (
    <Alert variant="destructive" className={className}>
      <CircleAlert />
      <AlertDescription className="break-words">
        {typeof error === "string" ? error : error.message}
        {typeof error !== "string" && errorAction?.(error, onDone)}
      </AlertDescription>
    </Alert>
  );
}
