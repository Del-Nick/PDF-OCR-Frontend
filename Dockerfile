FROM nginx:stable-alpine
LABEL authors="Del-Nick (https://github.com/Del-Nick)"

COPY . /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]