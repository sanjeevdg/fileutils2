
import { createTheme } from "@mui/material/styles";

export const getAppTheme = (mode) => {

    return createTheme({

        palette: {
            mode,

            primary: {
                main: "#1976d2"
            },

            secondary: {
                main: "#9c27b0"
            },

            background: {
                default: mode === "light" ? "#f5f6fa" : "#121212",
                paper: mode === "light" ? "#ffffff" : "#1e1e1e"
            },

            text: {
                primary: mode === "light" ? "#212121" : "#ffffff",
                secondary: mode === "light" ? "#666666" : "#bdbdbd"
            }
        },

        shape: {
            borderRadius: 8
        },

        components: {

            MuiCssBaseline: {
                styleOverrides: {
                    body: {
                        transition: "background-color 0.2s ease, color 0.2s ease"
                    }
                }
            },

            MuiPaper: {
                styleOverrides: {
                    root: {
                        transition: "background-color 0.2s ease"
                    }
                }
            }

        }

    });

};

