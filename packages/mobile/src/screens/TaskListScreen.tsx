import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../services/api";
import { useSocket } from "../services/socket";
import { TaskStatus, type Task } from "shared";

export function TaskListScreen() {
  const { user, token, logout } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    if (!token) return;
    try {
      const result = await api.getTasks(token);
      setTasks(result.tasks);
    } catch (err: any) {
      Alert.alert("Error", err.message ?? "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useSocket(token, fetchTasks);

  async function addTask() {
    if (!newTitle.trim() || !token) return;
    try {
      const task = await api.createTask({ title: newTitle.trim() }, token);
      setTasks((prev) => [task, ...prev]);
      setNewTitle("");
    } catch (err: any) {
      Alert.alert("Error", err.message ?? "Failed to create task");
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
    try {
      const updated = await api.updateTask(task.id, { status: nextStatus }, token);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (err: any) {
      Alert.alert("Error", err.message ?? "Failed to update task");
    }
  }

  async function deleteTask(id: string) {
    if (!token) return;
    try {
      await api.deleteTask(id, token);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err: any) {
      Alert.alert("Error", err.message ?? "Failed to delete task");
    }
  }

  const statusColor: Record<string, string> = {
    TODO: "#ff9800",
    IN_PROGRESS: "#2196f3",
    DONE: "#4caf50",
  };

  function renderTask({ item }: { item: Task }) {
    return (
      <View style={styles.taskItem}>
        <TouchableOpacity
          style={[
            styles.checkbox,
            item.status === "DONE" && styles.checkboxDone,
          ]}
          onPress={() => toggleStatus(item)}
        />
        <View style={styles.taskContent}>
          <Text
            style={[
              styles.taskTitle,
              item.status === "DONE" && styles.taskDone,
            ]}
          >
            {item.title}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: statusColor[item.status] }]}>
          <Text style={styles.badgeText}>{item.status.replace("_", " ")}</Text>
        </View>
        <TouchableOpacity onPress={() => deleteTask(item.id)}>
          <Text style={styles.deleteBtn}>×</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name}</Text>
          <Text style={styles.subtitle}>Your tasks</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="New task..."
          value={newTitle}
          onChangeText={setNewTitle}
          onSubmitEditing={addTask}
        />
        <TouchableOpacity style={styles.addBtn} onPress={addTask}>
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 40 }} />
      ) : tasks.length === 0 ? (
        <Text style={styles.empty}>No tasks yet. Create one above.</Text>
      ) : (
        <FlatList
          data={tasks}
          renderItem={renderTask}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5", paddingHorizontal: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 20,
  },
  greeting: { fontSize: 22, fontWeight: "700" },
  subtitle: { fontSize: 14, color: "#666", marginTop: 2 },
  logoutBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "#e0e0e0",
    borderRadius: 8,
  },
  logoutText: { fontSize: 14, color: "#333" },
  inputRow: { flexDirection: "row", gap: 8, marginBottom: 20 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: "white",
  },
  addBtn: {
    backgroundColor: "#0070f3",
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: "center",
  },
  addBtnText: { color: "white", fontWeight: "600", fontSize: 16 },
  empty: { textAlign: "center", color: "#999", marginTop: 40 },
  taskItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#ccc",
  },
  checkboxDone: { backgroundColor: "#4caf50", borderColor: "#4caf50" },
  taskContent: { flex: 1 },
  taskTitle: { fontSize: 16, fontWeight: "500" },
  taskDone: { textDecorationLine: "line-through", color: "#999" },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  badgeText: { color: "white", fontSize: 11, fontWeight: "600" },
  deleteBtn: { fontSize: 22, color: "#e53935", paddingLeft: 4 },
});
