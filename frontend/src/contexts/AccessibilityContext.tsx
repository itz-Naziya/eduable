import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface AccessibilitySettings {
  dyslexicMode: boolean;
  lineSpacing: number; // 1 to 3
  wordSpacing: number; // 1 to 3
  overlayColor: 'none' | 'blue' | 'yellow' | 'cream';
  highContrast: boolean;
}

interface AccessibilityContextType extends AccessibilitySettings {
  setDyslexicMode: (mode: boolean) => void;
  setLineSpacing: (spacing: number) => void;
  setWordSpacing: (spacing: number) => void;
  setOverlayColor: (color: 'none' | 'blue' | 'yellow' | 'cream') => void;
  setHighContrast: (mode: boolean) => void;
  resetSettings: () => void;
}

const defaultSettings: AccessibilitySettings = {
  dyslexicMode: false,
  lineSpacing: 1.5,
  wordSpacing: 1,
  overlayColor: 'none',
  highContrast: false,
};

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error("useAccessibility must be used within an AccessibilityProvider");
  }
  return context;
};

interface AccessibilityProviderProps {
  children: ReactNode;
}

export const AccessibilityProvider: React.FC<AccessibilityProviderProps> = ({ children }) => {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => {
    const saved = localStorage.getItem("accessibilitySettings");
    return saved ? JSON.parse(saved) : defaultSettings;
  });

  // Apply all accessibility settings
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    // Dyslexic font
    if (settings.dyslexicMode) {
      body.classList.add("dyslexic-font");
    } else {
      body.classList.remove("dyslexic-font");
    }

    // Line spacing - only apply when dyslexic mode is on
    if (settings.dyslexicMode) {
      root.style.setProperty('--line-spacing', settings.lineSpacing.toString());
      root.style.setProperty('--word-spacing', `${settings.wordSpacing}px`);
    } else {
      root.style.removeProperty('--line-spacing');
      root.style.removeProperty('--word-spacing');
    }

    // Overlay color - only apply when dyslexic mode is on
    body.classList.remove('overlay-blue', 'overlay-yellow', 'overlay-cream');
    if (settings.dyslexicMode && settings.overlayColor !== 'none') {
      body.classList.add(`overlay-${settings.overlayColor}`);
    }

    // High contrast - only apply when dyslexic mode is on
    body.classList.remove('high-contrast');
    if (settings.dyslexicMode && settings.highContrast) {
      body.classList.add('high-contrast');
    }

    // Save to localStorage
    localStorage.setItem("accessibilitySettings", JSON.stringify(settings));
  }, [settings]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only work when dyslexic mode is enabled
      if (!settings.dyslexicMode) return;

      // Alt+R = Read Aloud
      if (e.altKey && e.key === 'r') {
        e.preventDefault();
        const selection = window.getSelection()?.toString();
        const textToRead = selection || document.querySelector('[aria-current="true"]')?.textContent || '';
        if (textToRead && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(textToRead);
          window.speechSynthesis.speak(utterance);
        }
      }

      // Alt+N = New Note (trigger event)
      if (e.altKey && e.key === 'n') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('newNote'));
      }

      // Alt+H = Toggle High Contrast
      if (e.altKey && e.key === 'h') {
        e.preventDefault();
        setSettings(prev => ({ ...prev, highContrast: !prev.highContrast }));
      }

      // Alt+O = Cycle Overlay Colors
      if (e.altKey && e.key === 'o') {
        e.preventDefault();
        const colors: Array<'none' | 'blue' | 'yellow' | 'cream'> = ['none', 'blue', 'yellow', 'cream'];
        const currentIndex = colors.indexOf(settings.overlayColor);
        const nextIndex = (currentIndex + 1) % colors.length;
        setSettings(prev => ({ ...prev, overlayColor: colors[nextIndex] }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings.dyslexicMode, settings.overlayColor]);

  const setDyslexicMode = (mode: boolean) => {
    setSettings(prev => ({ ...prev, dyslexicMode: mode }));
  };

  const setLineSpacing = (spacing: number) => {
    setSettings(prev => ({ ...prev, lineSpacing: spacing }));
  };

  const setWordSpacing = (spacing: number) => {
    setSettings(prev => ({ ...prev, wordSpacing: spacing }));
  };

  const setOverlayColor = (color: 'none' | 'blue' | 'yellow' | 'cream') => {
    setSettings(prev => ({ ...prev, overlayColor: color }));
  };

  const setHighContrast = (mode: boolean) => {
    setSettings(prev => ({ ...prev, highContrast: mode }));
  };

  const resetSettings = () => {
    setSettings(defaultSettings);
  };

  return (
    <AccessibilityContext.Provider
      value={{
        ...settings,
        setDyslexicMode,
        setLineSpacing,
        setWordSpacing,
        setOverlayColor,
        setHighContrast,
        resetSettings
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};