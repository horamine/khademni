# Étape 1 : compiler l'application Angular
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Build de production (code optimisé, noms de fichiers uniques à chaque version).
# La config "docker" fait seulement pointer l'API vers http://localhost:8080 (la gateway).
RUN npx ng build --configuration production,docker

# Étape 2 : servir les fichiers compilés avec Nginx
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html
EXPOSE 80
