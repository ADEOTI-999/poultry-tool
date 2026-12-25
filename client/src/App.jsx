import { Routes, Route, Navigate } from "react-router-dom";
import Register from "./components/register";
import Login from "./components/login";
import Layout from "./components/layout";
import Records from "./components/records";
import Invoice from "./components/invoice";
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/register" replace />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/records" element={<Records />} />
        <Route path="/invoice" element={<Invoice />} />
      </Route>
    </Routes>
  );
}
