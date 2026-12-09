
import {
    Routes,
    Route,
    useLocation,
    matchPath,
} from "react-router-dom";

import Home from "./pages/Home";
import FileReaderPage from "./pages/FileReaderPage";
import About from "./pages/About";
import Settings from "./pages/Settings";
import UserFormRenderer from './pages/UserFormRenderer';
import Dashboard from './pages/Dashboard';
import LoginRenderer from './pages/LoginRenderer';
import TestPicker from './pages/TestPicker';
import PasswordPage from './pages/PasswordPage';
import Designer from './designer/Designer';
import ProtectedRoute from "./components/ProtectedRoute";
import FigmaImport from "./pages/FigmaImport";
import MitExpandableDataGrid from './components/MitExpandableDataGrid';
import TwoLevelExpandableDataGrid from './pages/TwoLevelExpandableDataGrid';

import GlobalGroupDiscountLayout
    from "./components/globalgroupdiscount/GlobalGroupDiscountLayout";

import routeConfig from "./config/routeConfig";

import { AppThemeProvider } from "./theme/ThemeContext";

import "./App.css";


function AppContent() {

    const location = useLocation();

    const currentRoute = routeConfig.find(route =>
        matchPath(
            {
                path: route.path,
                end: true,
            },
            location.pathname
        )
    );

    const layout = currentRoute?.layout ?? "none";

    const showAdminLayout = layout === "admin";

    return (

        <div className="app">

            <div className="body">

                <main className="content">

                    <Routes>

                        <Route path="/" element={<Home />} />

                        <Route path="/file-reader" element={<FileReaderPage />} />

                        <Route path="/about" element={<About />} />

                        <Route
                            path="/designer/:name"
                            element={
                                <ProtectedRoute>
                                    <Designer />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/designer"
                            element={<Designer />}
                        />

                        <Route
                            path="/dashboard/:name"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/figma-import"
                            element={
                                <ProtectedRoute>
                                    <FigmaImport />
                                </ProtectedRoute>
                            }
                        />
                        <Route path="/testpicker" element={<TestPicker />} />

                        <Route
                            path="/userformrenderer"
                            element={<UserFormRenderer />}
                        />

                        <Route
                            path="/change-password"
                            element={<PasswordPage />}
                        />

                        <Route
                            path="/dashboard"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/loginrenderer"
                            element={<LoginRenderer />}
                        />

                        <Route path="/settings" element={<Settings />} />

                        <Route
                            path="/customgrid"
                            element={<MitExpandableDataGrid />}
                        />

                        <Route
                            path="/customgrid2"
                            element={<TwoLevelExpandableDataGrid />}
                        />

                        <Route
                            path="/apply-discount"
                            element={
                                <ProtectedRoute>
                                    <GlobalGroupDiscountLayout />
                                </ProtectedRoute>
                            }
                        />

                    </Routes>

                </main>

            </div>

        </div>

    );

}


export default function App() {

    return (

        <AppThemeProvider>

            <AppContent />

        </AppThemeProvider>

    );

}
