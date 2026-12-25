// Part is one page of a list as an API gives it, with the token of the next,
// or none on the last.
export interface Part<T> {
  items: T[];
  next?: string;
}

// How many empty pages are passed over in one go.
const most = 10;

// readPart reads the page of a token. An API that filters after it reads may
// answer with a page that is short, or empty, and go on: an empty one is passed
// over, so that a table does not say that there is nothing while there is more.
export async function readPart<T>(read: (token: string) => Promise<Part<T>>, token: string): Promise<Part<T>> {
  let part = await read(token);
  for (let n = 1; n < most && !part.items.length && part.next; n++) part = await read(part.next);
  return part;
}
