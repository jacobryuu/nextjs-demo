"use client";

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";

export function useSocket(token: string | null, onTasksChanged: () => void) {
  const cbRef = useRef(onTasksChanged);
  cbRef.current = onTasksChanged;

  useEffect(() => {
    if (!token) return;

    const socket: Socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket"],
    });

    socket.on("tasks:changed", () => cbRef.current());

    return () => {
      socket.disconnect();
    };
  }, [token]);
}
