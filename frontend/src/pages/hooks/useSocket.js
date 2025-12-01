// frontend/src/hooks/useSocket.js
import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

let socketSingleton = null;

export default function useSocket() {
  const socketRef = useRef(null);

  useEffect(() => {
    if (!socketSingleton) {
      const token = localStorage.getItem('token');
      socketSingleton = io(process.env.REACT_APP_API_URL || 'http://localhost:5000', {
        auth: { token },
        transports: ['websocket']
      });
      // optional: listeners to monitor connection
      socketSingleton.on('connect', () => console.log('socket connected', socketSingleton.id));
      socketSingleton.on('connect_error', (err) => console.warn('socket connect_error', err.message));
    }
    socketRef.current = socketSingleton;

    return () => {
      // do not fully disconnect here to keep singleton across components;
      // components should not disconnect the shared socket unless you want to tear it down.
      socketRef.current = null;
    };
  }, []);

  return socketRef;
}
