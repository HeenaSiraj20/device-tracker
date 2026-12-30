
import { useState } from "react";
import api from "./api";

function Login({ onLogin }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (event) => {
        event.preventDefault();

        setError("");
        setLoading(true);

        try {
            const response = await api.post("/auth/login", {
                email: email.trim(),
                password
            });

            const { token, user } = response.data;

            localStorage.setItem("deviceTrackerToken", token);
            localStorage.setItem(
                "deviceTrackerUser",
                JSON.stringify(user)
            );

            onLogin(user);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to log in. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">

                <div className="login-brand">
                    <h1>Device<span>Track</span></h1>
                    <p>DEVICE MANAGEMENT SYSTEM</p>
                </div>

                <div className="login-heading">
                    <h2>Welcome Back</h2>
                    <p>Sign in to access your administrator dashboard.</p>
                </div>

                {error && (
                    <div className="error" role="alert">
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin}>

                    <label>
                        Email Address
                        <input
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="Enter your email"
                            required
                        />
                    </label>

                    <label>
                        Password
                        <input
                            type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="Enter your password"
                            required
                        />
                    </label>

                    <button type="submit" disabled={loading}>
                        {loading ? "Signing in..." : "Sign In"}
                    </button>

                </form>

                <p className="login-footer">
                    Secure Administrator Access
                </p>

            </div>
        </div>
    );
}

export default Login;
