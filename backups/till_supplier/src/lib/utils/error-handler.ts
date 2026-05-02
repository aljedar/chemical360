/* eslint-disable @typescript-eslint/no-explicit-any */

export type ActionResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
};

/**
 * Standardized wrapper for server actions to ensure consistent error handling
 * and prevent unhandled exceptions from crashing the application.
 */
export async function safeAction<T>(
  action: () => Promise<T>,
  errorMessage = "An unexpected error occurred"
): Promise<ActionResponse<T>> {
  try {
    const data = await action();
    return {
      success: true,
      data,
    };
  } catch (error: any) {
    console.error("Server Action Error:", error);
    
    // Extract Prisma or other specific errors if needed
    let message = errorMessage;
    if (error.message && process.env.NODE_ENV === "development") {
      message = error.message;
    }

    return {
      success: false,
      error: message,
    };
  }
}
