import { navegar, useRuta } from "../router";

export function useRouter() {
  return {
    push: (href: string) => navegar(href),
    replace: (href: string) => navegar(href, true),
    back: () => history.back(),
  };
}

export function useSearchParams() {
  return new URLSearchParams(useRuta().search);
}

export function usePathname() {
  return useRuta().path;
}

export class NoEncontrado extends Error {}

export function notFound(): never {
  throw new NoEncontrado();
}
