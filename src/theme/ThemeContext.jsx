

import React, {
    createContext,
    useContext,
    useState,
    useMemo
} from "react";

import { ThemeProvider, CssBaseline } from "@mui/material";

import { getAppTheme } from "./theme";

const ThemeContext = createContext(null);

export function AppThemeProvider({ children }) {

    const [mode, setMode] = useState(() => {
        return localStorage.getItem("appTheme") || "light";
    });

    const toggleTheme = () => {

        setMode(prev => {
            const next = prev === "light" ? "dark" : "light";

            localStorage.setItem("appTheme", next);

            return next;
        });

    };

    const theme = useMemo(
        () => getAppTheme(mode),
        [mode]
    );

    const contextValue = useMemo(() => ({
        mode,
        toggleTheme,
        setMode
    }), [mode]);

    return (
        <ThemeContext.Provider value={contextValue}>

            <ThemeProvider theme={theme}>

                <CssBaseline />

                {children}

            </ThemeProvider>

        </ThemeContext.Provider>
    );

}

export function useAppTheme() {

    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error(
            "useAppTheme must be used inside AppThemeProvider"
        );
    }

    return context;

}
