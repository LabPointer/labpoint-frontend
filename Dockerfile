FROM node:lts-trixie

WORKDIR /app

COPY package.json package.json
RUN npm install

COPY . .
# O Vite embute as variáveis VITE_* no bundle durante o build: um .env ou variável de painel lido só em runtime
# não muda a URL da API. HOST e PORT são lidos em runtime pelo servidor.
ENV VITE_API_URL=https://labpoint-backend.discloud.app \
    HOST=0.0.0.0 \
    PORT=8080
RUN npm run build

EXPOSE 8080

CMD ["npm", "run", "start"]