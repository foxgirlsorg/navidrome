import React, { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Title, useNotify, usePermissions, useTranslate } from 'react-admin'
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Link,
  TextField,
  Typography,
  makeStyles,
} from '@material-ui/core'
import SaveIcon from '@material-ui/icons/Save'
// eslint-disable-next-line no-restricted-imports -- admin-only endpoints outside the data provider
import httpClient from '../dataProvider/httpClient'
import config from '../config'
import {
  BRANDING_URL,
  MAX_ASSET_BYTES,
  SITECONFIG_URL,
  assetUrl,
  errorMessage,
} from './brandingCommon'
import { AssetCard } from './brandingShared'
import SharePreview from './SharePreview'

// Limits the server enforces on the same fields
const CSS_MAX_BYTES = 20000
const HEADING_MAX = 120
const FOOTER_MAX = 300

const HEX_COLOR = /^#[0-9a-f]{6}$/i
const DEFAULT_ACCENT = '#1ed760'
const ASSET_SLOTS = ['share_logo', 'share_background']
const DEVICES = ['desktop', 'mobile']
const FIELD_FALLBACKS = {
  shareAccent: { _: 'Accent color' },
  shareBackground: { _: 'Background color' },
  shareHeading: { _: 'Heading text' },
  shareFooter: { _: 'Footer text' },
  shareHideCover: { _: 'Hide cover art' },
  shareCss: { _: 'Custom CSS' },
}

const useStyles = makeStyles((theme) => ({
  root: { padding: theme.spacing(2) },
  hint: { marginBottom: theme.spacing(2) },
  layout: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: theme.spacing(3),
    alignItems: 'start',
    [theme.breakpoints.up('md')]: {
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
    },
  },
  previewColumn: {
    [theme.breakpoints.up('md')]: {
      position: 'sticky',
      top: theme.spacing(2),
    },
  },
  fields: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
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
  css: {
    fontFamily: 'monospace',
  },
  cssError: {
    marginTop: theme.spacing(1),
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: theme.spacing(2),
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  toolbar: {
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(2),
  },
  previewHeader: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  previewHelp: { flexGrow: 1 },
}))

// The server counts bytes, not characters, so the limit is checked in UTF-8
const cssByteLength = (css) => new TextEncoder().encode(css).length

// Returns the translation key suffix of the problem, or '' when the CSS is accepted
const cssError = (css) => {
  if (cssByteLength(css) > CSS_MAX_BYTES) {
    return 'tooLong'
  }
  if (/<\/style/i.test(css)) {
    return 'closingTag'
  }
  return ''
}

const formValues = (branding = {}) => ({
  shareAccent: branding.shareAccent || '',
  shareBackground: branding.shareBackground || '',
  shareHeading: branding.shareHeading || '',
  shareFooter: branding.shareFooter || '',
  shareHideCover: Boolean(branding.shareHideCover),
  shareCss: branding.shareCss || '',
})

const SharePage = () => {
  const translate = useTranslate()
  const notify = useNotify()
  const classes = useStyles()
  const { permissions, loaded } = usePermissions()
  const isAdmin = permissions === 'admin'

  const [branding, setBranding] = useState(null)
  const [form, setForm] = useState(() => formValues())
  const [device, setDevice] = useState('desktop')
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
        setForm(formValues(data))
      })
      .catch((e) =>
        notify('siteconfig.sharePage.loadError', 'error', {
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

  const label = (field) =>
    translate(`siteconfig.sharePage.fields.${field}`, FIELD_FALLBACKS[field])

  // The preview shows what the form holds now, with the same fallbacks the
  // server applies: the site accent, and no background colour when it is invalid
  const siteAccent = HEX_COLOR.test(branding?.accentColor || '')
    ? branding.accentColor
    : DEFAULT_ACCENT
  const accent = HEX_COLOR.test(form.shareAccent)
    ? form.shareAccent
    : siteAccent
  const previewStyle = {
    accent,
    background: HEX_COLOR.test(form.shareBackground)
      ? form.shareBackground
      : '',
    heading: form.shareHeading.trim(),
    footer: form.shareFooter.trim(),
    hideCover: form.shareHideCover,
  }
  const cssProblem = cssError(form.shareCss)

  // fallback: colour shown by the picker when the field is empty;
  // placeholder: hint text shown in the field itself
  const renderColorField = (field, fallback, placeholder) => (
    <div key={field} className={classes.colorRow}>
      <TextField
        fullWidth
        margin="dense"
        variant="outlined"
        id={`share-${field}`}
        label={label(field)}
        placeholder={placeholder}
        value={form[field]}
        onChange={(e) => setField(field, e.target.value)}
      />
      <input
        type="color"
        aria-label={label(field)}
        className={classes.colorInput}
        value={
          HEX_COLOR.test(form[field]) ? form[field] : fallback || '#000000'
        }
        onChange={(e) => setField(field, e.target.value)}
      />
    </div>
  )

  // Sends the whole branding object: the server replaces every field it is
  // given, so the site-wide settings and login CSS must travel with the share settings
  const handleSave = () => {
    setSaving(true)
    httpClient(BRANDING_URL, {
      method: 'PUT',
      body: JSON.stringify({ ...branding, ...form }),
    })
      .then(({ json }) => {
        setBranding(json)
        setForm(formValues(json))
        notify('siteconfig.sharePage.saved', 'success')
      })
      .catch((e) =>
        notify('siteconfig.sharePage.saveError', 'error', {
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

  const assets = (branding && branding.assets) || {}

  return (
    <div className={classes.root}>
      <Title
        title={
          config.siteName +
          ' - ' +
          translate('siteconfig.sharePage.name', { _: 'Share page' })
        }
      />
      <Typography variant="h5">
        {translate('siteconfig.sharePage.name', { _: 'Share page' })}
      </Typography>
      <Typography variant="body2" className={classes.hint}>
        {translate('siteconfig.sharePage.description', {
          _: 'Style the page that people see when they open a shared link: colours, text, custom CSS and images.',
        })}{' '}
        <Link component={RouterLink} to="/admin/branding">
          {translate('siteconfig.sharePage.brandingLink', {
            _: 'Site-wide branding',
          })}
        </Link>
      </Typography>
      {loading ? (
        <CircularProgress />
      ) : branding ? (
        <div className={classes.layout}>
          <div>
            <div className={classes.fields}>
              {renderColorField('shareAccent', siteAccent, siteAccent)}
              {renderColorField('shareBackground', null, '')}
              <TextField
                fullWidth
                margin="dense"
                variant="outlined"
                id="share-shareHeading"
                label={label('shareHeading')}
                value={form.shareHeading}
                inputProps={{ maxLength: HEADING_MAX }}
                onChange={(e) => setField('shareHeading', e.target.value)}
              />
              <TextField
                fullWidth
                margin="dense"
                variant="outlined"
                id="share-shareFooter"
                label={label('shareFooter')}
                value={form.shareFooter}
                inputProps={{ maxLength: FOOTER_MAX }}
                onChange={(e) => setField('shareFooter', e.target.value)}
              />
              <FormControlLabel
                className={classes.wide}
                control={
                  <Checkbox
                    color="primary"
                    checked={form.shareHideCover}
                    onChange={(e) =>
                      setField('shareHideCover', e.target.checked)
                    }
                  />
                }
                label={label('shareHideCover')}
              />
            </div>
            <TextField
              fullWidth
              multiline
              minRows={12}
              margin="dense"
              variant="outlined"
              id="share-shareCss"
              label={label('shareCss')}
              value={form.shareCss}
              error={Boolean(cssProblem)}
              helperText={`${cssByteLength(form.shareCss)} / ${CSS_MAX_BYTES}`}
              inputProps={{ spellCheck: false, className: classes.css }}
              onChange={(e) => setField('shareCss', e.target.value)}
            />
            {cssProblem && (
              <Typography
                role="alert"
                color="error"
                variant="body2"
                className={classes.cssError}
              >
                {translate(`siteconfig.sharePage.cssErrors.${cssProblem}`, {
                  _:
                    cssProblem === 'tooLong'
                      ? 'Custom CSS is limited to 20000 bytes'
                      : 'Custom CSS must not contain a closing style tag',
                })}
              </Typography>
            )}
            <div className={classes.grid}>
              {ASSET_SLOTS.map((slot) => (
                <AssetCard
                  key={slot}
                  slot={slot}
                  asset={assets[slot]}
                  onUpload={uploadAsset}
                  onReset={resetAsset}
                />
              ))}
            </div>
            <div className={classes.toolbar}>
              <Button
                variant="contained"
                color="primary"
                startIcon={<SaveIcon />}
                disabled={saving || Boolean(cssProblem)}
                onClick={handleSave}
              >
                {translate('siteconfig.branding.save')}
              </Button>
            </div>
          </div>
          <div className={classes.previewColumn}>
            <div className={classes.previewHeader}>
              <Typography variant="subtitle1">
                {translate('siteconfig.sharePage.previewTitle', {
                  _: 'Preview',
                })}
              </Typography>
              {DEVICES.map((option) => (
                <Button
                  key={option}
                  size="small"
                  variant={device === option ? 'contained' : 'outlined'}
                  color="primary"
                  aria-pressed={device === option}
                  onClick={() => setDevice(option)}
                >
                  {translate(`siteconfig.sharePage.devices.${option}`, {
                    _: option === 'desktop' ? 'Desktop' : 'Mobile',
                  })}
                </Button>
              ))}
            </div>
            <Typography
              variant="body2"
              color="textSecondary"
              className={classes.previewHelp}
            >
              {translate('siteconfig.sharePage.previewHelp', {
                _: 'Sample track. Shows the form as it is now, before you save.',
              })}
            </Typography>
            <SharePreview
              style={previewStyle}
              bgImage={assetUrl('share_background', assets.share_background)}
              logoUrl={assetUrl('share_logo', assets.share_logo)}
              customCss={cssProblem ? '' : form.shareCss}
              device={device}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default SharePage
