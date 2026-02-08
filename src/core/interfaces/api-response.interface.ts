export interface ApiResponse<T> {
  data?: T | null;
  message: string | null;
  path: string;
  statusCode: number;
}
