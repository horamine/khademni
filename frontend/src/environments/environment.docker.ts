// Used by the Docker image (ng build --configuration production,docker):
// production build, API served by the gateway published on localhost:8080.
export const environment = {
  production: true,
  apiUrl: 'http://localhost:8080'
};
