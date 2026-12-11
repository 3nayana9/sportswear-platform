import { useContext } from "react";
import { AuthContext } from "../context/authContext";

// Any page can call useAuth() to get the user, login, logout, etc.
export function useAuth() {
  return useContext(AuthContext);
}