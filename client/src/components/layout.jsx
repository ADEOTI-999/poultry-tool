import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
const navClass = ({ isActive }) =>
  `px-4 py-2 rounded-lg font-semibold shadow-lg transition hover:shadow-xl ${
    isActive
      ? "bg-white text-green-700"
      : "bg-green-600 text-white hover:bg-green-500"
  }`;
export default function Layout() {
  const [batches, setBatches] = useState([]);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("/api/me", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Not logged in");
        return res.json();
      })
      .then(setUser)
      .catch(() => navigate("/layout", { replace: true }));
  }, [navigate]);

  const handleLogout = async () => {
    await fetch("/api/logout", { credentials: "include" });
    navigate("/login", { replace: true });
  };

  if (!user) return <p className="p-4 text-green-700">Loading...</p>;

  return (
    <div className="flex flex-col md:flex-row min-h-screen md:h-screen bg-white">
      {/* Sidebar: 30% of the screen width */}
      <aside className="w-full md:w-[30%] bg-green-700 text-white p-4 flex flex-wrap md:flex-col items-center md:items-stretch justify-between gap-3">
        <nav className="flex md:flex-col gap-2">
          <NavLink to="/records" className={navClass}>
            Records
          </NavLink>
          <NavLink to="/invoice" className={navClass}>
            Invoice
          </NavLink>
        </nav>
        <button
          onClick={handleLogout}
          className="bg-white text-green-700 font-semibold px-4 py-2 rounded-lg shadow-lg hover:bg-green-50 hover:shadow-xl active:scale-95 transition"
        >
          Logout
        </button>
      </aside>

      <div className="flex-1 md:w-[70%] flex flex-col min-h-0">
        <header className="md:h-1/4 bg-white border-b-4 border-green-600 shadow-md px-4 md:px-6 py-4 flex flex-col justify-center overflow-auto">
          <p className="text-3xl md:text-5xl font-extrabold text-green-700">
            {user.user_name}
          </p>
          <p className="text-gray-600">{user.email}</p>
          {batches.length > 0 && (
            <p className="text-sm text-green-800 mt-1">
              {batches
                .map(
                  (b) =>
                    `${"Batch "} ${b.batch_no}: ${b.original_birds} ${"Birds"}`,
                )
                .join(" || ")}
            </p>
          )}
        </header>
        <main className="flex-1 overflow-auto p-4 md:p-6 bg-white">
          <Outlet context={{ setBatches }} />
        </main>
      </div>
    </div>
  );
}
