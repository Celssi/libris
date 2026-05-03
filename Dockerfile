FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

ENV HOSTNAME=0.0.0.0
ENV PORT=8888
ENV APP_DATA_DIR=/app/data
ENV DEFAULT_LIBRARY_DIR=/library-books

EXPOSE 8888

CMD ["npm", "run", "start"]
