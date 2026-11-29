FROM node:22-alpine AS build
WORKDIR /build
ARG VITE_API_URL=%API_URL%
ARG VITE_SITE_URL=%SITE_URL%
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SITE_URL=$VITE_SITE_URL
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM scratch AS dist
COPY --from=build /build/dist /

FROM nginx:1.29-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 docker/apply-env.sh /docker-entrypoint.d/40-apply-env.sh
COPY --from=build /build/dist /usr/share/nginx/html
