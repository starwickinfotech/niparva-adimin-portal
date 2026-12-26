
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "../features/auth/pages/Login";
import ProtectedRoute from "./ProtectedRoute";

import SuperAdminDashboard from "../features/dashboard/pages/SuperAdminDashboard";
import AdminDashboard from "../features/dashboard/pages/AdminDashboard";

import AdminList from "../features/admin-management/pages/AdminList";

import RoleList from "../features/roles-permissions/pages/RoleList";
import RolePermissions from "../features/roles-permissions/pages/RolePermissions";

import CategoryList from "../features/categories/pages/CategoryList";
import BrandList from "../features/brands/pages/BrandList";

import InventoryList from "../features/inventory/pages/InventoryList";

import ProductList from "../features/products/pages/ProductList";
import ProductCreate from "../features/products/pages/ProductCreate";
import ProductDetails from "../features/products/pages/ProductDetails";

import { useAuth } from "../context/AuthContext";

function Unauthorized() {
    return <h1>403 - Unauthorized Access</h1>;
}

function HomeRedirect() {
    const { user, roles, loading } = useAuth();

    if (loading) return <p>Loading...</p>;

    if (!user) return <Navigate to="/login" replace />;

    if (roles.some((role) => role.code === "SUPER_ADMIN")) {
        return <Navigate to="/super-admin/dashboard" replace />;
    }

    if (roles.some((role) => role.code === "ADMIN")) {
        return <Navigate to="/admin/dashboard" replace />;
    }

    return <Navigate to="/unauthorized" replace />;
}

export default function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>

                {/* Public Routes */}
                <Route path="/" element={<HomeRedirect />} />

                <Route
                    path="/login"
                    element={<Login />}
                />

                <Route
                    path="/unauthorized"
                    element={<Unauthorized />}
                />

                {/* Super Admin Routes */}
                <Route
                    element={
                        <ProtectedRoute
                            allowedRoles={["SUPER_ADMIN"]}
                        />
                    }
                >
                    <Route
                        path="/super-admin/dashboard"
                        element={<SuperAdminDashboard />}
                    />

                    {/* Admin Management */}
                    <Route
                        path="/admins"
                        element={<AdminList />}
                    />

                    {/* Roles & Permissions */}
                    <Route
                        path="/roles-permissions"
                        element={<RoleList />}
                    />

                    <Route
                        path="/roles-permissions/:id"
                        element={<RolePermissions />}
                    />

                    {/* Category Management */}
                    <Route
                        path="/categories"
                        element={<CategoryList />}
                    />

                    {/* Brand Management */}
                    <Route
                        path="/brands"
                        element={<BrandList />}
                    />
                </Route>

                {/* Admin + Super Admin Shared Routes */}
                <Route
                    element={
                        <ProtectedRoute
                            allowedRoles={["SUPER_ADMIN", "ADMIN"]}
                        />
                    }
                >
                    {/* Admin Dashboard */}
                    <Route
                        path="/admin/dashboard"
                        element={<AdminDashboard />}
                    />

                    {/* Product Management */}
                    <Route
                        path="/admin/products"
                        element={<ProductList />}
                    />

                    <Route
                        path="/admin/products/create"
                        element={<ProductCreate />}
                    />

                    <Route
                        path="/admin/products/:id"
                        element={<ProductDetails />}
                    />

                    {/* Inventory Management */}
                    <Route
                        path="/inventory"
                        element={<InventoryList />}
                    />
                </Route>

                {/* Unknown Routes */}
                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>
        </BrowserRouter>
    );
}
