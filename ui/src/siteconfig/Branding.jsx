import React, { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Title, useNotify, usePermissions, useTranslate } from 'react-admin'
import {
  Button,
  Card,
  CardContent,
  CircularProgress,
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
  errorMessage,
} from './brandingCommon'
import { AssetCard } from './brandingShared'

const ASSET_SLOTS = [
  'logo',
  'icon',
  'album_placeholder',
  'artist_placeholder',
  'login_background',
]
const TEXT_FIELDS = ['siteName', 'shortName', 'description']
const SELECT_FIELDS = ['defaultLayout']
const FORM_FIELDS = [...TEXT_FIELDS, ...SELECT_FIELDS]
const FIELD_FALLBACKS = {
  siteName: { _: 'Site name' },
  shortName: { _: 'Short name' },
  description: { _: 'Description' },
  defaultLayout: { _: 'Default layout' },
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
}))

const textValues = (branding = {}) =>
  FORM_FIELDS.reduce(
    (values, field) => ({ ...values, [field]: branding[field] || '' }),
    {},
  )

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

  // Send the whole object: the server replaces every field it is given, so
  // settings owned by other pages (the share page, login CSS) must come along.
  const handleSave = () => {
    setSaving(true)
    httpClient(BRANDING_URL, {
      method: 'PUT',
      body: JSON.stringify({ ...branding, ...form }),
    })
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
              {translate('siteconfig.branding.sharePageHint', {
                _: 'The share page has its own settings: colours, text, custom CSS and images.',
              })}{' '}
              <Link component={RouterLink} to="/admin/share-page">
                {translate('siteconfig.sharePage.name', {
                  _: 'Share page',
                })}
              </Link>
            </Typography>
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
