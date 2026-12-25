import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Login() {
  const [form, setForm] = useState({ user_name: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // lets the browser store the session cookie
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Login failed");
        return;
      }
      navigate("/records");
    } catch {
      setError("Could not reach the server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-green-50">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm flex flex-col gap-4 bg-white border-4 border-green-600 rounded-2xl shadow-2xl p-6"
      >
        <h1 className="text-3xl font-extrabold text-center text-green-700">
          Login
        </h1>

        <input
          className="border-2 border-green-600 rounded-lg p-2 w-full focus:outline-none focus:ring-2 focus:ring-green-400"
          type="text"
          name="user_name"
          placeholder="Username"
          value={form.user_name}
          onChange={handleChange}
          required
        />
        <input
          className="border-2 border-green-600 rounded-lg p-2 w-full focus:outline-none focus:ring-2 focus:ring-green-400"
          type="password"
          name="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
          required
        />

        {error && <p>{error}</p>}

        <button
          type="submit"
          className="bg-green-600 text-white font-semibold p-2 w-full rounded-lg shadow-lg hover:bg-green-700 hover:shadow-xl active:scale-95 transition disabled:opacity-60"
          disabled={loading}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="text-center">
          You don't have an account? then kindly
          <Link
            to="/register"
            className="underline text-green-700 font-semibold"
          >
            Register
          </Link>
        </p>
      </form>
    </div>
  );
}
