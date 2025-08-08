import { createTheme } from '@mui/material/styles'

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#00897b' }, // teal
    secondary: { main: '#ff7043' }, // deep orange
    background: { default: '#f5f7fb' }
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: { styleOverrides: { root: { textTransform: 'none', borderRadius: 10 } } },
  }
})

export default theme
