/**
 * @fileoverview Header Component
 * 
 * Cabecera principal de la aplicación con navegación entre pestañas.
 * Incluye el título de la aplicación, botones de navegación y el centro de notificaciones.
 * Utiliza animaciones de Framer Motion para transiciones suaves.
 * 
 * @author Universidad de los Andes
 * @version 1.0.0
 */

import { motion } from 'framer-motion';
import { useRef, useEffect, useState } from 'react';
import NotificationCenter from './NotificationCenter';

type HeaderProps = {
  tab: 'chat' | 'uploader';
  setTab: (tab: 'chat' | 'uploader') => void;
};

/**
 * Cabecera de la aplicación
 * 
 * Funcionalidades principales:
 * - Navegación entre pestañas (Chat y Cargar Documentos)
 * - Título dinámico de la aplicación
 * - Centro de notificaciones integrado
 * - Diseño responsivo y fijo en la parte superior
 * - Animaciones de entrada y transiciones suaves
 * - Estilo consistente con la identidad visual del proyecto
 * 
 * @param tab - Pestaña actualmente activa
 * @param setTab - Función para cambiar la pestaña activa
 * @returns JSX.Element
 */
const Header = ({ tab, setTab }: HeaderProps) => {
  const chatRef = useRef<HTMLButtonElement>(null);
  const uploaderRef = useRef<HTMLButtonElement>(null);
  const [sliderStyle, setSliderStyle] = useState({ width: 0, x: 0 });

  useEffect(() => {
    const updateSlider = () => {
      if (tab === 'chat' && chatRef.current) {
        setSliderStyle({
          width: chatRef.current.offsetWidth,
          x: 0,
        });
      } else if (tab === 'uploader' && uploaderRef.current && chatRef.current) {
        setSliderStyle({
          width: uploaderRef.current.offsetWidth,
          x: chatRef.current.offsetWidth + 4, // +4 for gap
        });
      }
    };

    updateSlider();
    window.addEventListener('resize', updateSlider);
    return () => window.removeEventListener('resize', updateSlider);
  }, [tab]);

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        backgroundColor: '#2baae2',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
      }}
    >
      <div className="container-custom">
        <div className="flex items-center justify-between h-20 lg:h-24">
          {/* Logo Izquierdo */}
          <div className="flex items-center gap-4">
            <img 
              src="/assets/MisoLogo.png" 
              alt="MISO Logo" 
              className="h-12 md:h-14 lg:h-16 object-contain"
            />

            {/* Slider de tabs */}
            <nav className="relative bg-white/20 backdrop-blur-sm rounded-full p-1">
              <div className="relative flex gap-1">
                {/* Indicador animado de fondo */}
                <motion.div
                  className="absolute top-0 bottom-0 bg-white rounded-full"
                  initial={false}
                  animate={{
                    x: sliderStyle.x,
                    width: sliderStyle.width,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 300,
                    damping: 30,
                  }}
                  style={{
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
                  }}
                />
                
                {/* Botón Chat */}
                <button
                  ref={chatRef}
                  onClick={() => setTab('chat')}
                  className={`relative z-10 px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200 ${
                    tab === 'chat'
                      ? 'text-[#2baae2]'
                      : 'text-white hover:text-white/90'
                  }`}
                >
                  Chat
                </button>
                
                {/* Botón Cargar Documentos */}
                <button
                  ref={uploaderRef}
                  onClick={() => setTab('uploader')}
                  className={`relative z-10 px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200 whitespace-nowrap ${
                    tab === 'uploader'
                      ? 'text-[#2baae2]'
                      : 'text-white hover:text-white/90'
                  }`}
                >
                  Cargar
                </button>
              </div>
            </nav>
          </div>

          {/* Logo Derecho y Notificaciones */}
          <div className="flex items-center gap-4">
            <NotificationCenter />
            <img 
              src="/assets/UniandesDISCLogo.png" 
              alt="Universidad de los Andes Facultad Logo" 
              className="h-12 md:h-14 lg:h-16 object-contain"
            />
          </div>
        </div>
      </div>
    </motion.header>
  );
};

export default Header;
