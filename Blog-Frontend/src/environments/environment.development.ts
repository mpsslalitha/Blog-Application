export const environment = {
  production: false,
  /**
   * Relative `/api` uses Angular's `proxy.conf.json` during `ng serve`,
   * avoiding browser CORS for local development.
   * Direct backend CORS is still configured for `http://localhost:4200`.
   */
  apiBaseUrl: '/api',
};
