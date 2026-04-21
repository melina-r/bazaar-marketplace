import Box from '@mui/material/Box'

import { DashboardHeader } from '@/app/components/DashboardHeader'

export default function Home() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box sx={{ maxWidth: 1200, mx: 'auto', pt: 2 }}>
        <DashboardHeader />
      </Box>
    </Box>
  )
}
