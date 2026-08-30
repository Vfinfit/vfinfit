import React, { useState, useEffect } from 'react';

export default function StaggeredMenu({
  position = 'right',
  items = [],
  socialItems = [],
  displaySocials = true,
  displayItemNumbering = true,
  menuButtonColor = '#fff',
  openMenuButtonColor = '#fff',
  changeMenuColorOnOpen = true,
  colors = ['#B497CF', '#5227FF'],
  logoUrl = '',
  accentColor = '#ff6b6b',
  onMenuOpen,
  onMenuClose,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next && onMenuOpen) onMenuOpen();
    if (!next && onMenuClose) onMenuClose();
  };

  // Lock body scroll
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const btnColor = isOpen && changeMenuColorOnOpen ? openMenuButtonColor : menuButtonColor;
  const bgGradient = `linear-gradient(135deg, ${colors[0]}, ${colors[1] || colors[0]})`;

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={toggleMenu}
        className="fixed z-[60] flex flex-col items-center justify-center w-12 h-12 gap-1.5 rounded-xl bg-transparent cursor-pointer transition-all duration-300 hover:scale-110"
        style={{
          [position === 'right' ? 'right' : 'left']: '1.5rem',
          top: '1.5rem',
        }}
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
      >
        <span
          className="block w-7 h-[2px] rounded-full transition-all duration-300 origin-center"
          style={{
            backgroundColor: btnColor,
            transform: isOpen ? 'rotate(45deg) translateY(5px)' : 'none',
          }}
        />
        <span
          className="block w-7 h-[2px] rounded-full transition-all duration-300"
          style={{
            backgroundColor: btnColor,
            opacity: isOpen ? 0 : 1,
            transform: isOpen ? 'translateX(10px)' : 'none',
          }}
        />
        <span
          className="block w-7 h-[2px] rounded-full transition-all duration-300 origin-center"
          style={{
            backgroundColor: btnColor,
            transform: isOpen ? 'rotate(-45deg) translateY(-5px)' : 'none',
          }}
        />
      </button>

      {/* Full-screen overlay */}
      <div
        className={`fixed inset-0 z-50 flex flex-col items-center justify-center transition-all duration-500 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{ background: bgGradient }}
      >
        {/* Logo */}
        {logoUrl && (
          <div className={`absolute top-8 ${position === 'right' ? 'left-8' : 'right-8'} transition-all duration-500 delay-200 ${isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}>
            <img src={logoUrl} alt="Logo" className="h-8 w-auto" />
          </div>
        )}

        {/* Nav Items */}
        <nav className="flex flex-col items-center gap-3 md:gap-5">
          {items.map((item, index) => (
            <button
              key={index}
              onClick={(e) => {
                e.preventDefault();
                setIsOpen(false);
                if (item.onClick) item.onClick();
              }}
              aria-label={item.ariaLabel || item.label}
              className="group flex items-center gap-4 transition-all bg-transparent border-0 text-left cursor-pointer"
              style={{
                opacity: isOpen ? 1 : 0,
                transform: isOpen ? 'translateY(0)' : 'translateY(30px)',
                transitionDelay: `${index * 80 + 150}ms`,
                transitionDuration: '600ms',
                transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {displayItemNumbering && (
                <span className="text-white/30 text-xs font-mono w-6 text-right">
                  {String(index + 1).padStart(2, '0')}
                </span>
              )}
              <span className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-white hover:text-white/80 transition-colors cursor-pointer tracking-tight">
                {item.label}
              </span>
            </button>
          ))}
        </nav>

        {/* Social Items */}
        {displaySocials && socialItems.length > 0 && (
          <div
            className="absolute bottom-10 flex items-center gap-6 transition-all"
            style={{
              opacity: isOpen ? 1 : 0,
              transform: isOpen ? 'translateY(0)' : 'translateY(20px)',
              transitionDelay: `${items.length * 80 + 300}ms`,
              transitionDuration: '500ms',
            }}
          >
            {socialItems.map((social, index) => (
              <a
                key={index}
                href={social.link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/60 hover:text-white text-sm font-medium transition-colors tracking-wider uppercase"
                style={{ letterSpacing: '0.15em' }}
              >
                {social.label}
              </a>
            ))}
          </div>
        )}

        {/* Accent decoration */}
        <div
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ backgroundColor: accentColor }}
        />
      </div>
    </>
  );
}
