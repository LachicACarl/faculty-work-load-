import { useEffect, useState } from "react";
import { createBrowserRouter, Navigate } from "react-router";
import Login from "../pages/Login";
import Layout from "./Layout";
import Dashboard from "../pages/Dashboard";
import FacultyPage from "../pages/Faculty";
import ScenarioBuilder from "../pages/ScenarioBuilder";
import AllocationReview from "../pages/AllocationReview";
<<<<<<< HEAD
import { getCurrentUser } from "../services/api";

function ProtectedLayout() {
  const [status, setStatus] = useState<"loading" | "authenticated" | "unauthenticated">("loading");

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then(() => {
        if (active) setStatus("authenticated");
      })
      .catch(() => {
        if (active) setStatus("unauthenticated");
      });

    return () => {
      active = false;
    };
  }, []);

  if (status === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-600">Verifying administrator session...</p>
      </main>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/" replace />;
  }

  return <Layout />;
}
=======
import Curriculum from "../pages/Curriculum";
>>>>>>> origin/main

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Login,
  },
  {
    path: "/dashboard",
    Component: ProtectedLayout,
    children: [
      { index: true, Component: Dashboard },
      { path: "faculty", Component: FacultyPage },
      { path: "curriculum", Component: Curriculum },
      { path: "scenario-builder", Component: ScenarioBuilder },
      { path: "allocation-review", Component: AllocationReview },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);
