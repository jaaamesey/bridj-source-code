import { onMount } from "solid-js";

export function LogoutScreen() {
  onMount(async () => {
    await fetch("https://bridj.link/api/logout", { method: "POST" }).catch(
      (e) => {
        console.error(e);
      },
    );
    localStorage.removeItem("logged-in-user");
    location.replace("/");
  });
  return <h3>Logging out...</h3>;
}
