import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

export default function DashboardPage() {
  return (
    <Stack spacing={1} sx={{ pt: 1 }}>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 800 }}>
        Panel
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Elegí una sección en la barra lateral para continuar.
      </Typography>
    </Stack>
  )
}
