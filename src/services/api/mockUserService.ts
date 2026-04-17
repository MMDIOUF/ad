// AUDIT: mockUserService délègue directement à apiClient (vrais endpoints REST).
// Il ne contient PAS de données hardcodées. Statut: OK — branché sur le vrai service backend.
import apiClient from "./config";
import type { User, CreateUserData, UpdateUserData } from "./userService";

export const mockUserService = {
  getUsers(): Promise<User[]> {
    return apiClient<User[]>("/users");
  },
  getUserById(userId: string): Promise<User> {
    return apiClient<User>(`/users/${userId}`);
  },
  createUser(userData: CreateUserData): Promise<User> {
    return apiClient<User>("/users", { method: "POST", body: userData });
  },
  updateUser(userId: string, userData: UpdateUserData): Promise<User> {
    return apiClient<User>(`/users/${userId}`, { method: "PUT", body: userData });
  },
  deleteUser(userId: string): Promise<void> {
    return apiClient<void>(`/users/${userId}`, { method: "DELETE" });
  },
  updateUserStatus(userId: string, status: "active" | "inactive"): Promise<User> {
    return apiClient<User>(`/users/${userId}/status`, { method: "PATCH", body: { status } });
  },
  changeUserRole(userId: string, newRole: string): Promise<User> {
    return apiClient<User>(`/users/${userId}/role`, { method: "PATCH", body: { role: newRole } });
  },
  searchUsers(query: string): Promise<User[]> {
    return apiClient<User[]>(`/users/search?q=${encodeURIComponent(query)}`);
  },
  getUsersByRole(role: string): Promise<User[]> {
    return apiClient<User[]>(`/users/role/${encodeURIComponent(role)}`);
  },
};

export default mockUserService;
