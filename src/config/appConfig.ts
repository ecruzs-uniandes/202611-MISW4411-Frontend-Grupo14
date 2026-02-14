// ========================================
// CONFIGURACIÓN DE LA APLICACIÓN
// ========================================
// Archivo para que los estudiantes modifiquen

export const APP_CONFIG = {
  // ========== INFORMACIÓN DEL PROYECTO ==========
  // Cambiar por el nombre de su proyecto o grupo
  PROJECT_NAME: "Asistente Inteligente Desarollo FTD",
  
  // Número del grupo (opcional)
  GROUP_NUMBER: "Grupo 14", // Ejemplo: "Grupo 5" o null
  
  // Nombre(s) del/los estudiante(s) (opcional)
  STUDENT_NAMES: "Edwin Cruz - Omar Pava", // Ejemplo: "Seneca Uniandes - Aura Uniandes" o null
  
  // ========== DESCRIPCIÓN ==========
  DESCRIPTION: "Pregúntame sobre proyectos de desarrollo de software y posibles soluciones a problemas en producción.",
  
  // ========== CONFIGURACIÓN DEL CHAT ==========
  // Mensaje inicial del bot
  INITIAL_BOT_MESSAGE: "Hola 👋 Soy el **Asistente Inteligente Desarollo FTD**. Pregúntame sobre proyectos de desarrollo de software y posibles soluciones a problemas en producción.\n\n",
  
  // Placeholder del input
  INPUT_PLACEHOLDER: "Escribe tu pregunta sobre el desarrollo de software aquí...",
  
  // ========== CONFIGURACIÓN DEL BACKEND ==========
  // URL del backend (los estudiantes cambiarán esto por su servidor)
  BACKEND_URL: "http://104.197.32.113:8000",
  
  // Endpoint de la API
  API_ENDPOINT: "/api/v1/ask",
  
  // Parámetros por defecto para el RAG
  DEFAULT_COLLECTION: "test_collection",
  
  // ========== OPCIONES AVANZADAS DE RAG SEMANA 3 ==========
  // ⚠️ Solo activar estas opciones en Semana 3 si tu backend las soporta
  
  // Activar/desactivar reranking de documentos recuperados
  USE_RERANKING: false,
  
  // Activar/desactivar reescritura de consultas con LLM
  USE_QUERY_REWRITING: false,
  
};

// ========================================
// FUNCIONES AUXILIARES
// ========================================
// No modificar estas funciones

/**
 * Genera el título completo de la aplicación
 * Incluye nombre del proyecto, grupo y estudiantes si están definidos
 */
export const getFullTitle = (): string => {
  let title = APP_CONFIG.PROJECT_NAME;
  
  if (APP_CONFIG.GROUP_NUMBER) {
    title += ` - ${APP_CONFIG.GROUP_NUMBER}`;
  }
  
  if (APP_CONFIG.STUDENT_NAMES) {
    title += ` - ${APP_CONFIG.STUDENT_NAMES}`;
  }
  
  return title;
};

/**
 * Genera la URL completa del backend
 */
export const getBackendUrl = (): string => {
  return `${APP_CONFIG.BACKEND_URL}${APP_CONFIG.API_ENDPOINT}`;
};

/**
 * Genera el cuerpo de la petición al backend
 * Envía solo los parámetros obligatorios (question y collection)
 * Los parámetros opcionales solo se incluyen si están activados en APP_CONFIG
 */
export const createRequestBody = (question: string) => {
  const body: any = {
    question,
    collection: APP_CONFIG.DEFAULT_COLLECTION,
  };

  // Solo agregar parámetros opcionales si están activados (Semana 3)
  if (APP_CONFIG.USE_RERANKING) {
    body.use_reranking = true;
  }
  
  if (APP_CONFIG.USE_QUERY_REWRITING) {
    body.use_query_rewriting = true;
  }

  return body;
};
