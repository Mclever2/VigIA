# Etapa 1: build de Vite.
# Las variables VITE_* se "hornean" en el bundle en este paso, por eso
# entran como ARG de build y NO como env vars de runtime del contenedor.
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_N8N_CERRAR_CASO_URL
ARG VITE_N8N_CARGAR_NOTAS_URL
ARG VITE_N8N_AGENDAR_REUNION_URL
ARG VITE_N8N_ENCUESTA_URL
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY \
    VITE_N8N_CERRAR_CASO_URL=$VITE_N8N_CERRAR_CASO_URL \
    VITE_N8N_CARGAR_NOTAS_URL=$VITE_N8N_CARGAR_NOTAS_URL \
    VITE_N8N_AGENDAR_REUNION_URL=$VITE_N8N_AGENDAR_REUNION_URL \
    VITE_N8N_ENCUESTA_URL=$VITE_N8N_ENCUESTA_URL

RUN npm run build

# Etapa 2: nginx sirviendo los estáticos (puerto 8080 para Cloud Run).
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
