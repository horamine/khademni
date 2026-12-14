// Used by the Docker image (ng build --configuration production,docker).
// apiUrl is empty: the browser calls /api and /ws on the same address as the site,
// and nginx (frontend/nginx.conf) forwards them to the gateway.
export const environment = {
  production: true,
  apiUrl: ''
};
