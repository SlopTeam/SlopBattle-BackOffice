# Image d'exécution seule : nginx + le build Angular déjà fait par la CI.
# Pas d'étape Node ici : la CI a déjà fait npm ci + ng build, inutile de le refaire dans Docker.
# En local : npx ng build --configuration staging && docker build -t slopbattle-backoffice .
FROM nginx:1.29-alpine-slim
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/SlopBattle-backOffice/browser /usr/share/nginx/html
