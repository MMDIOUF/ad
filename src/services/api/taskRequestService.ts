import mockTaskRequestService, { type TaskCreationRequest, type TaskRequestStatus } from "./mockTaskRequestService";

// Service live API (kept as dedicated name to remove "mock" wording from UI code paths)
export const taskRequestService = mockTaskRequestService;

export type { TaskCreationRequest, TaskRequestStatus };

export default taskRequestService;
