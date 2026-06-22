import type { Task } from "shared";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string;
};

type ApiResponse<T> = { data: T };

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.token) {
    headers["Authorization"] = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: "An unexpected error occurred",
    }));
    throw new Error(error.message ?? `HTTP ${response.status}`);
  }

  const json = await response.json();
  return (json as ApiResponse<T>).data ?? json;
}

interface AuthResult {
  user: { id: string; email: string; name: string };
  token: string;
}

interface TaskListResult {
  tasks: Task[];
  nextCursor: string | null;
}

export const api = {
  login: (email: string, password: string) =>
    request<AuthResult>("/auth/login", {
      method: "POST",
      body: { email, password },
    }),

  register: (email: string, password: string, name: string) =>
    request<AuthResult>("/auth/register", {
      method: "POST",
      body: { email, password, name },
    }),

  getTasks: (token: string) =>
    request<TaskListResult>("/tasks", { token }),

  getTask: (id: string, token: string) =>
    request<Task>(`/tasks/${id}`, { token }),

  createTask: (data: { title: string; description?: string }, token: string) =>
    request<Task>("/tasks", { method: "POST", body: data, token }),

  updateTask: (id: string, data: Partial<Task>, token: string) =>
    request<Task>(`/tasks/${id}`, { method: "PUT", body: data, token }),

  deleteTask: (id: string, token: string) =>
    request<void>(`/tasks/${id}`, { method: "DELETE", token }),
};
