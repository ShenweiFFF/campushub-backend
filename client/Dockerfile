FROM node:20-alpine AS build
WORKDIR /app
COPY src/types/contracts.ts src/types/contracts.ts
COPY client ./client
WORKDIR /app/client
ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm ci
RUN npm run build

FROM nginx:1.27-alpine
COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
