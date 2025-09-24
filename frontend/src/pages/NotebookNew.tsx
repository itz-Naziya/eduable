import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import SideNavbar from "@/components/SideNavbar";
import ChatInterface from "@/components/ChatInterface";
import { Button } from "@/components/ui/button";
import { useAccessibility } from "@/contexts/AccessibilityContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { notebookAPI } from "@/lib/api";
import { toast } from "sonner";
import { jsPDF } from 'jspdf';
import {
  Upload, FileText, ChevronRight, Sun, Moon, Loader2,
  X, Eye, Download
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Document, Page, pdfjs } from 'react-pdf';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface NotebookDocument {
  id: string;
  name: string;
  type: 'pdf' | 'ppt' | 'doc' | 'txt';
  content?: string;
  file?: File;
  url?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
}

const NotebookNew = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Notebook state
  const [notebookId, setNotebookId] = useState<string | null>(null);
  const [notebookData, setNotebookData] = useState<any>(null);
  const [documents, setDocuments] = useState<NotebookDocument[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Chat state
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // UI state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"pdf" | "text">("pdf");
  const [pdfText, setPdfText] = useState<string>("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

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

  // Load or create notebook on mount
  useEffect(() => {
    const loadNotebook = async () => {
      const id = searchParams.get("id");

      if (id) {
        // Load existing notebook
        setNotebookId(id);
        await fetchNotebook(id);
        await fetchChatHistory(id);
      } else {
        // Create new notebook
        await createNewNotebook();
      }
    };

    loadNotebook();
  }, [searchParams]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchNotebook = async (id: string) => {
    try {
      setIsLoading(true);
      const notebook = await notebookAPI.getNotebook(id);
      setNotebookData(notebook);
      setTitleInput(notebook.title || "New Notebook");

      // Process documents from database
      const docs = (notebook.documents || []).map((doc: any) => ({
        id: doc.id,
        name: doc.name,
        type: doc.type as 'pdf' | 'ppt' | 'doc' | 'txt',
        content: doc.content,
        url: doc.url  // This will be the data URL from backend
      }));
      setDocuments(docs);
    } catch (error) {
      console.error("Failed to load notebook:", error);
      toast.error("Failed to load notebook");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchChatHistory = async (id: string) => {
    try {
      const history = await notebookAPI.getChatHistory(id);
      setMessages(history || []);
    } catch (error) {
      console.error("Failed to load chat history:", error);
    }
  };

  const createNewNotebook = async () => {
    try {
      setIsLoading(true);
      const notebook = await notebookAPI.createNotebook({
        title: `Notebook ${new Date().toLocaleString()}`,
        description: "New study session",
        subject: "General"
      });
      setNotebookId(notebook.id || notebook._id);
      setNotebookData(notebook);
      setTitleInput(notebook.title);
      navigate(`/notebook?id=${notebook.id || notebook._id}`, { replace: true });
    } catch (error) {
      console.error("Failed to create notebook:", error);
      toast.error("Failed to create notebook");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !notebookId) return;

    for (const file of Array.from(files)) {
      try {
        const result = await notebookAPI.uploadDocument(notebookId, file);

        // Add to local state with the document from backend
        const newDoc: NotebookDocument = {
          id: result.document.id,
          name: result.document.name,
          type: result.document.type as 'pdf' | 'ppt' | 'doc' | 'txt',
          content: result.document.content,
          url: result.document.url  // This is the data URL from backend
        };

        setDocuments(prev => [...prev, newDoc]);

        if (!selectedDoc) {
          setSelectedDoc(newDoc.id);
        }

        toast.success(`Uploaded ${file.name}`);
      } catch (error) {
        console.error("Failed to upload document:", error);
        toast.error(`Failed to upload ${file.name}`);
      }
    }

    setUploadModalOpen(false);
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !notebookId || isSending) return;

    const userMessage = message.trim();
    setMessage("");
    setIsSending(true);

    // Add user message immediately
    const newUserMessage: ChatMessage = {
      role: "user",
      content: userMessage
    };
    setMessages(prev => [...prev, newUserMessage]);

    try {
      // Send to backend
      const response = await notebookAPI.sendMessage(notebookId, userMessage);

      // Add AI response
      if (response.ai_response) {
        const aiMessage: ChatMessage = {
          role: "assistant",
          content: response.ai_response.content
        };
        setMessages(prev => [...prev, aiMessage]);
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      toast.error("Failed to send message");

      // Add error message
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "I'm sorry, I encountered an error. Please try again."
      }]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSummarize = () => {
    if (!notebookId) return;
    // Navigate to the summary page with dyslexia reading system
    navigate(`/notebook/${notebookId}/summary`);
  };

  // Function to export chat as PDF
  const exportChatAsPDF = () => {
    console.log('Export PDF clicked');
    console.log('Messages:', messages);

    if (!messages || messages.length === 0) {
      toast.info('No messages to export');
      return;
    }

    try {
      // Create a new jsPDF instance
      const pdf = new jsPDF();

      // Add title
      pdf.setFontSize(20);
      pdf.text('Chat Conversation', 20, 20);

      // Add notebook title if available
      if (notebookData?.title) {
        pdf.setFontSize(14);
        pdf.text(`Notebook: ${notebookData.title}`, 20, 30);
      }

      // Add timestamp
      pdf.setFontSize(12);
      pdf.text(`Exported: ${new Date().toLocaleString()}`, 20, 40);

      // Starting position for messages
      let yPos = 55;

      // Add each message
      messages.forEach((msg, index) => {
        // Check if we need a new page
        if (yPos > 250) {
          pdf.addPage();
          yPos = 20;
        }

        // Add role
        pdf.setFontSize(12);
        pdf.setFont(undefined, 'bold');
        pdf.text(msg.role === 'user' ? 'You:' : 'Assistant:', 20, yPos);
        yPos += 10;

        // Add content
        pdf.setFont(undefined, 'normal');
        pdf.setFontSize(10);

        // Simple text wrapping
        const words = msg.content.split(' ');
        let line = '';
        const lineHeight = 7;
        const maxWidth = 170;

        for (let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' ';
          const testWidth = pdf.getTextWidth(testLine);
          if (testWidth > maxWidth && n > 0) {
            pdf.text(line, 20, yPos);
            line = words[n] + ' ';
            yPos += lineHeight;

            // Check if we need a new page
            if (yPos > 270) {
              pdf.addPage();
              yPos = 20;
            }
          } else {
            line = testLine;
          }
        }
        pdf.text(line, 20, yPos);
        yPos += 15; // Space between messages
      });

      // Save the PDF with a meaningful name
      const filename = notebookData?.title
        ? `${notebookData.title.replace(/[^a-z0-9]/gi, '_')}_conversation.pdf`
        : 'chat_conversation.pdf';

      pdf.save(filename);
      toast.success('Chat exported successfully!');

    } catch (error) {
      console.error('Error creating PDF:', error);
      toast.error('Failed to export PDF');
    }
  };


  const currentDocument = documents.find(doc => doc.id === selectedDoc);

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

      <Button
        variant="outline"
        className="w-full gap-2"
        onClick={exportChatAsPDF}
        disabled={!messages || messages.length === 0}
      >
        <Download className="h-4 w-4" />
        Export Conversation
      </Button>
    </div>
  );

  if (isLoading && !notebookData) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-eduable-500" />
          <p className="text-lg font-medium">Loading notebook...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden">
      <SideNavbar />

      {/* Accessibility Controls Bar */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-3 flex-shrink-0">
        <div className="flex items-center justify-between">
          {/* Left side - Notebook title */}
          <div className="flex-1">
            {isEditingTitle ? (
              <input
                ref={titleInputRef}
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onBlur={async () => {
                  if (titleInput.trim() && titleInput !== notebookData?.title) {
                    try {
                      const updated = await notebookAPI.updateNotebook(notebookId!, {
                        title: titleInput.trim()
                      });
                      setNotebookData(updated);
                      toast.success("Title updated");
                    } catch (error) {
                      console.error("Failed to update title:", error);
                      toast.error("Failed to update title");
                      setTitleInput(notebookData?.title || "New Notebook");
                    }
                  }
                  setIsEditingTitle(false);
                }}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    e.currentTarget.blur();
                  } else if (e.key === "Escape") {
                    setTitleInput(notebookData?.title || "New Notebook");
                    setIsEditingTitle(false);
                  }
                }}
                className="text-lg font-semibold bg-transparent border-b-2 border-eduable-500 dark:text-gray-100 px-1 py-0 focus:outline-none"
                autoFocus
              />
            ) : (
              <h2
                className="text-lg font-semibold dark:text-gray-100 cursor-pointer hover:text-eduable-500 transition-colors inline-block"
                onClick={() => {
                  setTitleInput(notebookData?.title || "New Notebook");
                  setIsEditingTitle(true);
                  setTimeout(() => titleInputRef.current?.select(), 50);
                }}
              >
                {notebookData?.title || "New Notebook"}
              </h2>
            )}
          </div>

          {/* Right side - Controls */}
          <div className="flex items-center gap-2">
            <Button
              onClick={toggleTheme}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              {theme === "light" ? "Dark" : "Light"}
            </Button>

            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <Eye className="h-4 w-4" />
                  Dyslexia Options
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Dyslexia-Friendly Options</DialogTitle>
                  <DialogDescription>
                    Customize your reading experience for better accessibility.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4">
                  {/* Dyslexic Mode Toggle */}
                  <div className="flex items-center justify-between">
                    <Label htmlFor="dyslexic-mode">Dyslexic Font Mode</Label>
                    <Button
                      id="dyslexic-mode"
                      onClick={() => setDyslexicMode(!dyslexicMode)}
                      variant={dyslexicMode ? "default" : "outline"}
                      size="sm"
                    >
                      {dyslexicMode ? "ON" : "OFF"}
                    </Button>
                  </div>

                  {/* Line Spacing */}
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

                  {/* Word Spacing */}
                  <div className="space-y-2">
                    <Label htmlFor="word-spacing">Word Spacing: {wordSpacing}x</Label>
                    <Slider
                      id="word-spacing"
                      value={[wordSpacing]}
                      onValueChange={([value]) => setWordSpacing(value)}
                      min={1}
                      max={3}
                      step={0.25}
                      className="w-full"
                    />
                  </div>

                  {/* Overlay Color */}
                  <div className="space-y-2">
                    <Label htmlFor="overlay">Reading Overlay</Label>
                    <Select value={overlayColor} onValueChange={setOverlayColor}>
                      <SelectTrigger id="overlay">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        <SelectItem value="blue">Blue Overlay</SelectItem>
                        <SelectItem value="yellow">Yellow Overlay</SelectItem>
                        <SelectItem value="cream">Cream Overlay</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* High Contrast */}
                  <div className="flex items-center justify-between">
                    <Label htmlFor="high-contrast">High Contrast</Label>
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
                  <p className="text-xs mt-2">Upload PDFs, docs, or text files</p>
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

        {/* Center/Right - Document viewer or Chat */}
        <div className="flex-1 flex">
          {currentDocument ? (
            <>
              {/* Document Viewer */}
              <div className="flex-1 bg-white dark:bg-gray-800 flex flex-col">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                  <h3 className="text-lg font-semibold dark:text-gray-100">
                    {currentDocument.name}
                  </h3>
                  <Button
                    onClick={() => setSelectedDoc(null)}
                    variant="ghost"
                    size="sm"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <ScrollArea className="flex-1 p-8">
                  {currentDocument.type === 'pdf' && currentDocument.url ? (
                    <iframe
                      src={currentDocument.url}
                      className="w-full h-full min-h-[600px] rounded-lg shadow-lg"
                      title={currentDocument.name}
                    />
                  ) : (
                    <div className="prose dark:prose-invert max-w-none">
                      <p className="text-gray-500 text-center">
                        Preview not available for {currentDocument.type.toUpperCase()} files yet.
                      </p>
                    </div>
                  )}
                </ScrollArea>
              </div>

              {/* Chat - Right side when document is open */}
              <div className="w-96 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col">
                <ChatInterface
                  messages={messages}
                  documents={documents}
                  selectedDoc={selectedDoc}
                  currentDocument={currentDocument}
                  isSending={isSending}
                  message={message}
                  setMessage={setMessage}
                  handleSendMessage={handleSendMessage}
                  handleSummarize={handleSummarize}
                  messagesEndRef={messagesEndRef}
                />
              </div>
            </>
          ) : (
            /* Chat in center and Preferences on right when no document is open */
            <>
              <div className="flex-1 bg-white dark:bg-gray-800">
                <ChatInterface
                  isInCenter={true}
                  messages={messages}
                  documents={documents}
                  selectedDoc={selectedDoc}
                  currentDocument={currentDocument}
                  isSending={isSending}
                  message={message}
                  setMessage={setMessage}
                  handleSendMessage={handleSendMessage}
                  handleSummarize={handleSummarize}
                  messagesEndRef={messagesEndRef}
                />
              </div>

              {/* Preferences Panel - Right side when no document is open */}
              <div className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold dark:text-gray-100">Preferences</h3>
                </div>
                <ScrollArea className="flex-1">
                  <SpeechSettings />
                </ScrollArea>
              </div>
            </>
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
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-10 h-10 mb-3 text-gray-400" />
                  <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    PDF, DOC, PPT or TXT files
                  </p>
                </div>
                <input
                  type="file"
                  className="hidden"
                  multiple
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                  onChange={handleFileUpload}
                />
              </label>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NotebookNew;