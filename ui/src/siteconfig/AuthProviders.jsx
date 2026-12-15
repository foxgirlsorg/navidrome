import React, { useEffect, useState } from 'react'
import { Title, useNotify, usePermissions, useTranslate } from 'react-admin'
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CircularProgress,
  FormControlLabel,
  Menu,
  MenuItem,
  Switch,
  TextField,
  Typography,
  makeStyles,
} from '@material-ui/core'
import AddIcon from '@material-ui/icons/Add'
import DeleteIcon from '@material-ui/icons/Delete'
import SaveIcon from '@material-ui/icons/Save'
// eslint-disable-next-line no-restricted-imports -- admin-only endpoints outside the data provider
import httpClient from '../dataProvider/httpClient'
import config from '../config'
import { baseUrl } from '../utils'
import ProviderIcon, { PROVIDER_ICON_KEYS } from '../common/ProviderIcon'

const SITECONFIG_URL = '/api/siteconfig'

// Brand names are not translated
const ICON_LABELS = {
  google: 'Google',
  github: 'GitHub',
  gitlab: 'GitLab',
  microsoft: 'Microsoft',
  discord: 'Discord',
  apple: 'Apple',
  facebook: 'Facebook',
  twitter: 'X (Twitter)',
  okta: 'Okta',
  auth0: 'Auth0',
  keycloak: 'Keycloak',
  authentik: 'authentik',
  authelia: 'Authelia',
  logto: 'Logto',
  forgejo: 'Forgejo',
  gitea: 'Gitea',
}
const BUILTIN_PREFIX = 'builtin:'

const PRESETS = {
  google: {
    id: 'google',
    name: 'Google',
    type: 'oidc',
    issuer: 'https://accounts.google.com',
    scopes: 'openid email profile',
    subjectClaim: 'sub',
  },
  github: {
    id: 'github',
    name: 'GitHub',
    type: 'oauth2',
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    userInfoUrl: 'https://api.github.com/user',
    scopes: 'read:user user:email',
    subjectClaim: 'id',
    usernameClaim: 'login',
  },
  discord: {
    id: 'discord',
    name: 'Discord',
    type: 'oauth2',
    authUrl: 'https://discord.com/oauth2/authorize',
    tokenUrl: 'https://discord.com/api/oauth2/token',
    userInfoUrl: 'https://discord.com/api/users/@me',
    scopes: 'identify email',
    subjectClaim: 'id',
    usernameClaim: 'username',
  },
  genericOidc: {
    id: 'oidc',
    name: 'OIDC',
    type: 'oidc',
    scopes: 'openid email profile',
    subjectClaim: 'sub',
  },
}

const emptyProvider = () => ({
  id: '',
  name: '',
  type: 'oidc',
  enabled: false,
  issuer: '',
  clientId: '',
  clientSecret: '',
  scopes: '',
  authUrl: '',
  tokenUrl: '',
  userInfoUrl: '',
  subjectClaim: '',
  usernameClaim: '',
  nameClaim: '',
  emailClaim: '',
  iconUrl: '',
  autoCreate: false,
  linkByEmail: false,
  linkByUsername: false,
  adminClaim: '',
  adminValue: '',
})

const TEXT_FIELDS = [
  'id',
  'name',
  'clientId',
  'clientSecret',
  'scopes',
  'subjectClaim',
  'usernameClaim',
  'nameClaim',
  'emailClaim',
  'adminClaim',
  'adminValue',
]

const OIDC_FIELDS = ['issuer']
const OAUTH2_FIELDS = ['authUrl', 'tokenUrl', 'userInfoUrl']
const SWITCH_FIELDS = ['enabled', 'autoCreate', 'linkByEmail', 'linkByUsername']

const useStyles = makeStyles((theme) => ({
  root: { marginTop: '1em', overflowX: 'hidden' },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 480px), 1fr))',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  toolbar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2),
  },
  fields: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    columnGap: theme.spacing(2),
  },
  switches: {
    display: 'flex',
    flexWrap: 'wrap',
  },
  hint: {
    marginBottom: theme.spacing(2),
  },
  iconRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: theme.spacing(2),
    marginTop: theme.spacing(1),
  },
  iconSelect: {
    flex: 1,
    minWidth: 0,
  },
  iconPreview: {
    flexShrink: 0,
    width: 56,
    height: 56,
    marginTop: theme.spacing(1),
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    border: `1px solid ${theme.palette.divider}`,
  },
  iconOption: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
  },
}))

// The icon select works out what the stored iconUrl means: '' is auto-detect, a builtin:
// value is a built-in icon, and anything else is a custom URL.
const iconSelection = (provider, customIcon) => {
  if (customIcon) {
    return 'custom'
  }
  const url = provider.iconUrl || ''
  if (!url) {
    return 'auto'
  }
  if (
    url.startsWith(BUILTIN_PREFIX) &&
    PROVIDER_ICON_KEYS.includes(url.slice(BUILTIN_PREFIX.length))
  ) {
    return url
  }
  return 'custom'
}

const errorMessage = (e) => (e && e.body && e.body.error) || e.message

const AuthProviders = () => {
  const translate = useTranslate()
  const notify = useNotify()
  const classes = useStyles()
  const { permissions, loaded } = usePermissions()
  const isAdmin = permissions === 'admin'

  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [presetAnchor, setPresetAnchor] = useState(null)
  // Providers whose icon select is on "Custom URL", keyed by index. Needed because an empty
  // custom URL is stored as '', which would otherwise read back as auto-detect.
  const [customIcons, setCustomIcons] = useState({})

  useEffect(() => {
    if (!isAdmin) {
      return
    }
    setLoading(true)
    httpClient(SITECONFIG_URL)
      .then(({ json }) => setProviders((json && json.providers) || []))
      .catch((e) =>
        notify('siteconfig.loadError', 'error', { error: errorMessage(e) }),
      )
      .finally(() => setLoading(false))
  }, [isAdmin, notify])

  if (loaded && !isAdmin) {
    return (
      <Card className={classes.root}>
        <CardContent>
          <Typography>{translate('siteconfig.adminOnly')}</Typography>
        </CardContent>
      </Card>
    )
  }

  const updateProvider = (index, patch) =>
    setProviders((list) =>
      list.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    )

  const removeProvider = (index) => {
    setProviders((list) => list.filter((_, i) => i !== index))
    setCustomIcons((flags) => {
      const next = {}
      Object.keys(flags).forEach((key) => {
        const i = Number(key)
        if (i < index) next[i] = true
        else if (i > index) next[i - 1] = true
      })
      return next
    })
  }

  const setIconSelection = (index, value) => {
    if (value === 'custom') {
      const current = providers[index].iconUrl || ''
      // Starting a custom URL clears a built-in choice so the text field starts empty
      updateProvider(index, {
        iconUrl: current.startsWith(BUILTIN_PREFIX) ? '' : current,
      })
      setCustomIcons((flags) => ({ ...flags, [index]: true }))
      return
    }
    setCustomIcons((flags) => {
      const next = { ...flags }
      delete next[index]
      return next
    })
    updateProvider(index, { iconUrl: value === 'auto' ? '' : value })
  }

  const uniqueId = (base) => {
    let id = base
    let n = 2
    while (providers.some((p) => p.id === id)) {
      id = `${base}-${n++}`
    }
    return id
  }

  const addProvider = (preset = {}) => {
    const provider = {
      ...emptyProvider(),
      ...preset,
      id: uniqueId(preset.id || ''),
      enabled: false,
    }
    setProviders((list) => [...list, provider])
  }

  const addFromPreset = (key) => {
    setPresetAnchor(null)
    addProvider(PRESETS[key])
  }

  const handleSave = () => {
    setSaving(true)
    httpClient(SITECONFIG_URL, {
      method: 'PUT',
      body: JSON.stringify({ providers }),
    })
      .then(({ json }) => {
        setProviders((json && json.providers) || [])
        notify('siteconfig.saved', 'info')
      })
      .catch((e) =>
        notify('siteconfig.saveError', 'error', { error: errorMessage(e) }),
      )
      .finally(() => setSaving(false))
  }

  const redirectUrl = `${window.location.origin}${baseUrl(
    '/auth/oidc/callback',
  )}`

  const renderField = (index, provider, field) => (
    <TextField
      key={field}
      fullWidth
      margin="dense"
      variant="outlined"
      type={field === 'clientSecret' ? 'password' : 'text'}
      autoComplete="off"
      label={translate(`siteconfig.fields.${field}`)}
      value={provider[field] || ''}
      helperText={
        field === 'clientSecret'
          ? translate('siteconfig.secretHelp')
          : field === 'subjectClaim' || field === 'usernameClaim'
            ? translate('siteconfig.claimHelp')
            : undefined
      }
      onChange={(e) => updateProvider(index, { [field]: e.target.value })}
    />
  )

  const renderIconPicker = (index, provider) => {
    const selection = iconSelection(provider, customIcons[index])
    return (
      <>
        <div className={classes.iconRow}>
          <TextField
            select
            margin="dense"
            variant="outlined"
            className={classes.iconSelect}
            label={translate('siteconfig.icon.label', { _: 'Icon' })}
            helperText={translate('siteconfig.icon.help', {
              _: 'Auto-detect picks an icon from the provider ID, name or issuer',
            })}
            value={selection}
            onChange={(e) => setIconSelection(index, e.target.value)}
          >
            <MenuItem value="auto">
              {translate('siteconfig.icon.auto', { _: 'Auto-detect' })}
            </MenuItem>
            {PROVIDER_ICON_KEYS.map((key) => (
              <MenuItem key={key} value={`${BUILTIN_PREFIX}${key}`}>
                <span className={classes.iconOption}>
                  <ProviderIcon
                    provider={{ iconUrl: `${BUILTIN_PREFIX}${key}` }}
                    size={20}
                  />
                  {ICON_LABELS[key] ||
                    translate('siteconfig.icon.generic', { _: 'Generic' })}
                </span>
              </MenuItem>
            ))}
            <MenuItem value="custom">
              {translate('siteconfig.icon.custom', { _: 'Custom URL…' })}
            </MenuItem>
          </TextField>
          <div
            className={classes.iconPreview}
            title={translate('siteconfig.icon.preview', { _: 'Preview' })}
          >
            <ProviderIcon provider={provider} size={28} />
          </div>
        </div>
        {selection === 'custom' && (
          <TextField
            fullWidth
            margin="dense"
            variant="outlined"
            label={translate('siteconfig.icon.customUrl', {
              _: 'Icon URL (http(s) or /path)',
            })}
            value={provider.iconUrl || ''}
            onChange={(e) => updateProvider(index, { iconUrl: e.target.value })}
          />
        )}
      </>
    )
  }

  const renderSwitch = (index, provider, field) => (
    <FormControlLabel
      key={field}
      control={
        <Switch
          checked={Boolean(provider[field])}
          onChange={(e) => updateProvider(index, { [field]: e.target.checked })}
          color="primary"
        />
      }
      label={translate(`siteconfig.fields.${field}`)}
    />
  )

  const renderProvider = (provider, index) => {
    const typeFields = provider.type === 'oauth2' ? OAUTH2_FIELDS : OIDC_FIELDS
    return (
      <Card key={`${index}-${provider.id}`} variant="outlined">
        <CardContent>
          <Typography variant="h6">
            {provider.name ||
              provider.id ||
              translate('siteconfig.newProvider')}
          </Typography>
          <TextField
            select
            fullWidth
            margin="dense"
            variant="outlined"
            SelectProps={{ native: true }}
            label={translate('siteconfig.fields.type')}
            value={provider.type}
            onChange={(e) => updateProvider(index, { type: e.target.value })}
          >
            <option value="oidc">{translate('siteconfig.types.oidc')}</option>
            <option value="oauth2">
              {translate('siteconfig.types.oauth2')}
            </option>
          </TextField>
          <div className={classes.fields}>
            {['id', 'name']
              .concat(typeFields, TEXT_FIELDS.slice(2))
              .map((field) => renderField(index, provider, field))}
          </div>
          {renderIconPicker(index, provider)}
          <div className={classes.switches}>
            {SWITCH_FIELDS.map((field) => renderSwitch(index, provider, field))}
          </div>
        </CardContent>
        <CardActions>
          <Button
            size="small"
            color="secondary"
            startIcon={<DeleteIcon />}
            onClick={() => removeProvider(index)}
          >
            {translate('siteconfig.remove')}
          </Button>
        </CardActions>
      </Card>
    )
  }

  return (
    <Card className={classes.root}>
      <Title title={config.siteName + ' - ' + translate('siteconfig.name')} />
      <CardContent>
        <Typography variant="h5">{translate('siteconfig.name')}</Typography>
        <Typography variant="body2" className={classes.hint}>
          {translate('siteconfig.description')}
        </Typography>
        <TextField
          fullWidth
          margin="dense"
          variant="outlined"
          label={translate('siteconfig.redirectUrl')}
          value={redirectUrl}
          InputProps={{ readOnly: true }}
          helperText={translate('siteconfig.redirectHelp')}
          className={classes.hint}
        />
        <div className={classes.toolbar}>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => addProvider()}
          >
            {translate('siteconfig.add')}
          </Button>
          <Button
            variant="outlined"
            aria-controls="siteconfig-preset-menu"
            aria-haspopup="true"
            onClick={(e) => setPresetAnchor(e.currentTarget)}
          >
            {translate('siteconfig.addFromPreset')}
          </Button>
          <Menu
            id="siteconfig-preset-menu"
            anchorEl={presetAnchor}
            keepMounted
            open={Boolean(presetAnchor)}
            onClose={() => setPresetAnchor(null)}
          >
            {Object.keys(PRESETS).map((key) => (
              <MenuItem key={key} onClick={() => addFromPreset(key)}>
                {translate(`siteconfig.presets.${key}`)}
              </MenuItem>
            ))}
          </Menu>
          <Button
            variant="contained"
            color="primary"
            startIcon={<SaveIcon />}
            disabled={saving || loading}
            onClick={handleSave}
          >
            {translate('siteconfig.save')}
          </Button>
        </div>
        {loading ? (
          <CircularProgress />
        ) : providers.length === 0 ? (
          <Typography>{translate('siteconfig.empty')}</Typography>
        ) : (
          <div className={classes.grid}>
            {providers.map((provider, index) =>
              renderProvider(provider, index),
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default AuthProviders
