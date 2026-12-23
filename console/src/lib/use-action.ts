import { useMutation, type UseMutationOptions } from "@tanstack/react-query";
import { useRef } from "react";

// useAction is useMutation for a button: while one run is on its way, a
// second click does nothing. isPending alone is a moment too late for
// that, because it reaches the button only at the next render.
export function useAction<R, V = void>(options: UseMutationOptions<R, Error, V>) {
  const running = useRef(false);
  const mutation = useMutation({
    ...options,
    onSettled: (...args) => {
      running.current = false;
      return options.onSettled?.(...args);
    },
  });
  const mutate = (values: V) => {
    if (running.current) return;
    running.current = true;
    mutation.mutate(values);
  };
  return { ...mutation, mutate };
}
