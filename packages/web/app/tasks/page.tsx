"use client";

import { useState, useEffect, FormEvent, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../lib/auth";
import { api } from "../../lib/api";
import { useSocket } from "../../lib/socket";
import { TaskStatus, type Task } from "shared";

export default function TasksPage() {
  const { user, token, isLoading, logout } = useAuth();
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoading && (!user || !token)) {
      router.replace("/login");
    }
  }, [user, token, isLoading, router]);

  const refreshTasks = useCallback(() => {
    if (token) {
      api.getTasks(token).then((res) => setTasks(res.tasks)).catch(console.error);
    }
  }, [token]);

  useEffect(() => {
    refreshTasks();
  }, [refreshTasks]);

  useSocket(token, refreshTasks);

  async function addTask(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !token) return;
    try {
      const task = await api.createTask({ title: title.trim() }, token);
      setTasks((prev) => [task, ...prev]);
      setTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    }
  }

  async function toggleStatus(task: Task) {
    if (!token) return;
    const nextStatus =
      task.status === TaskStatus.TODO
        ? TaskStatus.IN_PROGRESS
        : task.status === TaskStatus.IN_PROGRESS
        ? TaskStatus.DONE
        : TaskStatus.TODO;
    const updated = await api.updateTask(task.id, { status: nextStatus }, token);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
  }

  async function deleteTask(id: string) {
    if (!token) return;
    await api.deleteTask(id, token);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  const statusColor: Record<string, string> = {
    TODO: "#ff9800",
    IN_PROGRESS: "#2196f3",
    DONE: "#4caf50",
  };

  if (isLoading) return <div>Loading...</div>;
  if (!user) return null;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "2rem 1rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "2rem",
        }}
      >
        <h1 style={{ margin: 0 }}>Tasks</h1>
        <div>
          <span style={{ marginRight: "1rem" }}>{user.name}</span>
          <button
            onClick={() => {
              logout();
              router.push("/login");
            }}
            style={{
              padding: "6px 12px",
              background: "#e0e0e0",
              border: "none",
              borderRadius: 4,
              cursor: "pointer",
            }}
          >
            Logout
          </button>
        </div>
      </div>

      <form onSubmit={addTask} style={{ display: "flex", gap: 8, marginBottom: "1.5rem" }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New task..."
          style={{
            flex: 1,
            padding: 8,
            borderRadius: 4,
            border: "1px solid #ccc",
          }}
        />
        <button
          type="submit"
          style={{
            padding: "8px 16px",
            background: "#0070f3",
            color: "white",
            border: "none",
            borderRadius: 4,
            cursor: "pointer",
          }}
        >
          Add
        </button>
      </form>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {tasks.map((task) => (
        <div
          key={task.id}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 16px",
            marginBottom: 8,
            background: "#f9f9f9",
            borderRadius: 6,
          }}
        >
          <button
            onClick={() => toggleStatus(task)}
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              border: "2px solid #ccc",
              background: task.status === "DONE" ? "#4caf50" : "white",
              cursor: "pointer",
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontWeight: 500 }}>{task.title}</p>
            {task.description && (
              <p style={{ margin: "4px 0 0", color: "#666", fontSize: 14 }}>
                {task.description}
              </p>
            )}
          </div>
          <span
            style={{
              fontSize: 12,
              padding: "2px 8px",
              borderRadius: 12,
              color: "white",
              background: statusColor[task.status] ?? "#999",
            }}
          >
            {task.status}
          </span>
          <button
            onClick={() => deleteTask(task.id)}
            style={{
              background: "none",
              border: "none",
              color: "#e53935",
              cursor: "pointer",
              fontSize: 18,
            }}
          >
            ×
          </button>
        </div>
      ))}

      {tasks.length === 0 && (
        <p style={{ textAlign: "center", color: "#999", marginTop: "2rem" }}>
          No tasks yet. Create one above.
        </p>
      )}
    </div>
  );
}
