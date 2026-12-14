export {};

declare global {
  interface Window {
    civiclens?: {
      apiBaseUrl: string;
    };
  }
}
