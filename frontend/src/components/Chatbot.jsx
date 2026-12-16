
import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Bot,
  X,
  Send,
  MessageCircle,
  ShoppingBag,
  Truck,
  RotateCcw,
  Headphones,
} from "lucide-react";
import "./Chatbot.css";

function Chatbot() {
  const { t, i18n } = useTranslation();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: "bot",
      key: "chatbotWelcome",
    },
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Update welcome message when language changes
  useEffect(() => {
    setMessages((previous) =>
      previous.map((message) =>
        message.id === 1 && message.sender === "bot"
          ? { ...message, key: "chatbotWelcome" }
          : message
      )
    );
  }, [i18n.resolvedLanguage]);

  const getBotResponse = (message) => {
    const text = message.toLowerCase();

    if (
      text.includes("hello") ||
      text.includes("hi") ||
      text.includes("hey") ||
      text.includes("హలో") ||
      text.includes("నమస్కారం") ||
      text.includes("नमस्ते")
    ) {
      return "chatbotHello";
    }

    if (
      text.includes("order") ||
      text.includes("track") ||
      text.includes("delivery") ||
      text.includes("ఆర్డర్") ||
      text.includes("డెలివరీ") ||
      text.includes("ऑर्डर")
    ) {
      return "chatbotOrder";
    }

    if (
      text.includes("return") ||
      text.includes("refund") ||
      text.includes("exchange") ||
      text.includes("రిటర్న్") ||
      text.includes("రీఫండ్") ||
      text.includes("वापस") ||
      text.includes("रिफंड")
    ) {
      return "chatbotReturn";
    }

    if (
      text.includes("offer") ||
      text.includes("discount") ||
      text.includes("deal") ||
      text.includes("ఆఫర్") ||
      text.includes("డిస్కౌంట్") ||
      text.includes("ऑफर")
    ) {
      return "chatbotOffers";
    }

    if (
      text.includes("product") ||
      text.includes("shop") ||
      text.includes("buy") ||
      text.includes("ఉత్పత్తి") ||
      text.includes("షాపింగ్") ||
      text.includes("प्रोडक्ट") ||
      text.includes("खरीद")
    ) {
      return "chatbotProducts";
    }

    if (
      text.includes("support") ||
      text.includes("contact") ||
      text.includes("help") ||
      text.includes("సహాయం") ||
      text.includes("సపోర్ట్") ||
      text.includes("मदद") ||
      text.includes("सहायता")
    ) {
      return "chatbotSupport";
    }

    if (
      text.includes("payment") ||
      text.includes("pay") ||
      text.includes("చెల్లింపు") ||
      text.includes("డబ్బు") ||
      text.includes("भुगतान")
    ) {
      return "chatbotPayment";
    }

    if (
      text.includes("thank") ||
      text.includes("ధన్యవాదాలు") ||
      text.includes("धन्यवाद")
    ) {
      return "chatbotThanks";
    }

    return "chatbotDefault";
  };

  const sendMessage = (message = input, quickResponse = null) => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || isTyping) return;

    const userMessage = {
      id: Date.now(),
      sender: "user",
      text: trimmedMessage,
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      const botMessage = {
        id: Date.now() + 1,
        sender: "bot",
        key: quickResponse || getBotResponse(trimmedMessage),
      };

      setMessages((previous) => [...previous, botMessage]);
      setIsTyping(false);
    }, 700);
  };

  const quickQuestions = [
    {
      label: "trackOrder",
      question: "trackOrderQuestion",
      response: "chatbotOrder",
      icon: <Truck size={15} />,
    },
    {
      label: "returns",
      question: "returnQuestion",
      response: "chatbotReturn",
      icon: <RotateCcw size={15} />,
    },
    {
      label: "offers",
      question: "offersQuestion",
      response: "chatbotOffers",
      icon: <ShoppingBag size={15} />,
    },
    {
      label: "support",
      question: "supportQuestion",
      response: "chatbotSupport",
      icon: <Headphones size={15} />,
    },
  ];

  return (
    <div className="zaylo-chatbot">

      {!isOpen && (
        <button
          className="chatbot-launcher"
          onClick={() => setIsOpen(true)}
          aria-label={t("chatbotTitle")}
        >
          <MessageCircle size={27} />
          <span className="chatbot-launcher-dot"></span>
        </button>
      )}

      {isOpen && (
        <div className="chatbot-window">

          <div className="chatbot-header">
            <div className="chatbot-header-info">
              <div className="chatbot-avatar">
                <Bot size={25} />
              </div>

              <div>
                <h3>{t("chatbotTitle")}</h3>
                <p>
                  <span className="online-dot"></span>
                  {t("online")}
                </p>
              </div>
            </div>

            <button
              className="chatbot-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
            >
              <X size={22} />
            </button>
          </div>

          <div className="chatbot-messages">

            <div className="chatbot-date">
              {t("today")}
            </div>

            {messages.map((message) => (
              <div
                key={message.id}
                className={`chatbot-message ${
                  message.sender === "user"
                    ? "user-message"
                    : "bot-message"
                }`}
              >
                {message.sender === "bot" && (
                  <div className="message-avatar">
                    <Bot size={16} />
                  </div>
                )}

                <div className="message-bubble">
                  {message.sender === "bot"
                    ? t(message.key)
                    : message.text}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="chatbot-message bot-message">
                <div className="message-avatar">
                  <Bot size={16} />
                </div>

                <div className="message-bubble typing-bubble">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="chatbot-quick-actions">
            <p>{t("quickQuestions")}</p>

            <div className="quick-action-list">
              {quickQuestions.map((item) => (
                <button
                  key={item.label}
                  onClick={() =>
                    sendMessage(t(item.question), item.response)
                  }
                  disabled={isTyping}
                >
                  {item.icon}
                  {t(item.label)}
                </button>
              ))}
            </div>
          </div>

          <form
            className="chatbot-input-area"
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t("typeMessage")}
              aria-label={t("typeMessage")}
            />

            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
            >
              <Send size={19} />
            </button>
          </form>

          <div className="chatbot-footer">
            {t("poweredBy")} <strong>ZAYLO</strong>
          </div>

        </div>
      )}
    </div>
  );
}

export default Chatbot;
