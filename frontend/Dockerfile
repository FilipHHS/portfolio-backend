# 1. React-app bouwen
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# 2. Statische bestanden serveren met Nginx
FROM nginx:alpine
# De nginx-image vult ${API_URL} in bij het opstarten
COPY nginx.conf /etc/nginx/templates/default.conf.template
ENV API_URL=http://api:8080
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
