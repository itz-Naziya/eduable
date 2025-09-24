import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Pause, Square, Settings, Volume2, SkipForward, SkipBack, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';

const NotebookSummary = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // State for document and summary
  const [notebook, setNotebook] = useState(null);
  const [summary, setSummary] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Reading state
  const [isReading, setIsReading] = useState(false);
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(0);
  const [sentences, setSentences] = useState([]);
  const [readingSpeed, setReadingSpeed] = useState(1.0); // Speech rate (0.1 to 10)

  // Dyslexia settings
  const [settings, setSettings] = useState({
    font: 'OpenDyslexic',
    fontSize: 18,
    lineHeight: 1.8,
    letterSpacing: 0.12,
    wordSpacing: 0.3,
    overlay: { color: '#F5F5DC', opacity: 0.3 },
    showOnlyCurrentSentence: true,
    highlightCurrentWord: true
  });

  // Refs
  const speechRef = useRef(null);
  const timeoutRef = useRef(null);

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      // Stop reading and clear timeouts when component unmounts
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
      }
    };
  }, []);

  // Load notebook and generate summary
  useEffect(() => {
    const loadNotebookAndSummary = async () => {
      try {
        setIsLoading(true);

        // Get notebook details
        const notebookResponse = await api.get(`/notebooks/${id}`);
        setNotebook(notebookResponse.data);

        // Generate summary
        const summaryResponse = await api.post(`/notebooks/${id}/summarize`);
        setSummary(summaryResponse.data.summary);

      } catch (err) {
        console.error('Error loading notebook summary:', err);
        setError('Failed to load notebook summary');
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      loadNotebookAndSummary();
    }
  }, [id]);

  // Function to normalize text (remove markdown, clean up formatting)
  const normalizeText = (text: string): string => {
    return text
      // Remove headers
      .replace(/^#{1,6}\s+/gm, '')
      // Remove bold/italic
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      // Remove strikethrough
      .replace(/~~([^~]+)~~/g, '$1')
      // Remove inline code
      .replace(/`([^`]+)`/g, '$1')
      // Remove code blocks
      .replace(/```[\s\S]*?```/g, '')
      // Remove links but keep text
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      // Remove images
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '')
      // Remove blockquotes
      .replace(/^>\s+/gm, '')
      // Remove list markers
      .replace(/^[\s]*[-*+]\s+/gm, '')
      .replace(/^[\s]*\d+\.\s+/gm, '')
      // Clean up extra whitespace and line breaks
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  // Initialize sentences on summary change
  useEffect(() => {
    if (!summary) return;

    const cleanedSummary = normalizeText(summary);
    const sentenceArray = cleanedSummary
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0)
      .map(sentence => ({
        text: sentence,
        words: sentence.split(' ').filter(w => w.length > 0)
      }));
    setSentences(sentenceArray);
    setCurrentSentenceIndex(0);
  }, [summary]);

  // Text-to-Speech sentence by sentence
  const startReading = useCallback(() => {
    if (sentences.length === 0) return;

    setIsReading(true);

    const readNextSentence = (sentenceIdx = currentSentenceIndex) => {
      if (sentenceIdx >= sentences.length) {
        stopReading();
        return;
      }

      const currentSentence = sentences[sentenceIdx];
      if (!currentSentence || !currentSentence.text) {
        // Move to next sentence if current one is invalid
        const nextIdx = sentenceIdx + 1;
        setCurrentSentenceIndex(nextIdx);
        timeoutRef.current = setTimeout(() => readNextSentence(nextIdx), 100);
        return;
      }

      // Update current sentence
      setCurrentSentenceIndex(sentenceIdx);

      // Speak the entire sentence
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(currentSentence.text + '.');
        utterance.rate = readingSpeed;
        utterance.volume = 0.9;
        utterance.pitch = 1.0;

        // Move to next sentence when this one finishes
        utterance.onend = () => {
          const nextIdx = sentenceIdx + 1;
          if (nextIdx < sentences.length) {
            setCurrentSentenceIndex(nextIdx);
            // Small pause between sentences
            timeoutRef.current = setTimeout(() => readNextSentence(nextIdx), 800);
          } else {
            stopReading();
          }
        };

        // Fallback in case onend doesn't fire
        const estimatedDuration = (currentSentence.text.length * 80) + 1000; // ~80ms per character + 1s buffer
        const fallbackTimeout = setTimeout(() => {
          const nextIdx = sentenceIdx + 1;
          if (nextIdx < sentences.length) {
            setCurrentSentenceIndex(nextIdx);
            readNextSentence(nextIdx);
          } else {
            stopReading();
          }
        }, estimatedDuration);

        utterance.onend = () => {
          clearTimeout(fallbackTimeout);
          const nextIdx = sentenceIdx + 1;
          if (nextIdx < sentences.length) {
            setCurrentSentenceIndex(nextIdx);
            timeoutRef.current = setTimeout(() => readNextSentence(nextIdx), 800);
          } else {
            stopReading();
          }
        };

        speechSynthesis.speak(utterance);
      } else {
        // Fallback without TTS
        const nextIdx = sentenceIdx + 1;
        if (nextIdx < sentences.length) {
          setCurrentSentenceIndex(nextIdx);
          timeoutRef.current = setTimeout(() => readNextSentence(nextIdx), 3000);
        } else {
          stopReading();
        }
      }
    };

    readNextSentence();
  }, [sentences, readingSpeed, currentSentenceIndex]);

  const stopReading = useCallback(() => {
    setIsReading(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
    }
  }, []);

  const pauseReading = useCallback(() => {
    if (isReading) {
      stopReading();
    } else {
      startReading();
    }
  }, [isReading, startReading, stopReading]);

  const resetReading = () => {
    stopReading();
    setCurrentSentenceIndex(0);
  };

  const nextSentence = () => {
    if (currentSentenceIndex < sentences.length - 1) {
      stopReading();
      setCurrentSentenceIndex(prev => prev + 1);
    }
  };

  const previousSentence = () => {
    if (currentSentenceIndex > 0) {
      stopReading();
      setCurrentSentenceIndex(prev => prev - 1);
    }
  };

  // Generate CSS variables for dyslexia settings
  const dyslexiaStyles = {
    '--font-family': settings.font === 'OpenDyslexic' ? '"OpenDyslexic", Arial, sans-serif' :
                     settings.font === 'Lexend' ? '"Lexend", Georgia, serif' :
                     settings.font === 'ComicSans' ? '"Comic Sans MS", cursive' : 'Arial, sans-serif',
    '--font-size': `${settings.fontSize}px`,
    '--line-height': settings.lineHeight,
    '--letter-spacing': `${settings.letterSpacing}em`,
    '--word-spacing': `${settings.wordSpacing}em`,
    '--overlay-color': settings.overlay.color,
    '--overlay-opacity': settings.overlay.opacity,
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-eduable-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Generating summary...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => navigate(`/notebook/${id}`)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Notebook
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="dyslexia-reading-system" style={dyslexiaStyles}>
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 bg-white shadow-sm z-50 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => navigate(`/notebook/${id}`)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Notebook
          </Button>
          <h1 className="text-lg font-semibold">Summary</h1>
          <div className="w-24" /> {/* Spacer */}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="main-content">
        <div className="content-header">
          <h1 className="content-title">{notebook?.title || 'Document Summary'}</h1>
          <p className="content-subtitle">Interactive Reading Mode</p>
        </div>

        {/* Full Content Display (dimmed when reading) */}
        <div className={`full-content ${isReading ? 'dimmed' : ''}`}>
          {sentences.map((sentence, sentenceIdx) => (
            <span
              key={sentenceIdx}
              className={`sentence ${sentenceIdx === currentSentenceIndex && isReading ? 'current-sentence-reading' : sentenceIdx === currentSentenceIndex ? 'current-sentence' : ''}`}
            >
              {sentence.text}.{sentenceIdx < sentences.length - 1 ? ' ' : ''}
            </span>
          ))}
        </div>
      </div>

      {/* Footer Reading Display */}
      <div className="footer-reading-display">
        {sentences[currentSentenceIndex] && (
          <div className="current-sentence-display">
            <div className="sentence-progress">
              Sentence {currentSentenceIndex + 1} of {sentences.length}
            </div>
            <div className="current-sentence-text">
              <span className={isReading ? 'footer-reading' : 'footer-current'}>
                {sentences[currentSentenceIndex].text}.
              </span>
            </div>
          </div>
        )}

        {/* Reading Controls */}
        <div className="reading-controls">
          <button onClick={previousSentence} disabled={currentSentenceIndex === 0} className="control-btn">
            <SkipBack size={20} />
          </button>
          <button onClick={pauseReading} className="control-btn primary">
            {isReading ? <Pause size={24} /> : <Play size={24} />}
          </button>
          <button onClick={nextSentence} disabled={currentSentenceIndex >= sentences.length - 1} className="control-btn">
            <SkipForward size={20} />
          </button>
          <button onClick={resetReading} className="control-btn">
            <Square size={20} />
          </button>

          <div className="speed-control">
            <Volume2 size={16} />
            <span className="speed-label">{readingSpeed}x</span>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={readingSpeed}
              onChange={(e) => setReadingSpeed(parseFloat(e.target.value))}
              className="speed-slider"
            />
          </div>
        </div>
      </div>

      {/* Dyslexia Settings Panel */}
      <DyslexiaSettings settings={settings} onSettingsChange={setSettings} />

      <style jsx>{`
        .dyslexia-reading-system {
          min-height: 100vh;
          background: linear-gradient(var(--overlay-color)${Math.round(255 * (settings.overlay.opacity || 0.3)).toString(16).padStart(2, '0')}, var(--overlay-color)${Math.round(255 * (settings.overlay.opacity || 0.3)).toString(16).padStart(2, '0')}), #ffffff;
          font-family: var(--font-family);
          padding: 80px 20px 20px;
          padding-bottom: 140px; /* Reduced space for smaller footer */
        }

        .main-content {
          max-width: 800px;
          margin: 0 auto;
          padding: 40px 20px;
        }

        .content-header {
          text-align: center;
          margin-bottom: 40px;
        }

        .content-title {
          font-size: 2.5rem;
          font-weight: 700;
          color: #1F2937;
          margin-bottom: 8px;
          font-family: var(--font-family);
        }

        .content-subtitle {
          font-size: 1.2rem;
          color: #6B7280;
          font-weight: 500;
        }

        .full-content {
          font-size: var(--font-size);
          line-height: var(--line-height);
          letter-spacing: var(--letter-spacing);
          word-spacing: var(--word-spacing);
          color: #1F2937;
          background: #FFFFFF;
          padding: 30px;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          transition: opacity 0.3s ease;
        }

        .full-content.dimmed {
          opacity: 0.3;
        }

        .sentence {
          display: inline;
        }

        .sentence.current-sentence {
          background-color: rgba(79, 70, 229, 0.1);
          padding: 2px 4px;
          border-radius: 4px;
        }

        .sentence.current-sentence-reading {
          background-color: #FEF3C7;
          color: #92400E;
          padding: 2px 4px;
          border-radius: 4px;
          font-weight: 600;
          border: 2px solid #F59E0B;
          animation: pulse 1.5s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        .footer-reading-display {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          width: 100%;
          background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
          color: white;
          padding: 12px;
          box-shadow: 0 -4px 20px rgba(0,0,0,0.15);
          z-index: 1050;
          transform: translateZ(0);
        }

        .current-sentence-display {
          margin-bottom: 12px;
        }

        .sentence-progress {
          font-size: 0.8rem;
          opacity: 0.8;
          margin-bottom: 6px;
          text-align: center;
        }

        .current-sentence-text {
          font-size: 1.1rem;
          line-height: 1.4;
          text-align: center;
          font-family: var(--font-family);
          min-height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
        }

        .footer-current {
          display: inline-block;
          padding: 4px 8px;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.1);
        }

        .footer-reading {
          display: inline-block;
          padding: 4px 8px;
          border-radius: 6px;
          background: #FEF3C7 !important;
          color: #92400E !important;
          font-weight: 700;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
          animation: footerPulse 1.5s ease-in-out infinite;
        }

        @keyframes footerPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.02); }
        }

        .reading-controls {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .control-btn {
          background: rgba(255, 255, 255, 0.2);
          border: 2px solid rgba(255, 255, 255, 0.3);
          color: white;
          padding: 8px;
          border-radius: 50%;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 40px;
          min-height: 40px;
        }

        .control-btn:hover:not(:disabled) {
          background: rgba(255, 255, 255, 0.3);
          transform: translateY(-1px);
        }

        .control-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .control-btn.primary {
          background: #F59E0B;
          border-color: #F59E0B;
          min-width: 44px;
          min-height: 44px;
        }

        .control-btn.primary:hover {
          background: #D97706;
          border-color: #D97706;
        }

        .speed-control {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(255, 255, 255, 0.1);
          padding: 8px 16px;
          border-radius: 24px;
          margin-left: 16px;
        }

        .speed-label {
          font-size: 0.9rem;
          font-weight: 600;
          min-width: 60px;
        }

        .speed-slider {
          width: 80px;
          height: 4px;
          background: rgba(255, 255, 255, 0.3);
          border-radius: 2px;
          outline: none;
          -webkit-appearance: none;
        }

        .speed-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          background: white;
          border-radius: 50%;
          cursor: pointer;
        }

        @media (max-width: 768px) {
          .dyslexia-reading-system {
            padding: 80px 10px 120px 10px;
          }

          .main-content {
            padding: 20px 10px;
          }

          .content-title {
            font-size: 2rem;
          }

          .current-sentence-text {
            font-size: 1rem;
            min-height: 35px;
          }

          .reading-controls {
            gap: 6px;
          }

          .control-btn {
            min-width: 36px;
            min-height: 36px;
            padding: 6px;
          }

          .control-btn.primary {
            min-width: 40px;
            min-height: 40px;
          }

          .speed-control {
            margin-left: 0;
            margin-top: 6px;
            padding: 6px 12px;
          }

          .footer-reading-display {
            padding: 8px;
          }
        }
      `}</style>
    </div>
  );
};

const DyslexiaSettings = ({ settings, onSettingsChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const updateSetting = (key, value) => {
    onSettingsChange(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const updateOverlaySetting = (key, value) => {
    onSettingsChange(prev => ({
      ...prev,
      overlay: {
        ...prev.overlay,
        [key]: value
      }
    }));
  };

  const overlayOptions = [
    { name: 'None', color: '#FFFFFF', opacity: 0 },
    { name: 'Cream', color: '#F5F5DC', opacity: 0.3 },
    { name: 'Blue', color: '#E6F3FF', opacity: 0.4 },
    { name: 'Yellow', color: '#FFFACD', opacity: 0.3 },
    { name: 'Pink', color: '#FFE4E6', opacity: 0.3 },
    { name: 'Green', color: '#F0FFF0', opacity: 0.3 }
  ];

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="settings-toggle"
        aria-label="Open dyslexia settings"
      >
        <Settings size={24} />
      </button>

      {isOpen && (
        <div className="settings-panel">
          <div className="settings-header">
            <h3>Dyslexia-Friendly Settings</h3>
            <button onClick={() => setIsOpen(false)} className="close-btn">×</button>
          </div>

          <div className="settings-content">
            <div className="setting-group">
              <label className="setting-label">Font Type</label>
              <select
                value={settings.font}
                onChange={(e) => updateSetting('font', e.target.value)}
                className="setting-select"
              >
                <option value="OpenDyslexic">OpenDyslexic</option>
                <option value="Lexend">Lexend</option>
                <option value="ComicSans">Comic Sans</option>
                <option value="Arial">Arial</option>
              </select>
            </div>

            <div className="setting-group">
              <label className="setting-label">Font Size: {settings.fontSize}px</label>
              <input
                type="range"
                min="14"
                max="28"
                value={settings.fontSize}
                onChange={(e) => updateSetting('fontSize', parseInt(e.target.value))}
                className="setting-slider"
              />
            </div>

            <div className="setting-group">
              <label className="setting-label">Line Height: {settings.lineHeight}</label>
              <input
                type="range"
                min="1.2"
                max="2.5"
                step="0.1"
                value={settings.lineHeight}
                onChange={(e) => updateSetting('lineHeight', parseFloat(e.target.value))}
                className="setting-slider"
              />
            </div>

            <div className="setting-group">
              <label className="setting-label">Letter Spacing: {settings.letterSpacing}em</label>
              <input
                type="range"
                min="0"
                max="0.3"
                step="0.05"
                value={settings.letterSpacing}
                onChange={(e) => updateSetting('letterSpacing', parseFloat(e.target.value))}
                className="setting-slider"
              />
            </div>

            <div className="setting-group">
              <label className="setting-label">Background Overlay</label>
              <div className="overlay-options">
                {overlayOptions.map((option) => (
                  <button
                    key={option.name}
                    onClick={() => {
                      updateOverlaySetting('color', option.color);
                      updateOverlaySetting('opacity', option.opacity);
                    }}
                    className={`overlay-option ${
                      settings.overlay.color === option.color ? 'active' : ''
                    }`}
                    style={{ backgroundColor: option.color }}
                  >
                    {option.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <style jsx>{`
            .settings-toggle {
              position: fixed;
              top: 80px;
              right: 20px;
              background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
              color: white;
              border: none;
              padding: 12px;
              border-radius: 50%;
              cursor: pointer;
              box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
              z-index: 1001;
              transition: all 0.2s ease;
            }

            .settings-toggle:hover {
              transform: translateY(-2px);
              box-shadow: 0 6px 16px rgba(79, 70, 229, 0.4);
            }

            .settings-panel {
              position: fixed;
              top: 0;
              right: 0;
              width: 350px;
              height: 100vh;
              background: white;
              box-shadow: -4px 0 20px rgba(0,0,0,0.15);
              z-index: 1002;
              overflow-y: auto;
            }

            .settings-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 20px;
              border-bottom: 1px solid #E5E7EB;
              background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
              color: white;
            }

            .settings-header h3 {
              margin: 0;
              font-size: 1.2rem;
              font-weight: 600;
            }

            .close-btn {
              background: none;
              border: none;
              color: white;
              font-size: 1.5rem;
              cursor: pointer;
              padding: 4px 8px;
              border-radius: 4px;
            }

            .close-btn:hover {
              background: rgba(255, 255, 255, 0.2);
            }

            .settings-content {
              padding: 20px;
            }

            .setting-group {
              margin-bottom: 24px;
            }

            .setting-label {
              display: block;
              font-weight: 600;
              color: #374151;
              margin-bottom: 8px;
              font-size: 0.95rem;
            }

            .setting-select {
              width: 100%;
              padding: 10px 12px;
              border: 2px solid #E5E7EB;
              border-radius: 8px;
              font-size: 1rem;
              background: white;
              cursor: pointer;
            }

            .setting-select:focus {
              outline: none;
              border-color: #4F46E5;
              box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
            }

            .setting-slider {
              width: 100%;
              height: 6px;
              background: #E5E7EB;
              border-radius: 3px;
              outline: none;
              -webkit-appearance: none;
            }

            .setting-slider::-webkit-slider-thumb {
              -webkit-appearance: none;
              appearance: none;
              width: 20px;
              height: 20px;
              background: #4F46E5;
              border-radius: 50%;
              cursor: pointer;
            }

            .overlay-options {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 8px;
            }

            .overlay-option {
              padding: 12px 8px;
              border: 2px solid #E5E7EB;
              border-radius: 8px;
              cursor: pointer;
              font-size: 0.9rem;
              font-weight: 500;
              transition: all 0.2s ease;
            }

            .overlay-option:hover {
              border-color: #4F46E5;
            }

            .overlay-option.active {
              border-color: #4F46E5;
              box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
            }

            @media (max-width: 768px) {
              .settings-panel {
                width: 100vw;
              }

              .settings-toggle {
                top: 70px;
                right: 10px;
              }
            }
          `}</style>
        </div>
      )}
    </>
  );
};

export default NotebookSummary;