import { io } from 'socket.io-client';
import { useRef, useEffect } from 'react';

let socketInstance = null; // singleton — only one socket for the whole app

export function useSocket() {
  const socketRef = useRef(null);

  useEffect(() => {
    if (!socketInstance) {
      const token = localStorage.getItem('token');
      socketInstance = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
        auth: { token }, // sent in handshake — server reads socket.handshake.auth.token
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        transports: ['websocket'], // skip long-polling fallback
      });

      socketInstance.on('connect_error', (err) => {
        console.error('Socket auth error:', err.message);
      });
    }
    socketRef.current = socketInstance;

    return () => {
      // Do NOT disconnect on component unmount — socket is a singleton.
      // Disconnect only on logout (handled in AuthContext).
    };
  }, []);

  return socketRef.current;
}

// Call this from AuthContext.logout() to properly clean up
export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

// Default export for backward compat with any import useSocket from '...' usage
export default useSocket;
