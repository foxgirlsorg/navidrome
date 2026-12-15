import React, { useEffect, useState } from 'react'
import { Title, useNotify, usePermissions, useTranslate } from 'react-admin'
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  TextField,
  Typography,
  makeStyles,
} from '@material-ui/core'
import SaveIcon from '@material-ui/icons/Save'
// eslint-disable-next-line no-restricted-imports -- admin-only endpoints outside the data provider
import httpClient from '../dataProvider/httpClient'
import config from '../config'
import FolderPicker from './FolderPicker'

const STORAGE_URL = '/api/siteconfig/storage'
const SECRET_PLACEHOLDER = '********'
const CONNECTION_KEYS = [
  'endpoint',
  'bucket',
  'region',
  'accessKey',
  'secretKey',
  'pathStyle',
]

const TEXT_FIELDS = [
  {
    name: 'endpoint',
    label: 'Endpoint',
    placeholder: 'https://s3.eu-west-1.amazonaws.com or http://minio:9000',
    wide: true,
  },
  {
    name: 'bucket',
    label: 'Bucket',
    placeholder: 'my-music-bucket',
    required: true,
    helper: 'The one bucket to use. Navidrome never lists your buckets.',
  },
  { name: 'region', label: 'Region', placeholder: 'us-east-1' },
  { name: 'accessKey', label: 'Access key' },
  { name: 'secretKey', label: 'Secret key', type: 'password' },
]

const useStyles = makeStyles((theme) => ({
  root: { marginTop: '1em', overflowX: 'hidden' },
  hint: { marginBottom: theme.spacing(2) },
  fields: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))',
    alignItems: 'start',
    columnGap: theme.spacing(2),
  },
  wide: { gridColumn: '1 / -1' },
  toolbar: {
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(3),
  },
}))

const errorMessage = (e) => (e && e.body && e.body.error) || e.message

const toForm = (storage = {}) => ({
  endpoint: storage.endpoint || '',
  bucket: storage.bucket || '',
  region: storage.region || '',
  accessKey: storage.accessKey || '',
  secretKey: storage.secretKey || '',
  pathStyle: !!storage.pathStyle,
  cacheMB: storage.cacheMB === undefined ? '' : String(storage.cacheMB),
})

const Storage = () => {
  const translate = useTranslate()
  const notify = useNotify()
  const classes = useStyles()
  const { permissions, loaded } = usePermissions()
  const isAdmin = permissions === 'admin'

  const [form, setForm] = useState(() => toForm())
  const [saved, setSaved] = useState(() => toForm())
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isAdmin) {
      return
    }
    setLoading(true)
    httpClient(STORAGE_URL)
      .then(({ json }) => {
        setForm(toForm(json))
        setSaved(toForm(json))
        setReady(true)
      })
      .catch((e) =>
        notify(
          translate('siteconfig.storage.loadError', {
            _: 'Could not load storage settings: %{error}',
            error: errorMessage(e),
          }),
          'error',
        ),
      )
      .finally(() => setLoading(false))
  }, [isAdmin, notify, translate])

  if (loaded && !isAdmin) {
    return (
      <Card className={classes.root}>
        <CardContent>
          <Typography>
            {translate('siteconfig.storage.adminOnly', {
              _: 'Only administrators can change storage settings.',
            })}
          </Typography>
        </CardContent>
      </Card>
    )
  }

  const setField = (field, value) =>
    setForm((values) => ({ ...values, [field]: value }))

  const connectionDirty = CONNECTION_KEYS.some(
    (key) => form[key] !== saved[key],
  )

  const handleSave = () => {
    setSaving(true)
    const body = {
      ...form,
      cacheMB: parseInt(form.cacheMB, 10) || 0,
    }
    httpClient(STORAGE_URL, { method: 'PUT', body: JSON.stringify(body) })
      .then(({ json }) => {
        setForm(toForm(json))
        setSaved(toForm(json))
        notify(
          translate('siteconfig.storage.saved', {
            _: 'Storage settings saved',
          }),
          'success',
        )
      })
      .catch((e) => {
        const error = errorMessage(e)
        if (e.status === 422) {
          notify(
            translate('siteconfig.storage.invalid', {
              _: 'Invalid storage settings: %{error}',
              error,
            }),
            'warning',
          )
        } else {
          notify(
            translate('siteconfig.storage.saveError', {
              _: 'Could not save storage settings: %{error}',
              error,
            }),
            'error',
          )
        }
      })
      .finally(() => setSaving(false))
  }

  return (
    <Card className={classes.root}>
      <Title
        title={
          config.siteName +
          ' - ' +
          translate('siteconfig.menu.storage', { _: 'Storage' })
        }
      />
      <CardContent>
        <Typography variant="h5">
          {translate('siteconfig.menu.storage', { _: 'Storage' })}
        </Typography>
        <Typography variant="body2" className={classes.hint}>
          {translate('siteconfig.storage.description', {
            _: 'Connect S3-compatible object storage for your music.',
          })}
        </Typography>
        {loading ? (
          <CircularProgress />
        ) : ready ? (
          <>
            <div className={classes.fields}>
              {TEXT_FIELDS.map((field) => (
                <TextField
                  key={field.name}
                  fullWidth
                  margin="dense"
                  variant="outlined"
                  type={field.type || 'text'}
                  className={field.wide ? classes.wide : undefined}
                  required={!!field.required}
                  label={translate(`siteconfig.storage.fields.${field.name}`, {
                    _: field.label,
                  })}
                  placeholder={field.placeholder}
                  helperText={
                    field.helper &&
                    translate('siteconfig.storage.bucketHelp', {
                      _: field.helper,
                    })
                  }
                  value={form[field.name]}
                  onChange={(e) => setField(field.name, e.target.value)}
                />
              ))}
              <FormControlLabel
                className={classes.wide}
                control={
                  <Checkbox
                    color="primary"
                    checked={form.pathStyle}
                    onChange={(e) => setField('pathStyle', e.target.checked)}
                  />
                }
                label={translate('siteconfig.storage.fields.pathStyle', {
                  _: 'Path-style addressing (MinIO, Ceph, most self-hosted stores)',
                })}
              />
              <TextField
                fullWidth
                margin="dense"
                variant="outlined"
                type="number"
                label={translate('siteconfig.storage.fields.cacheMB', {
                  _: 'Local cache size (MB)',
                })}
                helperText={translate('siteconfig.storage.cacheHelp', {
                  _: 'Playback files are fetched into a cache on this server. 0 uses 2048.',
                })}
                inputProps={{ min: 0, step: 1 }}
                value={form.cacheMB}
                onChange={(e) => setField('cacheMB', e.target.value)}
              />
            </div>
            <div className={classes.toolbar}>
              <Button
                variant="contained"
                color="primary"
                startIcon={<SaveIcon />}
                disabled={saving}
                onClick={handleSave}
              >
                {translate('siteconfig.storage.save', { _: 'Save' })}
              </Button>
            </div>
            <Typography variant="body2" color="textSecondary">
              {translate('siteconfig.storage.help', {
                _: 'To use it, add a library in Admin > Libraries with a path like s3://my-bucket/optional/prefix. Scans read tags straight from the bucket; playing a track downloads it into the cache first.',
              })}
            </Typography>
            <FolderPicker
              bucket={saved.bucket}
              disabled={!saved.bucket || connectionDirty}
            />
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}

export default Storage
