import React from 'react';
import { MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const Inbox = () => {
  const messages = [
    { id: 1, sender: 'Support', avatar: 'S', subject: 'Order shipped', preview: 'Your order #12345 has been shipped...', date: new Date(2025, 2, 15), read: false },
    { id: 2, sender: 'John Doe', avatar: 'JD', subject: 'Product question', preview: 'Hi, I have a question regarding...', date: new Date(2025, 2, 14), read: true },
    { id: 3, sender: 'Promotions', avatar: 'P', subject: 'Special offer!', preview: 'Get 20% off on your next order...', date: new Date(2025, 2, 12), read: true },
  ];

  return (
    <div className="max-w-3xl mx-auto px-2 md:px-1 py-1.5 md:py-1 sm:px-3 sm:py-2">
      <Card className="shadow-sm border-gray-200 overflow-hidden">
        {/* ── header – ultra minimal ── */}
        <div className="flex items-center justify-between px-3 py-1.5 md:py-1.5 bg-gray-50/60 border-b border-gray-100">
          <div className="flex items-center gap-1.5">
            <MessageSquare className="h-5 md:h-4 md:h-3.5 w-5 md:w-4 md:w-3.5 text-blue-600" />
            <span className="text-[10px] font-semibold text-gray-900">Inbox</span>
          </div>
          <span className="text-[8px] text-gray-400 bg-gray-100 px-2 md:px-1.5 py-0.5 rounded-full">{messages.length}</span>
        </div>

        <CardContent className="p-0">
          {messages.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex items-center gap-2 px-3 py-2 transition hover:bg-gray-50 ${!msg.read ? 'bg-blue-50/30' : ''}`}>
                  {/* avatar – tiny */}
                  <Avatar className="h-8 w-8 border border-gray-200 shrink-0">
                    <AvatarFallback className={`text-[10px] font-medium ${!msg.read ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                      {msg.avatar}
                    </AvatarFallback>
                  </Avatar>
                  {/* content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10px] truncate ${!msg.read ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                        {msg.sender}
                      </span>
                      <span className={`text-[8px] whitespace-nowrap ${!msg.read ? 'font-medium text-blue-600' : 'text-gray-400'}`}>
                        {format(msg.date, 'MMM dd')}
                      </span>
                    </div>
                    <h4 className={`text-[9px] truncate ${!msg.read ? 'font-semibold text-gray-800' : 'font-medium text-gray-600'}`}>
                      {msg.subject}
                    </h4>
                    <p className="text-[8px] text-gray-400 truncate">{msg.preview}</p>
                  </div>
                  {/* unread dot */}
                  {!msg.read && <span className="w-1.5 h-1.5 bg-blue-600 rounded-full shrink-0" />}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <MessageSquare className="h-6 w-6 mx-auto mb-1 text-gray-300" />
              <p className="text-[10px] text-gray-500">No messages yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Inbox;