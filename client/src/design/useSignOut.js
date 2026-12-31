import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider.jsx";
import { authenticatedClient } from "../helpers/api.js";
import { useToast } from "./Toast.jsx";

export function useSignOut() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  return async function signOut() {
    try {
      await authenticatedClient({ endpoint: "/accounts/sign-out" });
    } catch {
      // Clear the client session even if the revoke request fails; the next
      // /accounts/me check settles the real state.
    }
    setUser(null);
    toast("Signed out.");
    navigate("/login");
  };
}
