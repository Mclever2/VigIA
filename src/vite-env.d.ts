/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  readonly VITE_N8N_CERRAR_CASO_URL: string
  readonly VITE_N8N_CARGAR_NOTAS_URL: string
  readonly VITE_N8N_AGENDAR_REUNION_URL: string
  readonly VITE_N8N_ENCUESTA_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
