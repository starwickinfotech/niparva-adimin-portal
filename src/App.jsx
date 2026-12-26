import AppProviders from "./app/AppProviders";
import { AuthProvider } from "./context/AuthContext";
import AppRoutes from "./routes/AppRoutes";


export default function App() {
  return (
    <AppProviders>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </AppProviders>
  );
}