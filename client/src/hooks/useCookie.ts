import Cookies from "js-cookie";

export const getCookie = (key: string): string | undefined => Cookies.get(key);

export const setCookie = (
  key: string,
  value: string,
  options?: Cookies.CookieAttributes,
): void => {
  Cookies.set(key, value, options);
};

export const removeCookie = (key: string): void => {
  Cookies.remove(key);
};
