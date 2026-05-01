export type UserKey = "main";

export function getUserKey(): UserKey {
  return "main";
}

export function getAppAccessCode(): string {
  const value = process.env.APP_ACCESS_CODE;
  if (!value) {
    throw new Error("Missing env var: APP_ACCESS_CODE");
  }
  return value;
}
