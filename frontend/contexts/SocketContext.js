import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);

  const { getToken, isSignedIn } = require('@clerk/nextjs').useAuth();

  useEffect(() => {
    let newSocket = null;

    const initSocket = async () => {
      let authObj = {};
      if (isSignedIn) {
        const token = await getToken();
        if (token) authObj = { token };
      }

      newSocket = io(process.env.NEXT_PUBLIC_API_URL, {
        withCredentials: true,
        transports: ['websocket'],
        auth: authObj,
      });
      setSocket(newSocket);
    };

    initSocket();
    return () => {
      if (newSocket) newSocket.close();
    };
  }, [isSignedIn, getToken]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};