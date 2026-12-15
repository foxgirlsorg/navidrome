import React, { useEffect, useState } from 'react'
import { Title, useNotify, usePermissions, useTranslate } from 'react-admin'
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CircularProgress,
  TextField,
  Typography,
  makeStyles,
} from '@material-ui/core'
import PublishIcon from '@material-ui/icons/Publish'
import RestoreIcon from '@material-ui/icons/Restore'
import SaveIcon from '@material-ui/icons/Save'
// eslint-disable-next-line no-restricted-imports -- admin-only endpoints outside the data provider
import httpClient from '../dataProvider/httpClient'
import config from '../config'
import { baseUrl } from '../utils'

const SITECONFIG_URL = '/api/siteconfig'
const BRANDING_URL = '/api/siteconfig/branding'
const MAX_ASSET_BYTES = 8 * 1024 * 1024
const ASSET_TYPES = 'image/png,image/jpeg,image/webp,image/gif'
const ASSET_SLOTS = [
  'logo',
  'icon',
  'album_placeholder',
  'artist_placeholder',
  'login_background',
]
const TEXT_FIELDS = ['siteName', 'shortName', 'description']
const COLOR_FIELDS = ['themeColor', 'backgroundColor']
const FORM_FIELDS = [...TEXT_FIELDS, ...COLOR_FIELDS]
const HEX_COLOR = /^#[0-9a-f]{6}$/i

const useStyles = makeStyles((theme) => ({
  root: { marginTop: '1em', overflowX: 'hidden' },
  hint: { marginBottom: theme.spacing(2) },
  fields: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    alignItems: 'start',
    columnGap: theme.spacing(2),
  },
  wide: { gridColumn: '1 / -1' },
  colorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
  },
  colorInput: {
    width: 48,
    height: 40,
    padding: 0,
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    flexShrink: 0,
    marginTop: theme.spacing(0.5),
  },
  card: { display: 'flex', flexDirection: 'column' },
  cardBody: { flexGrow: 1 },
  toolbar: {
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(3),
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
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

const errorMessage = (e) => (e && e.body && e.body.error) || e.message

const textValues = (branding = {}) =>
  FORM_FIELDS.reduce(
    (values, field) => ({ ...values, [field]: branding[field] || '' }),
    {},
  )

const AssetCard = ({ slot, asset, onUpload, onReset }) => {
  const translate = useTranslate()
  const classes = useStyles()
  const [busy, setBusy] = useState(false)
  const label = translate(`siteconfig.branding.assets.${slot}`)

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
              src={baseUrl(
                `/app/branding/${slot}?v=${encodeURIComponent(asset.updatedAt)}`,
              )}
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
          {translate(`siteconfig.branding.assetHelp.${slot}`)}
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

const Branding = () => {
  const translate = useTranslate()
  const notify = useNotify()
  const classes = useStyles()
  const { permissions, loaded } = usePermissions()
  const isAdmin = permissions === 'admin'

  const [branding, setBranding] = useState(null)
  const [form, setForm] = useState(() => textValues())
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isAdmin) {
      return
    }
    setLoading(true)
    httpClient(SITECONFIG_URL)
      .then(({ json }) => {
        const data = (json && json.branding) || {}
        setBranding(data)
        setForm(textValues(data))
      })
      .catch((e) =>
        notify('siteconfig.branding.loadError', 'error', {
          error: errorMessage(e),
        }),
      )
      .finally(() => setLoading(false))
  }, [isAdmin, notify])

  if (loaded && !isAdmin) {
    return (
      <Card className={classes.root}>
        <CardContent>
          <Typography>{translate('siteconfig.branding.adminOnly')}</Typography>
        </CardContent>
      </Card>
    )
  }

  const setField = (field, value) =>
    setForm((values) => ({ ...values, [field]: value }))

  const handleSave = () => {
    setSaving(true)
    httpClient(BRANDING_URL, { method: 'PUT', body: JSON.stringify(form) })
      .then(({ json }) => {
        setBranding(json)
        setForm(textValues(json))
        notify('siteconfig.branding.saved', 'success')
      })
      .catch((e) =>
        notify('siteconfig.branding.saveError', 'error', {
          error: errorMessage(e),
        }),
      )
      .finally(() => setSaving(false))
  }

  const uploadAsset = (slot, file) => {
    if (file.size > MAX_ASSET_BYTES) {
      notify('siteconfig.branding.assetTooLarge', 'warning')
      return Promise.resolve()
    }
    const data = new FormData()
    data.append('file', file)
    return httpClient(`${BRANDING_URL}/asset/${slot}`, {
      method: 'POST',
      body: data,
    })
      .then(({ json }) => {
        setBranding(json)
        notify('siteconfig.branding.assetSaved', 'success')
      })
      .catch((e) =>
        notify('siteconfig.branding.assetError', 'error', {
          error: errorMessage(e),
        }),
      )
  }

  const resetAsset = (slot) =>
    httpClient(`${BRANDING_URL}/asset/${slot}`, { method: 'DELETE' })
      .then(({ json }) => {
        setBranding(json)
        notify('siteconfig.branding.assetReset', 'success')
      })
      .catch((e) =>
        notify('siteconfig.branding.assetError', 'error', {
          error: errorMessage(e),
        }),
      )

  return (
    <Card className={classes.root}>
      <Title
        title={config.siteName + ' - ' + translate('siteconfig.menu.branding')}
      />
      <CardContent>
        <Typography variant="h5">
          {translate('siteconfig.menu.branding')}
        </Typography>
        <Typography variant="body2" className={classes.hint}>
          {translate('siteconfig.branding.description')}
        </Typography>
        {loading ? (
          <CircularProgress />
        ) : branding ? (
          <>
            <div className={classes.fields}>
              {TEXT_FIELDS.map((field) => (
                <TextField
                  key={field}
                  fullWidth
                  margin="dense"
                  variant="outlined"
                  className={field === 'description' ? classes.wide : undefined}
                  multiline={field === 'description'}
                  rows={2}
                  label={translate(`siteconfig.branding.fields.${field}`)}
                  value={form[field]}
                  onChange={(e) => setField(field, e.target.value)}
                />
              ))}
              {COLOR_FIELDS.map((field) => {
                const label = translate(`siteconfig.branding.fields.${field}`)
                return (
                  <div key={field} className={classes.colorRow}>
                    <TextField
                      fullWidth
                      margin="dense"
                      variant="outlined"
                      label={label}
                      value={form[field]}
                      onChange={(e) => setField(field, e.target.value)}
                    />
                    <input
                      type="color"
                      aria-label={label}
                      className={classes.colorInput}
                      value={
                        HEX_COLOR.test(form[field]) ? form[field] : '#000000'
                      }
                      onChange={(e) => setField(field, e.target.value)}
                    />
                  </div>
                )
              })}
            </div>
            <div className={classes.toolbar}>
              <Button
                variant="contained"
                color="primary"
                startIcon={<SaveIcon />}
                disabled={saving}
                onClick={handleSave}
              >
                {translate('siteconfig.branding.save')}
              </Button>
            </div>
            <Typography variant="body2" className={classes.hint}>
              {translate('siteconfig.branding.cacheHint')}
            </Typography>
            <div className={classes.grid}>
              {ASSET_SLOTS.map((slot) => (
                <AssetCard
                  key={slot}
                  slot={slot}
                  asset={branding.assets && branding.assets[slot]}
                  onUpload={uploadAsset}
                  onReset={resetAsset}
                />
              ))}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}

export default Branding
