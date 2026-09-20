import React, { useState } from 'react';
import axios from 'axios';
import Head from 'next/head';
import { 
  FaSearch, FaEnvelope, FaHeadset, 
  FaShieldAlt, FaStore, FaCreditCard, FaQuestionCircle,
  FaPaperPlane, FaSpinner, FaWhatsapp
} from 'react-icons/fa';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { toast } from 'react-toastify';

// --- Helper API call ---
const sendSupportRequest = async (email, subject, message) => {
  const { data } = await axios.post('/api/support/contact', { email, subject, message });
  return data;
};

// --- Knowledge Base Articles ---
const allArticles = [
  { id: 1, category: 'Vendor', title: 'How to verify vendor identity?', content: 'Upload business documents in Vendor Dashboard → Verification. Takes 1-2 days.' },
 {
id: 2,
category: 'Complaints',
title: 'Have a complaint or issue?',
content: 'If you have any complaint or issue with your order or website, please contact us on WhatsApp so we can assist you. Our WhatsApp number is provided in the website footer.'
},

  { id: 3, category: 'Promotion', title: 'Promote your products', content: 'Use coupons, featured listings, flash sales from dashboard.' },
  { id: 4, category: 'Fees', title: 'Platform fees explained', content: 'No hidden fees. See Vendor Dashboard → Fees & Commissions.' },
  { id: 5, category: 'Account', title: 'Change account settings', content: 'Go to Profile → Account Settings to update email, password, etc.' },
  { id: 6, category: 'Shipping', title: 'Tracking orders', content: 'Vendors provide tracking numbers. Buyers see updates in Order History.' },
];

// --- Live Chat Modal ---
const LiveChatModal = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState([
    { from: 'bot', text: '👋 Hi! How can I help you today?', time: new Date() }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [email, setEmail] = useState('');

  const addMessage = (from, text) => {
    setMessages(prev => [...prev, { from, text, time: new Date() }]);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    if (!email.trim()) {
      toast.error('Please enter your email first.');
      return;
    }
    addMessage('user', input);
    const userMsg = input;
    setInput('');
    setIsTyping(true);
    
    setTimeout(() => {
      addMessage('bot', `Thanks for your message! Our team will get back to you at ${email} within a few hours. Meanwhile, check our FAQ section.`);
      setIsTyping(false);
      sendSupportRequest(email, 'Live Chat Inquiry', userMsg).catch(err => console.error);
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col h-[500px] animate-fade-in-up">
        <div className="flex justify-between items-center p-4 border-b">
          <div className="flex items-center gap-2">
            <FaHeadset className="text-blue-600 text-xl" />
            <h3 className="font-bold text-gray-800">Live Support</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${msg.from === 'user' ? 'bg-blue-600 text-white' : 'bg-white border shadow-sm'}`}>
                <p className="text-sm">{msg.text}</p>
                <span className="text-[10px] opacity-70 block mt-1">
                  {msg.time.toLocaleTimeString([], { hour: '2-digit', minute:'2-digit' })}
                </span>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-white rounded-2xl px-4 py-2 shadow-sm flex gap-1">
                <span className="animate-bounce">●</span><span className="animate-bounce delay-100">●</span><span className="animate-bounce delay-200">●</span>
              </div>
            </div>
          )}
        </div>
        <div className="p-3 border-t bg-white">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            className="w-full p-2 mb-2 border rounded-xl text-sm text-base"
          />
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type your question..."
              className="flex-1 p-2 border rounded-xl text-sm text-base"
            />
            <button onClick={handleSend} className="bg-blue-600 text-white px-4 rounded-xl hover:bg-blue-700">
              <FaPaperPlane />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Main Support Page – ULTRA MINIMISED ---
const Support = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('ticket');
  const [formData, setFormData] = useState({ email: '', subject: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleTicketSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await sendSupportRequest(formData.email, formData.subject, formData.message);
      toast.success('Ticket submitted! We’ll respond shortly.');
      setFormData({ email: '', subject: '', message: '' });
    } catch (error) {
      toast.error('Failed to submit. Try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredArticles = allArticles.filter(article =>
    article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    article.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <Head>
        <title>Help Center | Support</title>
        <meta name="description" content="Search our knowledge base, submit a ticket, or chat with support." />
      </Head>
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 bg-gradient-to-br from-indigo-50 via-white to-blue-50">

          {/* ── Hero – ultra thin on mobile ── */}
          <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-4 sm:py-10 px-3 sm:px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h1 className="text-lg sm:text-3xl md:text-4xl font-extrabold">Help Center</h1>
              <p className="text-blue-100 text-sm md:text-xs sm:text-base mt-0.5 sm:mt-1">Search articles or contact support</p>
              <div className="relative max-w-xl mx-auto mt-2 sm:mt-4">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm md:text-xs sm:text-sm" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 sm:pl-10 pr-3 py-1.5 md:py-1.5 sm:py-3 rounded-full text-gray-800 shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-300 text-sm md:text-xs sm:text-sm text-base"
                />
              </div>
            </div>
          </div>

          {/* ── Knowledge Base – compact ── */}
          <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
            <div className="flex items-center gap-1.5 sm:gap-2 mb-3 sm:mb-4">
              <FaQuestionCircle className="text-blue-600 text-sm sm:text-xl" />
              <h2 className="text-sm sm:text-xl font-bold text-gray-800">Help Topics</h2>
              <span className="text-[10px] sm:text-xs text-gray-400 ml-auto">
                {filteredArticles.length} articles
              </span>
            </div>
            {filteredArticles.length === 0 ? (
              <div className="text-center py-6 sm:py-10 bg-white rounded-xl shadow-sm">
                <p className="text-gray-500 text-sm md:text-xs sm:text-sm">No articles found.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                {filteredArticles.map(article => (
                  <div key={article.id} className="bg-white p-3 sm:p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
                    <span className="text-[9px] sm:text-xs font-semibold text-blue-600 bg-blue-50 px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full">
                      {article.category}
                    </span>
                    <h3 className="font-bold text-sm md:text-xs sm:text-base mt-1">{article.title}</h3>
                    <p className="text-gray-600 text-[10px] sm:text-sm mt-0.5">{article.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Contact Section – minimal tabs ── */}
          <div className="max-w-3xl mx-auto px-3 sm:px-4 pb-8 sm:pb-12">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="flex border-b">
                <button
                  onClick={() => setActiveTab('ticket')}
                  className={`flex-1 py-2 sm:py-3 font-semibold flex items-center justify-center gap-1 text-[10px] sm:text-sm transition ${
                    activeTab === 'ticket'
                      ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <FaEnvelope className="text-[10px] sm:text-sm" /> Ticket
                </button>
                <button
                  onClick={() => setActiveTab('whatsapp')}
                  className={`flex-1 py-2 sm:py-3 font-semibold flex items-center justify-center gap-1 text-[10px] sm:text-sm transition ${
                    activeTab === 'whatsapp'
                      ? 'text-green-600 border-b-2 border-green-600 bg-green-50'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <FaWhatsapp className="text-[10px] sm:text-sm" /> WhatsApp
                </button>
              </div>

              <div className="p-3 sm:p-6">
                {activeTab === 'ticket' && (
                  <form onSubmit={handleTicketSubmit} className="space-y-3 sm:space-y-4">
                    <input
                      type="email"
                      name="email"
                      placeholder="Your email *"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="w-full p-2 sm:p-3 border rounded-lg sm:text-sm text-base md:text-xs"
                    />
                    <input
                      type="text"
                      name="subject"
                      placeholder="Subject *"
                      value={formData.subject}
                      onChange={handleInputChange}
                      required
                      className="w-full p-2 sm:p-3 border rounded-lg sm:text-sm text-base md:text-xs"
                    />
                    <textarea
                      name="message"
                      rows="3"
                      placeholder="Message *"
                      value={formData.message}
                      onChange={handleInputChange}
                      required
                      className="w-full p-2 sm:p-3 border rounded-lg sm:text-sm text-base md:text-xs"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 sm:py-2.5 rounded-lg flex items-center justify-center gap-2 disabled:opacity-70 text-sm md:text-xs sm:text-sm"
                    >
                      {isSubmitting ? <FaSpinner className="animate-spin" /> : <FaPaperPlane />}
                      {isSubmitting ? 'Sending...' : 'Send Ticket'}
                    </button>
                  </form>
                )}

                {activeTab === 'whatsapp' && (
                  <div className="text-center py-4 sm:py-6">
                    <FaWhatsapp className="text-4xl sm:text-5xl text-green-500 mx-auto mb-2" />
                    <h3 className="text-sm sm:text-lg font-bold">Chat on WhatsApp</h3>
                    <p className="text-gray-600 text-sm md:text-xs sm:text-sm mt-1 mb-3">Quick replies, real people.</p>
                    <a
                      href="https://wa.me/234720040449?text=Hello%20I%20need%20help"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-green-500 hover:bg-green-600 text-white px-5 sm:px-6 py-2 rounded-lg font-semibold inline-flex items-center gap-2 text-sm md:text-xs sm:text-sm"
                    >
                      <FaWhatsapp /> Start Chat
                    </a>
                    <div className="mt-2">
                      <a href="tel:+234720040449" className="text-blue-600 hover:underline text-[10px] sm:text-xs">
                        📞 Call support
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── QUICK HELP CARDS – REMOVED ── */}
          {/* The 2x2 grid at the bottom is gone */}

        </main>
        <Footer />
      </div>
      <LiveChatModal isOpen={isChatModalOpen} onClose={() => setIsChatModalOpen(false)} />
      <style jsx>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up { animation: fadeInUp 0.2s ease-out; }
        .delay-100 { animation-delay: 100ms; }
        .delay-200 { animation-delay: 200ms; }
      `}</style>
    </>
  );
};

export default Support;