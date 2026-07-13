import React from 'react';
import { MessageSquare } from 'lucide-react';
import { format } from 'date-fns';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const Inbox = () => {
  // Sample messages (static placeholder – replace with real data later)
  const messages = [
    {
      id: 1,
      sender: 'Support Team',
      avatar: 'S',
      subject: 'Your order has been shipped',
      preview: 'Your order #12345 has been shipped and will arrive...',
      date: new Date(2025, 2, 15),
      read: false,
    },
    {
      id: 2,
      sender: 'John Doe',
      avatar: 'JD',
      subject: 'Question about your product',
      preview: 'Hi, I have a question regarding the item I purchased...',
      date: new Date(2025, 2, 14),
      read: true,
    },
    {
      id: 3,
      sender: 'Promotions',
      avatar: 'P',
      subject: 'Special offer just for you!',
      preview: 'Get 20% off on your next order. Limited time only...',
      date: new Date(2025, 2, 12),
      read: true,
    },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto md:mt-6 mb-10 px-2 sm:px-4">
      <Card className="shadow-sm border-gray-200">
        <CardHeader className="bg-gray-50/50 border-b border-gray-100 rounded-t-xl px-6 py-6 flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <MessageSquare className="h-6 w-6 text-blue-600" />
            <CardTitle className="text-2xl font-bold tracking-tight text-gray-900">Inbox</CardTitle>
          </div>
          <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-200">
            {messages.length} Messages
          </Badge>
        </CardHeader>

        <CardContent className="p-0">
          {messages.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-start gap-4 p-5 transition-colors cursor-pointer hover:bg-gray-50 ${
                    !message.read ? 'bg-blue-50/30' : ''
                  }`}
                >
                  <Avatar className="h-12 w-12 border border-gray-200">
                    <AvatarFallback className={!message.read ? 'bg-blue-600 text-white font-medium' : 'bg-gray-100 text-gray-600 font-medium'}>
                      {message.avatar}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 pt-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className={`truncate text-sm sm:text-base ${!message.read ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                        {message.sender}
                      </h3>
                      <span className={`text-xs whitespace-nowrap ${!message.read ? 'font-medium text-blue-600' : 'text-gray-400'}`}>
                        {format(message.date, 'MMM dd')}
                      </span>
                    </div>
                    <h4 className={`text-sm mb-0.5 truncate ${!message.read ? 'font-semibold text-gray-800' : 'font-medium text-gray-600'}`}>
                      {message.subject}
                    </h4>
                    <p className="text-sm text-gray-500 truncate">
                      {message.preview}
                    </p>
                  </div>
                  {!message.read && (
                    <div className="pt-2 pl-2">
                      <span className="block w-2.5 h-2.5 bg-blue-600 rounded-full shadow-sm" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 px-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-50 rounded-full mb-4">
                <MessageSquare size={32} className="text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No messages yet
              </h3>
              <p className="text-sm text-gray-500 max-w-sm mx-auto">
                When you receive messages from sellers or support, they&apos;ll appear here.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Inbox;