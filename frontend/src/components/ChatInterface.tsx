import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BookOpen, FileText, Send, Loader2, Sparkles, HelpCircle, Volume2, VolumeX } from "lucide-react";
import api from "@/lib/api";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
}

interface NotebookDocument {
  id: string;
  name: string;
  type: 'pdf' | 'ppt' | 'doc' | 'txt';
  content?: string;
  file?: File;
  url?: string;
}

interface ChatInterfaceProps {
  isInCenter?: boolean;
  messages: ChatMessage[];
  documents: NotebookDocument[];
  selectedDoc: string | null;
  currentDocument?: NotebookDocument;
  isSending: boolean;
  message: string;
  setMessage: (value: string) => void;
  handleSendMessage: () => void;
  handleSummarize: () => void;
  messagesEndRef: React.RefObject<HTMLDivElement>;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  isInCenter = false,
  messages,
  documents,
  selectedDoc,
  currentDocument,
  isSending,
  message,
  setMessage,
  handleSendMessage,
  handleSummarize,
  messagesEndRef
}) => {
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Function to strip markdown formatting for TTS
  const stripMarkdown = (text: string): string => {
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
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      // Remove blockquotes
      .replace(/^>\s+/gm, '')
      // Remove list markers
      .replace(/^[\s]*[-*+]\s+/gm, '')
      .replace(/^[\s]*\d+\.\s+/gm, '')
      // Remove extra whitespace
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  };

  const handleTextToSpeech = async (text: string, messageId: string) => {
    try {
      // If already playing this message, stop it
      if (playingAudio === messageId) {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
        }
        setPlayingAudio(null);
        return;
      }

      // Stop any currently playing audio
      if (audioRef.current) {
        audioRef.current.pause();
      }

      setPlayingAudio(messageId);

      // Strip markdown from text for TTS
      const cleanText = stripMarkdown(text);

      // Create form data
      const formData = new FormData();
      formData.append('text', cleanText);
      formData.append('language', 'en-IN');
      formData.append('voice', 'abhilash');
      formData.append('speed', '1.0');

      // Call TTS API
      const response = await api.post('/notebooks/tts', formData, {
        responseType: 'blob',
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Create audio URL and play
      const audioUrl = URL.createObjectURL(response.data);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        setPlayingAudio(null);
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
      };

      audio.onerror = () => {
        setPlayingAudio(null);
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
        console.error('Error playing audio');
      };

      await audio.play();
    } catch (error) {
      console.error('TTS error:', error);
      setPlayingAudio(null);
    }
  };

  return (
    <div className={`chat-interface flex flex-col ${isInCenter ? 'h-full' : ''}`}>
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold dark:text-gray-100 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-eduable-500" />
          Learning Assistant
        </h3>
        {selectedDoc && currentDocument && (
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Discussing: {currentDocument.name}
          </p>
        )}
      </div>

      {/* Quick Actions */}
      {documents.length > 0 && (
        <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex gap-2 flex-wrap">
          <Button
            onClick={handleSummarize}
            disabled={isSending}
            size="sm"
            variant="outline"
            className="gap-1"
          >
            <Sparkles className="h-3 w-3" />
            Summarize
          </Button>
        </div>
      )}

      {/* Chat Messages */}
      <ScrollArea className="flex-1 p-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="bg-eduable-50 dark:bg-eduable-900/20 rounded-full p-4 mb-4">
              <FileText className="h-8 w-8 text-eduable-500" />
            </div>
            <h3 className="text-lg font-medium mb-2">Ready to Learn!</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md">
              {documents.length > 0
                ? "Ask me anything about your documents. I'll help you understand the content better."
                : "Upload a document to get started, or just ask me any question!"
              }
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg, idx) => {
              const messageId = `msg-${idx}`;
              return (
                <div
                  key={idx}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`group max-w-lg px-4 py-2 rounded-lg relative ${
                      msg.role === "user"
                        ? "bg-eduable-500 text-white"
                        : "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <div className="prose prose-sm max-w-none dark:prose-invert">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            p: ({children}) => <p className="mb-2 last:mb-0">{children}</p>,
                            ul: ({children}) => <ul className="list-disc list-inside mb-2">{children}</ul>,
                            ol: ({children}) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
                            code: ({children}) => <code className="bg-gray-200 dark:bg-gray-600 px-1 py-0.5 rounded text-sm">{children}</code>,
                            pre: ({children}) => <pre className="bg-gray-200 dark:bg-gray-600 p-2 rounded text-sm overflow-x-auto">{children}</pre>
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    )}
                    {msg.role === "assistant" && (
                      <Button
                        onClick={() => handleTextToSpeech(msg.content, messageId)}
                        variant="ghost"
                        size="sm"
                        className="absolute -right-10 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1 h-8 w-8"
                        title="Read aloud"
                      >
                        {playingAudio === messageId ? (
                          <VolumeX className="h-4 w-4" />
                        ) : (
                          <Volume2 className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
            {isSending && (
              <div className="flex justify-start">
                <div className="bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-lg">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      {/* Chat Input */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
            placeholder={documents.length > 0 ? "Ask about your documents..." : "Ask me anything..."}
            className="flex-1"
            disabled={isSending}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!message.trim() || isSending}
            size="icon"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;