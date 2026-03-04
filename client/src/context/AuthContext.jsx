import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [username, setUsername] = useState(() => localStorage.getItem("username"));
    const [email, setEmail] = useState(() => localStorage.getItem("email"));
    const [role, setRole] = useState(() => localStorage.getItem("role"));

    const login = (username, role, email, theme) => {
        setUsername(username);
        setRole(role);
        setEmail(email);
        localStorage.setItem("username", username);
        localStorage.setItem("role", role);
        localStorage.setItem("email", email);
        if (theme) localStorage.setItem("user_personal_theme", theme);
    };

    const logout = () => {
        setUsername(null);
        setRole(null);
        setEmail(null);
        localStorage.removeItem("username");
        localStorage.removeItem("role");
        localStorage.removeItem("email");
        localStorage.removeItem("user_personal_theme");
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
    };

    return (
        <AuthContext.Provider value={{ username, role, email, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}