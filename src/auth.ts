export type User = {
  userId: number;
  usedEmail: string;
};

export function login(user: User) {
  localStorage.setItem("logged-in-user", JSON.stringify(user));
  location.replace("/");
}

const user = (() => {
  const data = JSON.parse(localStorage.getItem("logged-in-user") ?? "null");
  if (typeof data?.userId === "number") {
    return data as User;
  }
  return null;
})();
export function getUser() {
  return user;
}

export function getAuthHeaders(): HeadersInit {
  return { BRIDJ_USER_ID: getUser()?.userId?.toString() ?? "" };
}
