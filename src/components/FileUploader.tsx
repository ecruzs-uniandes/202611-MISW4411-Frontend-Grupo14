/**
 * @fileoverview FileUploader Component
 * 
 * Componente para la carga de documentos desde URL al sistema RAG.
 * Permite configurar parámetros de procesamiento y chunking.
 * El sistema descarga automáticamente todos los documentos disponibles en la URL.
 * 
 * @author Universidad de los Andes
 * @version 1.0.0
 */

import { useState, useEffect, useRef } from "react";
import { useNotifications } from '../contexts/NotificationContext';

// Tipos de estrategias de chunking
type ChunkingStrategy = "recursive_character" | "fixed_size" | "semantic" | "document_structure" | "linguistic_units";

/**
 * Componente para cargar documentos desde URL
 * 
 * Funcionalidades principales:
 * - Selección de estrategia de chunking
 * - Configuración de opciones de procesamiento
 * - Validación de entrada y notificaciones en tiempo real
 * - Polling automático para verificar estado del procesamiento
 * 
 * @param baseUrl - URL base del backend (por defecto: http://localhost:8000)
 * @returns JSX.Element
 */
export default function URLUploader({ baseUrl = "http://104.197.32.113:8000" }: URLUploaderProps) {
  const { addNotification, updateNotification } = useNotifications();
  
  // Referencias para mantener valores actualizados en el polling
  const updateNotificationRef = useRef(updateNotification);
  const addNotificationRef = useRef(addNotification);
  const collectionNameRef = useRef("");
  
  const [input, setInput] = useState("");
  const [collectionName, setCollectionName] = useState("test_collection");
  
  // Estados de chunking
  const [chunkingStrategy, setChunkingStrategy] = useState<ChunkingStrategy>("recursive_character");

  // Estados de procesamiento (opciones avanzadas)
  const [maxFileSizeMb, setMaxFileSizeMb] = useState(100);
  const [timeoutPerFile, setTimeoutPerFile] = useState(300);
  
  // Estados de extensiones de archivo
  const defaultExtensions = ["pdf", "txt", "docx", "md", "csv", "xlsx", "png", "jpg", "jpeg"];
  const [selectedExtensions, setSelectedExtensions] = useState<string[]>(defaultExtensions);
  const [customExtension, setCustomExtension] = useState("");

  // Estados de secciones colapsables
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  // Estados locales removidos - ahora usamos solo notificaciones globales
  const [processingId, setProcessingId] = useState<string | null>(null);
  
  // Actualizar referencias cuando cambien los valores
  useEffect(() => {
    updateNotificationRef.current = updateNotification;
    addNotificationRef.current = addNotification;
    collectionNameRef.current = collectionName;
  }, [updateNotification, addNotification, collectionName]);

  // Ref para mantener el polling estable
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Obtener descripción de la estrategia
  const getStrategyDescription = (strategy: ChunkingStrategy): string => {
    const descriptions: Record<ChunkingStrategy, string> = {
      "recursive_character": "Divide documentos respetando estructura jerárquica",
      "fixed_size": "Divide documentos en chunks de tamaño fijo",
      "semantic": "Divide documentos según cambios de significado",
      "document_structure": "Divide según headers y estructura del documento",
      "linguistic_units": "Divide según unidades lingüísticas (oraciones, párrafos)"
    };
    return descriptions[strategy];
  };

  // Manejar selección/deselección de extensiones
  const toggleExtension = (ext: string) => {
    setSelectedExtensions(prev => 
      prev.includes(ext) 
        ? prev.filter(e => e !== ext)
        : [...prev, ext]
    );
  };

  // Agregar extensión personalizada
  const addCustomExtension = () => {
    const ext = customExtension.trim().toLowerCase().replace(/^\./, ''); // Remover punto inicial si existe
    if (ext && !selectedExtensions.includes(ext)) {
      setSelectedExtensions(prev => [...prev, ext]);
      setCustomExtension("");
    }
  };

  // Remover extensión personalizada
  const removeExtension = (ext: string) => {
    setSelectedExtensions(prev => prev.filter(e => e !== ext));
  };

  const validateConfig = (): string | null => {
    if (!/^[a-zA-Z0-9_-]+$/.test(collectionName)) return "collection_name solo puede contener letras, números, guiones y guiones bajos";
    if (!input || !/^https?:\/\//.test(input)) return "Debes ingresar una URL válida que empiece con http o https";
    
    // Validaciones de opciones avanzadas
    if (showAdvancedOptions) {
      if (selectedExtensions.length === 0) return "Debe seleccionar al menos una extensión de archivo";
      if (maxFileSizeMb < 1 || maxFileSizeMb > 1000) return "max_file_size_mb debe estar entre 1 y 1000";
      if (timeoutPerFile < 30 || timeoutPerFile > 3600) return "timeout_per_file_seconds debe estar entre 30 y 3600";
    }
    
    return null;
  };

  const handleSubmit = async () => {
    const configError = validateConfig();
    if (configError) {
      addNotification({
        type: 'error',
        title: 'Error de Validación',
        message: configError,
        autoClose: false
      });
      return;
    }

    // Construir el body según la nueva estructura del API
    const body: any = {
      source_url: input,
      collection_name: collectionName,
      chunking_strategy: chunkingStrategy,
    };

    // Agregar opciones avanzadas solo si están activadas
    if (showAdvancedOptions) {
      body.processing_options = {
        file_extensions: selectedExtensions,
        max_file_size_mb: maxFileSizeMb,
        timeout_per_file_seconds: timeoutPerFile,
      };
    }

    try {
      const res = await fetch(`${baseUrl}/api/v1/documents/load-from-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || "Error al procesar");
      }

      const notificationId = addNotification({
        type: 'processing',
        title: 'Procesamiento Iniciado',
        message: `Cargando documentos desde URL: ${input}`,
        processingId: data.processing_id,
        autoClose: false
      });

      setProcessingId(data.processing_id);
      localStorage.setItem(`processing_id_${data.processing_id}`, data.processing_id);
      localStorage.setItem(`notification_id_${data.processing_id}`, notificationId);
      setInput("");
    } catch (err: any) {
      addNotification({
        type: 'error',
        title: 'Error al Iniciar Procesamiento',
        message: err.message,
        autoClose: false
      });
    }
  };

  // Polling para consultar estado del procesamiento
  useEffect(() => {
    // Limpiar polling anterior si existe
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    
    if (!processingId) {
      return;
    }
    
    const executePolling = async () => {
      try {
        const res = await fetch(`${baseUrl}/api/v1/documents/load-from-url/${processingId}`);
        const data = await res.json();
        const notificationId = localStorage.getItem(`notification_id_${processingId}`);
        
        if (data.success === false) {
          if (notificationId) {
            updateNotificationRef.current(notificationId, {
              type: 'error',
              title: 'Error en Procesamiento',
              message: data.error || data.message || 'Error desconocido en el procesamiento',
              autoClose: false
            });
          }
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          setProcessingId(null);
          return true;
          
        } else if (data.success === true) {
          if (notificationId) {
            updateNotificationRef.current(notificationId, {
              type: 'success',
              title: 'Procesamiento Completado',
              message: `Documentos cargados exitosamente en la colección "${collectionNameRef.current}"`,
              autoClose: true,
              duration: 10000
            });
          }
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          setProcessingId(null);
          return true;
          
        } else {
          return false;
        }
      } catch (err: any) {
        addNotificationRef.current({
          type: 'warning',
          title: 'Error de Red',
          message: `No se pudo verificar el estado del procesamiento: ${err.message}`,
          processingId: processingId,
          autoClose: false
        });
        return false;
      }
    };

    executePolling().then((shouldStop) => {
      if (shouldStop) {
        return;
      }
      
      pollingIntervalRef.current = setInterval(executePolling, 5000);
    });
    
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [processingId]);

  return (
    <div className="mx-auto w-full max-w-3xl rounded-lg border bg-white p-4 shadow-md space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-center">Configurar carga de documentos</h2>
        <p className="text-xs text-gray-600 text-center mt-1">Las notificaciones de progreso aparecerán en el panel de notificaciones</p>
      </div>

      {/* SECCIÓN 1: Configuración de Documentos */}
      <div className="border rounded-lg p-3 bg-gray-50">
        <h3 className="text-sm font-semibold mb-2 text-gray-800">Configuración de Documentos</h3>
        
        <label className="block text-xs font-medium mb-2">
          URL del documento
          <input
            type="url"
            placeholder="https://..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="mt-1 w-full rounded border px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500"
          />
        </label>

        <label className="block text-xs font-medium">
          Nombre colección
          <input
            value={collectionName}
            onChange={(e) => setCollectionName(e.target.value)}
            className="mt-1 w-full rounded border px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500"
          />
        </label>
      </div>

      {/* SECCIÓN 2: Estrategia de Chunking */}
      <div className="border rounded-lg p-3 bg-gray-50">
        <h3 className="text-sm font-semibold mb-2 text-gray-800">Estrategia de Chunking</h3>
        
        <label className="block text-xs font-medium">
          Estrategia
          <select
            value={chunkingStrategy}
            onChange={(e) => setChunkingStrategy(e.target.value as ChunkingStrategy)}
            className="mt-1 w-full rounded border px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500"
          >
            <option value="recursive_character">Recursive Character</option>
            <option value="fixed_size">Fixed Size</option>
            <option value="semantic">Semantic</option>
            <option value="document_structure">Document Structure</option>
            <option value="linguistic_units">Linguistic Units</option>
          </select>
          <p className="text-xs text-gray-600 mt-0.5 italic">{getStrategyDescription(chunkingStrategy)}</p>
        </label>
      </div>

      {/* SECCIÓN 3: Opciones Avanzadas (Colapsable) */}
      <div className="border rounded-lg p-3 bg-gray-50">
        <button
          onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
          className="w-full flex items-center justify-between text-sm font-semibold text-gray-800"
        >
          <span>Opciones Avanzadas</span>
          <span className="text-blue-600">{showAdvancedOptions ? "▼" : "▶"}</span>
        </button>
        
        {showAdvancedOptions && (
          <div className="mt-3 space-y-3">
            {/* Opciones de Procesamiento */}
            <div className="border-t pt-2">
              <h4 className="text-xs font-semibold text-gray-700 mb-2">Procesamiento de Archivos</h4>
              
              {/* Extensiones de archivo */}
              <div className="mb-3">
                <label className="text-xs font-medium block mb-2">Extensiones permitidas</label>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {defaultExtensions.map(ext => (
                    <label key={ext} className="flex items-center space-x-1 text-xs">
                      <input
                        type="checkbox"
                        checked={selectedExtensions.includes(ext)}
                        onChange={() => toggleExtension(ext)}
                        className="rounded text-blue-600 focus:ring-2 focus:ring-blue-500"
                      />
                      <span>.{ext}</span>
                    </label>
                  ))}
                </div>
                
                {/* Extensiones personalizadas agregadas */}
                {selectedExtensions.filter(ext => !defaultExtensions.includes(ext)).length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1">
                    {selectedExtensions
                      .filter(ext => !defaultExtensions.includes(ext))
                      .map(ext => (
                        <span 
                          key={ext}
                          className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded"
                        >
                          .{ext}
                          <button
                            type="button"
                            onClick={() => removeExtension(ext)}
                            className="text-blue-600 hover:text-blue-800 font-bold"
                          >
                            ×
                          </button>
                        </span>
                      ))
                    }
                  </div>
                )}
                
                {/* Agregar extensión personalizada */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customExtension}
                    onChange={(e) => setCustomExtension(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomExtension())}
                    placeholder="Ej: pptx, html"
                    className="flex-1 rounded border px-2 py-1 text-xs focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={addCustomExtension}
                    className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                  >
                    + Agregar
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-medium">
                  Max file size (MB)
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={maxFileSizeMb}
                    onChange={(e) => setMaxFileSizeMb(Number(e.target.value))}
                    className="mt-1 w-full rounded border px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500"
                  />
                </label>
                <label className="text-xs font-medium">
                  Timeout por archivo (s)
                  <input
                    type="number"
                    min={30}
                    max={3600}
                    value={timeoutPerFile}
                    onChange={(e) => setTimeoutPerFile(Number(e.target.value))}
                    className="mt-1 w-full rounded border px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500"
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Botón de envío */}
      <button
        onClick={handleSubmit}
        className="w-full rounded px-4 py-2 text-white font-medium hover:bg-blue-700 transition-colors text-sm"
        style={{
          backgroundColor: '#2baae2'
        }}
        onMouseEnter={(e) => {
          const target = e.target as HTMLButtonElement;
          target.style.backgroundColor = '#1e90c7';
        }}
        onMouseLeave={(e) => {
          const target = e.target as HTMLButtonElement;
          target.style.backgroundColor = '#2baae2';
        }}
      >
        Cargar Documentos
      </button>
    </div>
  );
}

// Tipos
export type URLUploaderProps = {
  baseUrl?: string;
};
