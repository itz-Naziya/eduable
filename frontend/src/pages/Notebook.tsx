import React, { useState, useEffect, useRef } from "react";
import SideNavbar from "@/components/SideNavbar";
import { Button } from "@/components/ui/button";
import { useAccessibility } from "@/contexts/AccessibilityContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Info, Eye, Type, Palette, Volume2, X, Upload, FileText, File, ChevronRight, Send, Mic, MicOff, Download, Settings2, ChevronLeft, Settings, Sun, Moon, FileImage, FileTextIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Document, Page, pdfjs } from 'react-pdf';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface SourceDocument {
  id: string;
  name: string;
  type: 'pdf' | 'ppt' | 'doc' | 'txt';
  content?: string;
  file?: File;
  url?: string;
}

const Notebook = () => {
  const [documents, setDocuments] = useState<SourceDocument[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [speechDrawerOpen, setSpeechDrawerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"pdf" | "text">("pdf");
  const [pdfText, setPdfText] = useState<string>("");
  const documentViewerRef = useRef<HTMLDivElement>(null);

  // Speech settings
  const [outputMode, setOutputMode] = useState("text");
  const [voiceType, setVoiceType] = useState("female");
  const [speechSpeed, setSpeechSpeed] = useState([1]);
  const [language, setLanguage] = useState("en");

  const {
    dyslexicMode,
    setDyslexicMode,
    lineSpacing,
    setLineSpacing,
    wordSpacing,
    setWordSpacing,
    overlayColor,
    setOverlayColor,
    highContrast,
    setHighContrast,
  } = useAccessibility();

  const { theme, toggleTheme } = useTheme();

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach(file => {
        const fileType = file.name.split('.').pop()?.toLowerCase();
        let docType: 'pdf' | 'ppt' | 'doc' | 'txt' = 'txt';

        if (fileType === 'pdf') docType = 'pdf';
        else if (fileType === 'pptx' || fileType === 'ppt') docType = 'ppt';
        else if (fileType === 'docx' || fileType === 'doc') docType = 'doc';

        const newDoc: SourceDocument = {
          id: Date.now().toString() + Math.random(),
          name: file.name,
          type: docType,
          file: file,
          url: URL.createObjectURL(file)
        };

        setDocuments(prev => [...prev, newDoc]);
        if (!selectedDoc) {
          setSelectedDoc(newDoc.id);
        }
      });
      setUploadModalOpen(false);
    }
  };

  const handleSendMessage = () => {
    if (message.trim()) {
      setMessages([...messages, { role: "user", content: message }]);
      setTimeout(() => {
        setMessages(prev => [...prev, {
          role: "assistant",
          content: "I've received your message. How can I help you understand this document better?"
        }]);
      }, 1000);
      setMessage("");
    }
  };

  const toggleRecording = () => {
    setIsRecording(!isRecording);
  };

  const closeDocument = () => {
    setSelectedDoc(null);
    setNumPages(null);
    setPageNumber(1);
    setPdfText("");
    setViewMode("pdf");
  };

  const onDocumentLoadSuccess = async ({ numPages }: { numPages?: number }) => {
    // Extract text from PDF for text view
    const currentDoc = documents.find(doc => doc.id === selectedDoc);
    if (currentDoc?.url && currentDoc.type === 'pdf') {
      try {
        const loadingTask = pdfjs.getDocument(currentDoc.url);
        const pdf = await loadingTask.promise;
        const totalPages = numPages || pdf.numPages;
        setNumPages(totalPages);
        setPageNumber(1);

        let fullText = '';
        for (let i = 1; i <= totalPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items
            .map((item: any) => item.str)
            .join(' ');
          fullText += `Page ${i}:\n${pageText}\n\n`;
        }

        setPdfText(fullText);
      } catch (error) {
        console.error('Error extracting text:', error);
        setPdfText('Unable to extract text from this PDF.');
      }
    }
  };


  // Listen for new note keyboard shortcut
  useEffect(() => {
    const handleNewNote = () => {
      setUploadModalOpen(true);
    };
    window.addEventListener('newNote', handleNewNote);
    return () => window.removeEventListener('newNote', handleNewNote);
  }, []);


  const currentDocument = documents.find(doc => doc.id === selectedDoc);

  // Chat Component
  const ChatInterface = ({ isInCenter = false }: { isInCenter?: boolean }) => (
    <div className={`chat-interface flex flex-col ${isInCenter ? 'h-full' : ''}`}>
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold dark:text-gray-100">Learning Assistant</h3>
        {selectedDoc && (
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Discussing: {currentDocument?.name}
          </p>
        )}
      </div>

      {/* Chat Messages */}
      <ScrollArea className="flex-1 p-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="bg-eduable-50 dark:bg-eduable-900/20 rounded-full p-4 mb-4">
              <FileText className="h-8 w-8 text-eduable-500" />
            </div>
            <h3 className="text-lg font-medium mb-2">Ready to Learn!</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md">
              {selectedDoc
                ? "Ask me anything about your document. I'll help you understand the content in a way that works best for you."
                : "Ask me anything! Upload a document for document-specific help, or just start a general conversation."
              }
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-lg px-4 py-2 rounded-lg ${
                    msg.role === "user"
                      ? "bg-eduable-500 text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Chat Input */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder={selectedDoc ? "Ask about your document..." : "Ask me anything..."}
            className="flex-1"
          />
          <Button
            onClick={toggleRecording}
            variant={isRecording ? "destructive" : "outline"}
            size="icon"
          >
            {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          <Button
            onClick={handleSendMessage}
            disabled={!message.trim()}
            size="icon"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  // Speech Settings Component
  const SpeechSettings = () => (
    <div className="space-y-6 p-6">
      <div className="space-y-2">
        <Label htmlFor="voice">Voice Type</Label>
        <Select value={voiceType} onValueChange={setVoiceType}>
          <SelectTrigger id="voice">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="female">Female</SelectItem>
            <SelectItem value="male">Male</SelectItem>
            <SelectItem value="child">Child</SelectItem>
            <SelectItem value="neutral">Neutral</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="output">Output Mode</Label>
        <Select value={outputMode} onValueChange={setOutputMode}>
          <SelectTrigger id="output">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="text">Text Only</SelectItem>
            <SelectItem value="speech">Speech Only</SelectItem>
            <SelectItem value="both">Text & Speech</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="speed">Speech Speed: {speechSpeed[0]}x</Label>
        <Slider
          id="speed"
          value={speechSpeed}
          onValueChange={setSpeechSpeed}
          min={0.5}
          max={2}
          step={0.25}
          className="w-full"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="language">Language</Label>
        <Select value={language} onValueChange={setLanguage}>
          <SelectTrigger id="language">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="en">English</SelectItem>
            <SelectItem value="es">Español</SelectItem>
            <SelectItem value="fr">Français</SelectItem>
            <SelectItem value="de">Deutsch</SelectItem>
            <SelectItem value="pt">Português</SelectItem>
            <SelectItem value="zh">中文</SelectItem>
            <SelectItem value="ja">日本語</SelectItem>
            <SelectItem value="hi">हिन्दी</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button variant="outline" className="w-full gap-2">
        <Download className="h-4 w-4" />
        Export Conversation
      </Button>
    </div>
  );

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden">
      <SideNavbar />

      {/* Accessibility Controls Bar */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-3 flex-shrink-0">
        <div className="flex items-center justify-between">
          {/* Left side - Keyboard shortcuts */}
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Alt+R: Read | Alt+N: Upload | Alt+H: Contrast | Alt+O: Overlay
          </div>

          {/* Right side - Theme controls */}
          <div className="flex items-center gap-2">
            {/* Dyslexic Mode Toggle */}
            <Button
              onClick={() => setDyslexicMode(!dyslexicMode)}
              variant={dyslexicMode ? "default" : "outline"}
              size="sm"
              aria-label="Toggle dyslexic-friendly font"
            >
              <Type className="h-4 w-4 mr-2" />
              {dyslexicMode ? "Dyslexic ON" : "Dyslexic OFF"}
            </Button>

            {/* Dyslexic Settings Modal */}
            {dyslexicMode && (
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label="Dyslexic settings"
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Accessibility Settings</DialogTitle>
                    <DialogDescription>
                      Customize your reading experience for better accessibility
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="line-spacing">Line Spacing: {lineSpacing}x</Label>
                      <Slider
                        id="line-spacing"
                        value={[lineSpacing]}
                        onValueChange={([value]) => setLineSpacing(value)}
                        min={1}
                        max={3}
                        step={0.25}
                        className="w-full"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="word-spacing">Word Spacing: {wordSpacing}px</Label>
                      <Slider
                        id="word-spacing"
                        value={[wordSpacing]}
                        onValueChange={([value]) => setWordSpacing(value)}
                        min={0}
                        max={5}
                        step={1}
                        className="w-full"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="overlay">Background Overlay</Label>
                      <Select value={overlayColor} onValueChange={(value: any) => setOverlayColor(value)}>
                        <SelectTrigger id="overlay">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No Overlay</SelectItem>
                          <SelectItem value="blue">Blue Background</SelectItem>
                          <SelectItem value="yellow">Yellow Background</SelectItem>
                          <SelectItem value="cream">Cream Background</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="high-contrast">High Contrast Mode</Label>
                      <Button
                        id="high-contrast"
                        onClick={() => setHighContrast(!highContrast)}
                        variant={highContrast ? "default" : "outline"}
                        size="sm"
                      >
                        {highContrast ? "ON" : "OFF"}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}

            {/* Dark Mode Toggle */}
            <Button
              onClick={toggleTheme}
              variant="outline"
              size="sm"
              className="gap-2"
              aria-label="Toggle dark mode"
            >
              {theme === "light" ? (
                <>
                  <Moon className="h-4 w-4" />
                  Dark
                </>
              ) : (
                <>
                  <Sun className="h-4 w-4" />
                  Light
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Column - Sources */}
        <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold dark:text-gray-100">Sources</h2>
              <Button
                onClick={() => setUploadModalOpen(true)}
                size="sm"
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                Upload
              </Button>
            </div>

            <ScrollArea className="h-full">
              {documents.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No sources uploaded</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {documents.map(doc => (
                    <div
                      key={doc.id}
                      onClick={() => setSelectedDoc(doc.id)}
                      className={`p-3 rounded-lg cursor-pointer transition-colors flex items-center gap-2 ${
                        selectedDoc === doc.id
                          ? "bg-eduable-50 dark:bg-eduable-900/20 border-eduable-500 border"
                          : "hover:bg-gray-50 dark:hover:bg-gray-700 border border-transparent"
                      }`}
                    >
                      <FileText className="h-4 w-4 text-gray-500 flex-shrink-0" />
                      <span className="text-sm truncate flex-1">{doc.name}</span>
                      <ChevronRight className="h-4 w-4 text-gray-400" />
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>

        {/* Center Column - Document Viewer OR Chat */}
        <div className="flex-1 bg-white dark:bg-gray-800 flex flex-col document-viewer" ref={documentViewerRef}>
          {currentDocument ? (
            <>
              {/* Document Header */}
              <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h2 className="text-lg font-semibold dark:text-gray-100">{currentDocument.name}</h2>
                <div className="flex items-center gap-2">
                  {currentDocument.type === 'pdf' && (
                    <>
                      {/* View Toggle */}
                      <div className="flex gap-1 bg-gray-100 dark:bg-gray-700 rounded-md p-1">
                        <Button
                          variant={viewMode === "pdf" ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setViewMode("pdf")}
                          className="gap-2"
                        >
                          <FileImage className="h-4 w-4" />
                          PDF
                        </Button>
                        <Button
                          variant={viewMode === "text" ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setViewMode("text")}
                          className="gap-2"
                        >
                          <FileTextIcon className="h-4 w-4" />
                          Text
                        </Button>
                      </div>

                    </>
                  )}
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={closeDocument}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Document Content */}
              <ScrollArea className="flex-1 p-8">
                {currentDocument.type === 'pdf' && currentDocument.url ? (
                  <>
                    {viewMode === "pdf" ? (
                      /* PDF View - Using iframe for native browser rendering */
                      <div className="w-full h-full flex flex-col">
                        <iframe
                          src={currentDocument.url}
                          className="w-full h-full rounded-lg shadow-lg"
                          title={currentDocument.name}
                          onLoad={() => {
                            // Still extract text for text view
                            if (!pdfText) {
                              onDocumentLoadSuccess({ numPages: 1 });
                            }
                          }}
                        />
                      </div>
                    ) : (
                      /* Text View */
                      <div className="prose dark:prose-invert max-w-none document-text-content">
                        <div className="whitespace-pre-wrap text-gray-800 dark:text-gray-200 leading-relaxed select-text p-4">
                          {pdfText || "Extracting text from PDF..."}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="prose dark:prose-invert max-w-none">
                    <p className="text-gray-500 text-center">
                      Preview not available for {currentDocument.type.toUpperCase()} files yet.
                    </p>
                  </div>
                )}

              </ScrollArea>
            </>
          ) : (
            /* Chat in center when no document is open */
            <ChatInterface isInCenter={true} />
          )}
        </div>

        {/* Right Column - Chat (when document open) OR Preferences (when no document) */}
        <div className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col">
          {currentDocument ? (
            /* Chat when document is open */
            <ChatInterface />
          ) : (
            /* Preferences when no document is open */
            <div className="flex flex-col h-full">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold dark:text-gray-100">Preferences</h3>
              </div>
              <div className="flex-1 overflow-y-auto">
                <SpeechSettings />
              </div>
            </div>
          )}
        </div>
      </div>


      {/* Upload Modal */}
      <Dialog open={uploadModalOpen} onOpenChange={setUploadModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Documents</DialogTitle>
            <DialogDescription>
              Upload PDFs, PowerPoints, Word documents, or text files to start learning.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 hover:border-eduable-500 transition-colors">
              <Upload className="h-12 w-12 text-gray-400 mb-3" />
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Click to upload or drag and drop
              </p>
              <p className="text-xs text-gray-500">
                PDF, PPT, DOC, TXT (max 10MB)
              </p>
              <input
                type="file"
                className="hidden"
                id="file-upload-modal"
                accept=".pdf,.ppt,.pptx,.doc,.docx,.txt"
                multiple
                onChange={handleFileUpload}
              />
              <label htmlFor="file-upload-modal">
                <Button className="mt-4 cursor-pointer" asChild>
                  <span>Choose Files</span>
                </Button>
              </label>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Floating Settings Button - Only when document is open */}
      {currentDocument && (
        <Sheet open={speechDrawerOpen} onOpenChange={setSpeechDrawerOpen}>
          <SheetTrigger asChild>
            <Button
              className="fixed bottom-6 right-6 rounded-full shadow-lg z-40"
              size="icon"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-80">
            <SheetHeader>
              <SheetTitle>Speech Settings</SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <SpeechSettings />
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
};

export default Notebook;