// src/hooks/useSocket.js
import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

let socketSingleton = null;

export default function useSocket() {
  const ref = useRef(null);

  useEffect(() => {
    if (!socketSingleton) {
      const token = localStorage.getItem('token');
      socketSingleton = io(process.env.REACT_APP_API_URL || 'http://localhost:5000', {
        auth: { token },
        transports: ['websocket'],
        autoConnect: true
      });

      socketSingleton.on('connect', () => {
        console.log('socket connected', socketSingleton.id);
      });
      socketSingleton.on('connect_error', (err) => {
        console.warn('socket connect_error', err.message);
      });
    }

    ref.current = socketSingleton;
    return () => {
      // keep singleton alive — just clear local ref
      ref.current = null;
    };
  }, []);

  return ref;
}
