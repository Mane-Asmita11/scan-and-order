import { useState } from "react";
import { postPublic, setToken } from "./api.js";

const fieldStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  marginBottom: 10,
};

function AuthForm({ mode }) {
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    try {
      const data = await postPublic(isSignup ? "/auth/signup" : "/auth/login", {
        name,
        email,
        password,
      });
      setToken(data.token);
      window.location.href = "/dashboard";
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div>
      <h1>{isSignup ? "Create your account" : "Log in"}</h1>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {isSignup && (
          <input
            style={fieldStyle}
            placeholder="Your name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <input
          style={fieldStyle}
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          style={fieldStyle}
          type="password"
          placeholder="Password (at least 6 characters)"
          autoComplete={isSignup ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit">{isSignup ? "Create account" : "Log in"}</button>
        {error && <div style={{ color: "#b91c1c", marginTop: 10 }}>{error}</div>}
      </form>
      <div>
        {isSignup ? (
          <a href="/login">Already have an account? Log in</a>
        ) : (
          <a href="/signup">New here? Create an account</a>
        )}
      </div>
      <div style={{ marginTop: 8 }}>
        <a href="/">Back to home</a>
      </div>
    </div>
  );
}

export function Signup() {
  return <AuthForm mode="signup" />;
}

export function Login() {
  return <AuthForm mode="login" />;
}