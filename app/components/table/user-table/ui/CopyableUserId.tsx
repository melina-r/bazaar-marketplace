'use client'

import { useState } from 'react'

import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import { useTranslations } from '@/app/i18n/use-translations'

export type CopyableUserIdProps = {
  userId: string
}

/** Muestra el `userId` (Firebase UID) en monospace con botón para copiar al portapapeles. */
export function CopyableUserId({ userId }: CopyableUserIdProps) {
  const { t } = useTranslations()
  const [copied, setCopied] = useState(false)

  if (!userId) {
    return (
      <Typography variant="body2" color="text.secondary" aria-label={t('users.table.copyId.empty')}>
        —
      </Typography>
    )
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(userId)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Sin permiso de portapapeles (o contexto inseguro): se ignora silenciosamente.
    }
  }

  return (
    <Stack direction="row" spacing={0.5} alignItems="center" sx={{ minWidth: 0 }}>
      <Typography
        variant="body2"
        sx={{
          fontFamily: 'monospace',
          fontSize: '0.78rem',
          color: 'text.secondary',
          wordBreak: 'break-all',
        }}
      >
        {userId}
      </Typography>
      <Tooltip title={copied ? t('users.table.copyId.copied') : t('users.table.copyId.label')}>
        <IconButton
          type="button"
          size="small"
          onClick={handleCopy}
          aria-label={t('users.table.copyId.aria', { id: userId })}
          sx={{ flexShrink: 0 }}
        >
          {copied ? (
            <CheckRoundedIcon fontSize="inherit" color="success" />
          ) : (
            <ContentCopyRoundedIcon fontSize="inherit" />
          )}
        </IconButton>
      </Tooltip>
    </Stack>
  )
}
