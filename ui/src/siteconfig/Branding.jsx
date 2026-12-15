import React, { useEffect, useState } from 'react'
import { Title, useNotify, usePermissions, useTranslate } from 'react-admin'
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CircularProgress,
  Checkbox,
  FormControlLabel,
  TextField,
  Typography,
  makeStyles,
} from '@material-ui/core'
import PlayArrowIcon from '@material-ui/icons/PlayArrow'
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
  'share_background',
]
const TEXT_FIELDS = ['siteName', 'shortName', 'description']
const COLOR_FIELDS = ['themeColor', 'backgroundColor', 'accentColor']
const SELECT_FIELDS = ['defaultLayout']
const SHARE_COLOR_FIELDS = ['shareAccent', 'shareBackground']
const SHARE_TEXT_FIELDS = ['shareHeading', 'shareFooter']
const SHARE_BOOL_FIELD = 'shareHideCover'
const FORM_FIELDS = [
  ...TEXT_FIELDS,
  ...COLOR_FIELDS,
  ...SELECT_FIELDS,
  ...SHARE_COLOR_FIELDS,
  ...SHARE_TEXT_FIELDS,
]
const HEX_COLOR = /^#[0-9a-f]{6}$/i
const DEFAULT_ACCENT = '#1ed760'
const COLOR_DEFAULTS = { accentColor: DEFAULT_ACCENT }
const FIELD_FALLBACKS = {
  siteName: { _: 'Site name' },
  shortName: { _: 'Short name' },
  description: { _: 'Description' },
  themeColor: { _: 'Theme color' },
  backgroundColor: { _: 'Background color' },
  accentColor: { _: 'Accent color' },
  defaultLayout: { _: 'Default layout' },
  shareAccent: { _: 'Share page accent color' },
  shareBackground: { _: 'Share page background color' },
  shareHeading: { _: 'Heading text' },
  shareFooter: { _: 'Footer text' },
  shareHideCover: { _: 'Hide cover art' },
}
const ASSET_FALLBACKS = {
  share_background: {
    label: 'Share page background',
    help: 'Full-page image behind the shared player. Shown under the background colour if both are set.',
  },
}
const LAYOUT_OPTIONS = [
  { value: '', key: 'default', text: 'Spotify-style (default)' },
  { value: 'spotify', key: 'spotify', text: 'Spotify-style' },
  { value: 'classic', key: 'classic', text: 'Classic' },
]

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
  sectionTitle: {
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(1),
  },
  accentPreview: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing(2),
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(2),
  },
  accentChip: {
    width: 40,
    height: 40,
    borderRadius: 10,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accentTrack: {
    width: 160,
    maxWidth: '100%',
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    background: theme.palette.divider,
  },
  accentFill: { width: '40%', height: '100%' },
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

const isDarkColor = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return 0.299 * r + 0.587 * g + 0.114 * b < 128
}

const textValues = (branding = {}) => ({
  ...FORM_FIELDS.reduce(
    (values, field) => ({ ...values, [field]: branding[field] || '' }),
    {},
  ),
  [SHARE_BOOL_FIELD]: Boolean(branding[SHARE_BOOL_FIELD]),
})

const AssetCard = ({ slot, asset, onUpload, onReset }) => {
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

  const accent = HEX_COLOR.test(form.accentColor)
    ? form.accentColor
    : DEFAULT_ACCENT

  // fallback: colour shown by the picker when the field is empty;
  // placeholder: hint text shown in the field itself
  const renderColorField = (field, fallback, placeholder) => {
    const label = translate(
      `siteconfig.branding.fields.${field}`,
      FIELD_FALLBACKS[field],
    )
    return (
      <div key={field} className={classes.colorRow}>
        <TextField
          fullWidth
          margin="dense"
          variant="outlined"
          label={label}
          placeholder={placeholder}
          value={form[field]}
          onChange={(e) => setField(field, e.target.value)}
        />
        <input
          type="color"
          aria-label={label}
          className={classes.colorInput}
          value={
            HEX_COLOR.test(form[field]) ? form[field] : fallback || '#000000'
          }
          onChange={(e) => setField(field, e.target.value)}
        />
      </div>
    )
  }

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
                  label={translate(
                    `siteconfig.branding.fields.${field}`,
                    FIELD_FALLBACKS[field],
                  )}
                  value={form[field]}
                  onChange={(e) => setField(field, e.target.value)}
                />
              ))}
              {COLOR_FIELDS.map((field) =>
                renderColorField(field, COLOR_DEFAULTS[field]),
              )}
              {SELECT_FIELDS.map((field) => (
                <TextField
                  key={field}
                  select
                  fullWidth
                  margin="dense"
                  variant="outlined"
                  label={translate(
                    `siteconfig.branding.fields.${field}`,
                    FIELD_FALLBACKS[field],
                  )}
                  InputLabelProps={{ shrink: true }}
                  SelectProps={{ native: true }}
                  value={form[field]}
                  onChange={(e) => setField(field, e.target.value)}
                >
                  {LAYOUT_OPTIONS.map((option) => (
                    <option key={option.key} value={option.value}>
                      {translate(
                        `siteconfig.branding.layoutOptions.${option.key}`,
                        { _: option.text },
                      )}
                    </option>
                  ))}
                </TextField>
              ))}
            </div>
            <Typography variant="h6" className={classes.sectionTitle}>
              {translate('siteconfig.branding.share.title', {
                _: 'Share page',
              })}
            </Typography>
            <div className={classes.fields}>
              {SHARE_TEXT_FIELDS.map((field) => (
                <TextField
                  key={field}
                  fullWidth
                  margin="dense"
                  variant="outlined"
                  label={translate(
                    `siteconfig.branding.fields.${field}`,
                    FIELD_FALLBACKS[field],
                  )}
                  value={form[field]}
                  onChange={(e) => setField(field, e.target.value)}
                />
              ))}
              {renderColorField('shareAccent', accent, accent)}
              {renderColorField('shareBackground', null, '')}
              <FormControlLabel
                className={classes.wide}
                control={
                  <Checkbox
                    color="primary"
                    checked={form[SHARE_BOOL_FIELD]}
                    onChange={(e) =>
                      setField(SHARE_BOOL_FIELD, e.target.checked)
                    }
                  />
                }
                label={translate(
                  `siteconfig.branding.fields.${SHARE_BOOL_FIELD}`,
                  FIELD_FALLBACKS[SHARE_BOOL_FIELD],
                )}
              />
            </div>
            <div className={classes.accentPreview}>
              <Typography variant="body2" color="textSecondary">
                {translate('siteconfig.branding.accentPreview', {
                  _: 'Accent preview',
                })}
              </Typography>
              <div
                className={classes.accentChip}
                style={{ background: accent }}
              >
                <PlayArrowIcon
                  style={{ color: isDarkColor(accent) ? '#fff' : '#000' }}
                />
              </div>
              <div className={classes.accentTrack}>
                <div
                  className={classes.accentFill}
                  style={{ background: accent }}
                />
              </div>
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
