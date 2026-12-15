import React, { useState } from 'react'
import { useTranslate } from 'react-admin'
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CircularProgress,
  Typography,
  makeStyles,
} from '@material-ui/core'
import PublishIcon from '@material-ui/icons/Publish'
import RestoreIcon from '@material-ui/icons/Restore'
import {
  ASSET_FALLBACKS,
  MAX_ASSET_BYTES,
  ASSET_TYPES,
  assetUrl,
  errorMessage,
} from './brandingCommon'

const useStyles = makeStyles((theme) => ({
  card: { display: 'flex', flexDirection: 'column' },
  cardBody: { flexGrow: 1 },
  preview: {
    height: 120,
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(1),
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: `1px dashed ${theme.palette.divider}`,
    borderRadius: theme.shape.borderRadius,
    overflow: 'hidden',
  },
  previewImg: {
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: 'contain',
  },
}))

export const AssetCard = ({ slot, asset, onUpload, onReset }) => {
  const translate = useTranslate()
  const classes = useStyles()
  const [busy, setBusy] = useState(false)
  const fallback = ASSET_FALLBACKS[slot] || {}
  const label = translate(`siteconfig.branding.assets.${slot}`, {
    _: fallback.label || slot,
  })

  const handleFile = (e) => {
    const file = e.target.files && e.target.files[0]
    // Clear the input so picking the same file again still fires onChange
    e.target.value = ''
    if (!file) {
      return
    }
    setBusy(true)
    onUpload(slot, file).finally(() => setBusy(false))
  }

  const handleReset = () => {
    setBusy(true)
    onReset(slot).finally(() => setBusy(false))
  }

  return (
    <Card className={classes.card}>
      <CardContent className={classes.cardBody}>
        <Typography variant="subtitle1">{label}</Typography>
        <div className={classes.preview}>
          {asset ? (
            <img
              src={assetUrl(slot, asset)}
              alt={label}
              className={classes.previewImg}
            />
          ) : (
            <Typography variant="body2" color="textSecondary">
              {translate('siteconfig.branding.default')}
            </Typography>
          )}
        </div>
        <Typography variant="body2" color="textSecondary">
          {translate(`siteconfig.branding.assetHelp.${slot}`, {
            _: fallback.help || '',
          })}
        </Typography>
      </CardContent>
      <CardActions>
        <Button
          component="label"
          size="small"
          startIcon={<PublishIcon />}
          disabled={busy}
        >
          {translate('siteconfig.branding.upload')}
          <input
            type="file"
            hidden
            accept={ASSET_TYPES}
            onChange={handleFile}
          />
        </Button>
        {asset && (
          <Button
            size="small"
            color="secondary"
            startIcon={<RestoreIcon />}
            disabled={busy}
            onClick={handleReset}
          >
            {translate('siteconfig.branding.reset')}
          </Button>
        )}
        {busy && <CircularProgress size={20} />}
      </CardActions>
    </Card>
  )
}
