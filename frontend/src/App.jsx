import { Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Members from "./pages/Members";
import MemberDetail from "./pages/MemberDetail";

import { lazy } from "react";

const CheckIn = lazy(() => import("./pages/CheckIn"));
const Reports = lazy(() => import("./pages/Reports"));
const ProgramDetail = lazy(() => import("./pages/ProgramDetail"));

import Plans from "./pages/Plans";
import Users from "./pages/Users";
import Attendance from "./pages/Attendance";
import Coaching from "./pages/Coaching";
import Schedule from "./pages/Schedule";

export default function App() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="members" element={<Members />} />
                    <Route path="members/:id" element={<MemberDetail />} />
                    <Route path="attendance" element={<Attendance />} />
                    <Route path="coaching" element={<Coaching />} />
                    <Route
                        path="coaching/programs/:id"
                        element={<ProgramDetail />}
                    />
                    <Route path="schedule" element={<Schedule />} />

                    <Route
                        element={<ProtectedRoute roles={["admin", "staff"]} />}>
                        <Route path="check-in" element={<CheckIn />} />
                        <Route path="reports" element={<Reports />} />
                    </Route>

                    <Route element={<ProtectedRoute roles={["admin"]} />}>
                        <Route path="plans" element={<Plans />} />
                        <Route path="users" element={<Users />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                </Route>
            </Route>
        </Routes>
    );
}
