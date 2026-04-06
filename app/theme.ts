import { createTheme } from "@mui/material/styles";

/**
 * Tema base Material Design (Material UI).
 * Ajustes de marca: paleta, tipografía y componentes defaultProps/sx en ADR o doc de diseño.
 */
const theme = createTheme({
  palette: {
    mode: "light",
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
});

export default theme;
