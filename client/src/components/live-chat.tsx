import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, X, Send, Bot, User, Phone, Mail, UserPlus } from "lucide-react";
import { BRAND_CONFIG } from "@shared/branding";
import { useToast } from "@/hooks/use-toast";

interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'bot' | 'agent';
  timestamp: Date;
  senderName?: string;
}

interface LeadInfo {
  name: string;
  email: string;
  phone: string;
  capturedAt?: Date;
}

export default function LiveChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [leadInfo, setLeadInfo] = useState<LeadInfo>({ name: '', email: '', phone: '' });
  const [showLeadCapture, setShowLeadCapture] = useState(false);
  const [leadCaptured, setLeadCaptured] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Initial welcome message
      const welcomeMessage: ChatMessage = {
        id: '1',
        text: `Hello! Welcome to ${BRAND_CONFIG.name}. I'm here to help you with any questions about our rooms, amenities, or bookings. How can I assist you today? By the way, may I have your name to personalize our conversation?`,
        sender: 'bot',
        timestamp: new Date(),
        senderName: BRAND_CONFIG.ai.name
      };
      setMessages([welcomeMessage]);
      
      // Show lead capture immediately when chat opens
      if (!leadCaptured) {
        setShowLeadCapture(true);
      }
    }
  }, [isOpen, leadCaptured]);


  // Handle lead capture
  const handleLeadCapture = async () => {
    if (!leadInfo.name || !leadInfo.email) {
      toast({
        title: "Information Required",
        description: "Please provide at least your name and email.",
        variant: "destructive",
      });
      return;
    }

    // Save lead info
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...leadInfo,
          capturedAt: new Date(),
          source: 'AI Chat'
        }),
      });
      if (!response.ok) {
        throw new Error("Unable to save lead details");
      }

      setLeadCaptured(true);
      setShowLeadCapture(false);
      
      toast({
        title: "Thank you!",
        description: "We'll send you exclusive offers and updates.",
      });

      // Send personalized message
      const personalizedMessage: ChatMessage = {
        id: Date.now().toString(),
        text: `Thank you, ${leadInfo.name}! I've saved your contact information. We'll send exclusive offers to ${leadInfo.email}. How can I help you today?`,
        sender: 'bot',
        timestamp: new Date(),
        senderName: BRAND_CONFIG.ai.name
      };
      setMessages(prev => [...prev, personalizedMessage]);
    } catch (error) {
      console.error('Lead capture error:', error);
      toast({
        title: "We couldn't save your details",
        description: "Please try again or contact the concierge directly.",
        variant: "destructive",
      });
    }
  };

  const handleSendMessage = async () => {
    if (!currentMessage.trim() || isTyping) return;

    const messageToSend = currentMessage;
    const clientRequestId = globalThis.crypto?.randomUUID?.() ?? `chat-${Date.now()}-${Math.random()}`;
    
    // Detect details typed naturally and prefill the optional contact form.
    const emailMatch = messageToSend.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
    const phoneMatch = messageToSend.match(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/);
    
    if (emailMatch && !leadInfo.email) {
      setLeadInfo(prev => ({ ...prev, email: emailMatch[0] }));
      if (!leadCaptured) {
        setShowLeadCapture(true);
      }
    }
    
    if (phoneMatch && !leadInfo.phone) {
      setLeadInfo(prev => ({ ...prev, phone: phoneMatch[0] }));
    }
    
    // Check for name if not captured yet
    if (!leadInfo.name && messageToSend.toLowerCase().includes('my name is')) {
      const nameMatch = messageToSend.match(/my name is (\w+)/i);
      if (nameMatch) {
        setLeadInfo(prev => ({ ...prev, name: nameMatch[1] }));
      }
    }
    
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: messageToSend,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setCurrentMessage("");
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: messageToSend,
           leadInfo: leadCaptured ? leadInfo : null,
           clientRequestId,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: data.response,
        sender: 'bot',
        timestamp: new Date(),
        senderName: BRAND_CONFIG.ai.name
      };
      setMessages(prev => [...prev, botMessage]);
       if (data.operation?.created) {
         toast({
           title: "Guest services request created",
           description: "A staff member will review the request before any action is taken.",
         });
       }
      
      // Check if we should prompt for lead capture
      if (!leadCaptured && messages.length > 4 && !showLeadCapture) {
        setShowLeadCapture(true);
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: `I'm sorry, I'm having trouble connecting right now. Please try again or contact our guest services team at ${BRAND_CONFIG.phone}.`,
        sender: 'bot',
        timestamp: new Date(),
        senderName: BRAND_CONFIG.ai.name
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const connectToAgent = () => {
    setIsConnected(true);
    const agentMessage: ChatMessage = {
      id: Date.now().toString(),
      text: "Hello! I'm Sarah from the Altura guest services team. I'm here to provide personalized assistance with your booking or any special requests. How can I help make your stay exceptional?",
      sender: 'agent',
      timestamp: new Date(),
      senderName: 'Sarah - Guest Services'
    };
    setMessages(prev => [...prev, agentMessage]);
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          onClick={() => setIsOpen(true)}
          className="bg-luxury-gold text-black hover:bg-luxury-gold/90 rounded-full w-12 h-12 sm:w-14 sm:h-14 shadow-2xl hover:shadow-luxury-gold/25 transition-all"
        >
          <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 sm:w-96 h-[450px] sm:h-[500px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-2rem)]">
      <Card className="bg-card border-border h-full flex flex-col shadow-2xl overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between pb-2 px-3 sm:px-6">
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-luxury-gold flex-shrink-0" />
            <CardTitle className="text-foreground text-sm sm:text-lg truncate">Live Support</CardTitle>
            <Badge variant="outline" className="border-green-500 text-green-500 text-xs px-1 py-0">Online</Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsOpen(false)}
            className="h-8 w-8 p-0 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col p-0 overflow-hidden min-h-0">
          {/* Quick Actions */}
          <div className="px-3 sm:px-4 pb-2 border-b border-border">
            <div className="flex gap-1 sm:gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={connectToAgent}
                disabled={isConnected}
                className="text-xs flex-1 h-8"
              >
                <User className="w-3 h-3 mr-1" />
                <span className="hidden sm:inline">{isConnected ? "Agent Connected" : "Talk to Agent"}</span>
                <span className="sm:hidden">{isConnected ? "Agent" : "Agent"}</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="text-xs flex-1 h-8"
                onClick={() => window.location.href = 'tel:+3530892493743'}
              >
                <Phone className="w-3 h-3 mr-1" />
                <span className="hidden sm:inline">Call Us</span>
                <span className="sm:hidden">Call</span>
              </Button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-3 sm:space-y-4 min-h-0">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] sm:max-w-[80%] ${message.sender === 'user' ? 'order-2' : 'order-1'}`}>
                  {message.sender !== 'user' && (
                    <div className="flex items-center gap-1 mb-1">
                      {message.sender === 'bot' ? (
                        <Bot className="w-3 h-3 text-luxury-gold" />
                      ) : (
                        <User className="w-3 h-3 text-green-500" />
                      )}
                      <span className="text-xs text-muted-foreground">
                        {message.senderName}
                      </span>
                    </div>
                  )}
                  <div
                    className={`rounded-lg p-2 sm:p-3 ${
                      message.sender === 'user'
                        ? 'bg-luxury-gold text-black'
                        : message.sender === 'agent'
                        ? 'bg-green-500/10 border border-green-500/20 text-foreground'
                        : 'bg-muted text-foreground'
                    }`}
                  >
                    <p className="text-sm leading-relaxed">{message.text}</p>
                    <p className="text-xs mt-1 opacity-70">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-muted text-foreground rounded-lg p-2 sm:p-3 max-w-[85%] sm:max-w-[80%]">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-luxury-gold rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-luxury-gold rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-luxury-gold rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Lead Capture Form */}
          {showLeadCapture && !leadCaptured && (
            <div className="p-3 sm:p-4 border-t border-border bg-luxury-gold/10">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-luxury-gold">Get Exclusive Offers!</p>
                <div className="flex gap-2">
                  <Input
                    placeholder="Your name"
                    value={leadInfo.name}
                    onChange={(e) => setLeadInfo(prev => ({ ...prev, name: e.target.value }))}
                    className="flex-1 h-8 text-xs bg-background"
                  />
                  <Input
                    placeholder="Email"
                    value={leadInfo.email}
                    onChange={(e) => setLeadInfo(prev => ({ ...prev, email: e.target.value }))}
                    className="flex-1 h-8 text-xs bg-background"
                  />
                </div>
                <Input
                  placeholder="Phone (optional)"
                  value={leadInfo.phone}
                  onChange={(e) => setLeadInfo(prev => ({ ...prev, phone: e.target.value }))}
                  className="h-8 text-xs bg-background"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleLeadCapture}
                    className="flex-1 h-8 bg-luxury-gold text-black hover:bg-luxury-gold/90"
                  >
                    <UserPlus className="w-3 h-3 mr-1" />
                    Subscribe
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowLeadCapture(false)}
                    className="h-8"
                  >
                    Later
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Input */}
          <div className="p-3 sm:p-4 border-t border-border bg-card flex-shrink-0">
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <Input
                  value={currentMessage}
                  onChange={(e) => setCurrentMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="bg-background border-border text-sm min-h-[40px] resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  disabled={isTyping}
                />
              </div>
              <Button
                onClick={handleSendMessage}
                className="bg-luxury-gold text-black hover:bg-luxury-gold/90 px-3 sm:px-4 h-10 flex-shrink-0"
                disabled={!currentMessage.trim() || isTyping}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              {isTyping ? 'AI is typing...' : 'AI-powered instant replies'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}